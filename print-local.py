"""Serve Printform locally with an AnkerMake M5 print endpoint."""
import argparse
import hashlib
import json
import os
import secrets
import socket
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import struct
import subprocess
import sys
import tempfile
import time
from threading import Lock
from urllib.parse import urlsplit
from prepare_local import details_from_bytes, gcode_estimate, prepare_model, profile_details, quality_config, settings_config, validate_model
from print_footprint import footprint

MAX_STL = 24 * 1024 * 1024
MODEL_M5 = {"M5", "AnkerMake M5", "V8111", "V8111_Model"}
MAC_SLICER_BINARY = Path("Contents/MacOS/PrusaSlicer")
# The one web page, besides this computer's own, that may use the printer routes (never the files).
SITE = "https://khaledshukri.github.io"
SITE_HEADERS = "Content-Type, X-Printform-Printer, X-Printform-Confirmation, X-Printform-Layer, X-Printform-Infill, X-Printform-Support, X-Printform-Profile-Hash, X-Printform-No-Support, X-Printform-Quality"


def resolve_slicer(path, platform):
    if path is None:
        if platform != "darwin":
            raise ValueError("--slicer is required; use the PrusaSlicer CLI executable.")
        bundles = (
            Path("/Applications/PrusaSlicer.app"),
            Path.home() / "Applications" / "PrusaSlicer.app",
        )
        path = next((bundle for bundle in bundles if (bundle / MAC_SLICER_BINARY).is_file()), None)
        if path is None:
            raise ValueError("PrusaSlicer.app was not found in Applications; pass its path with --slicer.")
    path = path.expanduser()
    if path.suffix.lower() == ".app":
        path = path / MAC_SLICER_BINARY
        if not path.is_file():
            raise ValueError("--slicer app bundle is missing Contents/MacOS/PrusaSlicer.")
    if not path.is_file():
        raise ValueError("--slicer does not point to a file.")
    return path.resolve()


def registered_printers(output):
    printers = []
    for block in re.split(r"^\s*printer:\s*", output, flags=re.MULTILINE)[1:]:
        index, _, details = block.partition("\n")
        fields = dict(re.findall(r"^[ \t]*(id|name|model):[ \t]*(.+)$", details, re.MULTILINE))
        if index.strip().isdigit() and fields.get("model", "").strip() in MODEL_M5 and fields.get("id"):
            printers.append({
                "index": int(index.strip()),
                "id": fields["id"].strip(),
                "name": fields.get("name", "AnkerMake M5").strip(),
            })
    return printers


def ankerctl_command(options):
    """The interpreter and script that talk to the printer. With --ankerctl-home this is looked up on every request,
    so ankerctl installed after the server started works without a restart, and it runs in its own environment."""
    home = getattr(options, "ankerctl_home", None)
    if home is None:
        return [sys.executable, str(options.ankerctl)]
    script = home / "src" / "ankerctl.py"
    python = next((p for p in (home / "venv" / "Scripts" / "python.exe", home / "venv" / "bin" / "python") if p.is_file()), None)
    if python is None or not script.is_file():
        raise OSError("ankerctl is not installed")
    return [str(python), str(script)]


def studio_logins(roots=None, depth=4):
    """Sign-in files AnkerMake / eufyMake Studio may have written for this user, newest first.
    AnkerMake keeps login.json under AppData Local or Roaming (Application Support on a Mac); older eufyMake keeps user_info."""
    if roots is None:
        roots = [Path(os.environ[name]) for name in ("LOCALAPPDATA", "APPDATA") if os.environ.get(name)]
        roots.append(Path.home() / "Library" / "Application Support")
    found = []
    for root in roots:
        for folder, folders, files in os.walk(root):
            parts = Path(folder).relative_to(root).parts
            if not parts:
                # Only Anker's own folders: walking all of AppData would take minutes.
                folders[:] = [name for name in folders if re.search("anker|eufy", name, re.IGNORECASE)]
            if len(parts) >= depth:
                folders.clear()
            for name in files:
                path = Path(folder) / name
                wanted = name == "login.json" or (name == "user_info" and Path(folder).name == "offline")
                if wanted and re.search("anker|eufy", str(path), re.IGNORECASE):
                    found.append(path)
    return sorted(found, key=lambda p: p.stat().st_mtime, reverse=True)


def open_sign_in_window(command, folder):
    """A visible window where the user types the Anker account details into ankerctl. Nothing passes through Printform."""
    quoted = " ".join(f'"{part}"' for part in command)
    if sys.platform == "win32":
        script = folder / "Anker-Sign-In.bat"
        script.write_text("\r\n".join([
            "@echo off", "chcp 65001 >nul", "set PYTHONUTF8=1", "title Printform - Anker sign-in",
            "echo Type your Anker account details here. Printform does not see or keep your password.",
            "echo Country code for Kuwait: KW", "echo.", f"{quoted} config login", "echo.",
            "echo If it says Finished import, close this window and press Find printers in Printform.", "pause", ""]),
            encoding="utf-8", newline="")
        return subprocess.Popen(["cmd.exe", "/c", str(script)], creationflags=subprocess.CREATE_NEW_CONSOLE)
    script = folder / "Anker-Sign-In.command"
    script.write_text("\n".join([
        "#!/bin/bash",
        'echo "Type your Anker account details here. Printform does not see or keep your password."',
        'echo "Country code for Kuwait: KW"', f"{quoted} config login",
        'echo "If it says Finished import, close this window and press Find printers in Printform."', ""]), encoding="utf-8")
    script.chmod(0o755)
    return subprocess.Popen(["open", str(script)])


class ExclusiveServer(ThreadingHTTPServer):
    """On Windows another program could otherwise bind the same port while this server runs (SO_REUSEADDR); take it exclusively, as the AI helper does."""
    allow_reuse_address = False
    daemon_threads = True

    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


class PrintHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # Every answer (pages, scripts, JSON) carries the same protective headers; nothing here changes what the page can do.
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy", "frame-ancestors 'none'")
        self.send_header("Referrer-Policy", "no-referrer")
        if self.from_site():
            self.send_header("Access-Control-Allow-Origin", self.headers.get("Origin"))
            self.send_header("Vary", "Origin")
        super().end_headers()

    def from_site(self):
        headers = getattr(self, "headers", None)
        site = getattr(getattr(getattr(self, "server", None), "options", None), "site", SITE)
        return bool(site) and headers is not None and headers.get("Origin") == site and getattr(self, "path", "").startswith("/api/m5/")

    def do_OPTIONS(self):
        # The browser asks first (CORS and local-network access) before our website may reach this computer.
        if not self.valid_host() or not self.from_site():
            return self.respond(403, error="origin")
        self.send_response(204)
        self.send_header("Access-Control-Allow-Methods", "GET, POST")
        self.send_header("Access-Control-Allow-Headers", SITE_HEADERS)
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Access-Control-Max-Age", "600")
        self.end_headers()

    def respond(self, status, **body):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def valid_host(self):
        return self.headers.get("Host") == f"127.0.0.1:{self.server.server_port}"

    def ankerctl(self, *args, timeout):
        return subprocess.run(
            [*ankerctl_command(self.server.options), *args],
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            # ankerctl prints the printer's name: without UTF-8 an Arabic name crashes it on Windows.
            env={**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"},
        )

    def printers(self):
        if getattr(self.server.options, 'prepare_only', False):
            raise RuntimeError('prepare_only')
        result = self.ankerctl("config", "show", timeout=10)
        printers = [] if result.returncode else registered_printers(result.stdout)
        if not printers and getattr(self.server.options, "ankerctl_home", None) is not None:
            # No M5 yet: take the sign-in the user already made in AnkerMake Studio, so nothing has to be run by hand.
            for login in studio_logins()[:3]:
                if not self.ankerctl("config", "import", str(login), timeout=60).returncode:
                    result = self.ankerctl("config", "show", timeout=10)
                    printers = [] if result.returncode else registered_printers(result.stdout)
                    break
        if result.returncode:
            raise RuntimeError("config")
        return printers

    def valid_get_origin(self):
        # A normal same-origin page request carries no Origin header; a request from another web page does, and is refused.
        origin = self.headers.get("Origin")
        return origin is None or origin == f"http://127.0.0.1:{self.server.server_port}" or self.from_site()

    def do_GET(self):
        if not self.valid_host() or not self.valid_get_origin():
            return self.respond(403, error="origin")
        if self.path == '/api/m5/prepare':
            try:
                return self.respond(200, protocol='printform-local-v1', **profile_details(self.server.options.profile))
            except (OSError, ValueError):
                return self.respond(503, protocol='printform-local-v1', error='profile')
        if self.path != "/api/m5/printers":
            return super().do_GET()
        if getattr(self.server.options, 'prepare_only', False):
            return self.respond(403, error="prepare_only")  # preview mode is on purpose, not a broken ankerctl
        try:
            printers = self.printers()
        except (OSError, RuntimeError, subprocess.TimeoutExpired):
            return self.respond(503, error="setup")
        self.respond(200, printers=[{"id": p["id"], "name": p["name"]} for p in printers])

    def do_HEAD(self):
        # HEAD gets the same Host and Origin checks as GET (the inherited handler had none).
        if not self.valid_host() or not self.valid_get_origin():
            return self.send_error(403)
        super().do_HEAD()

    def do_POST(self):
        if not self.valid_host() or not (self.headers.get("Origin") == f"http://127.0.0.1:{self.server.server_port}" or self.from_site()):
            return self.respond(403, error="origin")
        route = urlsplit(self.path)
        if route.path == '/api/m5/slice':
            return self.prepare_only()
        if getattr(self.server.options, 'prepare_only', False):
            return self.respond(403, error='prepare_only')
        if route.path == "/api/m5/login":
            return self.sign_in()
        if route.path not in {"/api/m5/check-print", "/api/m5/print"} or self.headers.get("Content-Type") != "model/stl":
            return self.respond(400, error="request")
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if not 84 < length <= MAX_STL:
            return self.respond(400, error="model")
        if not self.server.job.acquire(blocking=False):
            return self.respond(409, error="busy")
        try:
            self.connection.settimeout(10)
            try:
                model = self.rfile.read(length)
            except OSError:
                return self.respond(408, error="model")
            if len(model) != length or 84 + 50 * struct.unpack_from("<I", model, 80)[0] != length:
                return self.respond(400, error="model")
            try:
                validate_model(model)  # closed solid inside the M5 volume, checked here too, not only in the browser
            except ValueError:
                return self.respond(400, error="model")
            try:
                printer = next((p for p in self.printers() if p["id"] == self.headers.get("X-Printform-Printer")), None)
            except (OSError, RuntimeError, subprocess.TimeoutExpired):
                return self.respond(503, error="setup")
            if printer is None:
                return self.respond(404, error="printer")
            if route.path == "/api/m5/check-print":
                self.check_print(model, printer)
            else:
                self.confirm_print(model, printer)
        finally:
            self.server.job.release()

    def sign_in(self):
        running = getattr(self.server, "sign_in_window", None)
        if running is not None and running.poll() is None:
            return self.respond(200, opened=True)
        try:
            command = ankerctl_command(self.server.options)
            home = getattr(self.server.options, "ankerctl_home", None)
            self.server.sign_in_window = open_sign_in_window(command, home or Path(tempfile.gettempdir()))
        except OSError:
            return self.respond(503, error="setup")
        self.respond(200, opened=True)

    def prepare_only(self):
        if self.headers.get('Content-Type') != 'model/stl':
            return self.respond(400, error='model')
        try:length=int(self.headers.get('Content-Length','0'))
        except ValueError:length=0
        if not 84<length<=10*1024*1024:return self.respond(400,error='model')
        if not self.server.job.acquire(blocking=False):return self.respond(409,error='busy')
        try:
            self.connection.settimeout(15)
            data=self.rfile.read(length)
            if len(data)!=length:return self.respond(400,error='model')
            settings={'layer':self.headers.get('X-Printform-Layer'),'density':self.headers.get('X-Printform-Infill'),'support':self.headers.get('X-Printform-Support')}
            result=prepare_model(data,self.server.options,settings,expected_hash=self.headers.get('X-Printform-Profile-Hash') or None)
            return self.respond(200,**result)
        except ValueError as exc:
            return self.respond(400,error=str(exc) if str(exc) in {'profile','model','settings','slice'} else 'slice')
        except (OSError,subprocess.TimeoutExpired):
            return self.respond(503,error='slice')
        finally:self.server.job.release()

    def check_print(self, model, printer):
        options = self.server.options
        self.server.pending_print = None
        with tempfile.TemporaryDirectory(prefix="printform-m5-") as directory:
            source = Path(directory) / "printform.stl"
            output = source.with_suffix(".gcode")
            override = source.with_suffix(".ini")
            override.write_text("post_process = \nbinary_gcode = 0\ngcode_comments = 1\n", encoding="ascii")
            source.write_bytes(model)
            try:
                # Read the profile ONCE: the slicer gets a private copy and the area check uses the same bytes,
                # so editing the file during a slice cannot make the check use different settings.
                if options.profile.stat().st_size > 2*1024*1024:
                    raise OSError("profile")
                profile_bytes = options.profile.read_bytes()
                snapshot = Path(directory) / "profile.ini"
                snapshot.write_bytes(profile_bytes)
            except OSError:
                return self.respond(502, error="slice")
            if self.headers.get("X-Printform-Layer") is not None:
                # Printing from the layer preview: use the settings and the profile the user just reviewed.
                try:
                    details = details_from_bytes(profile_bytes)
                    expected = self.headers.get("X-Printform-Profile-Hash")
                    if not details["ready"] or (expected and expected != details["hash"]):
                        raise ValueError("settings")
                    chosen = settings_config({"layer": self.headers.get("X-Printform-Layer"),
                                              "density": self.headers.get("X-Printform-Infill"),
                                              "support": self.headers.get("X-Printform-Support")}, details)
                except ValueError:
                    return self.respond(409, error="settings")
                override.write_text(override.read_text(encoding="ascii") + chosen, encoding="ascii")
            else:
                # Automatic supports for overhangs, only from the bed so nothing is built inside pockets.
                # The page switches them off for a print-in-place hinge: a support under it would glue it shut.
                wanted = 0 if self.headers.get("X-Printform-No-Support") == "1" else 1
                try:
                    # The quality chosen in the page (owner request 10 Dec 2026): fast, normal or fine.
                    chosen = quality_config(self.headers.get("X-Printform-Quality") or "normal", details_from_bytes(profile_bytes))
                except ValueError:
                    return self.respond(409, error="settings")
                override.write_text(override.read_text(encoding="ascii") + chosen
                                    + f"support_material = {wanted}\nsupport_material_auto = {wanted}\nsupport_material_buildplate_only = 1\n", encoding="ascii")
            try:
                sliced = subprocess.run(
                    [str(options.slicer), "--load", str(snapshot), "--load", str(override), "--export-gcode",
                     "--output", str(output), str(source)],
                    capture_output=True, timeout=180,
                    creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
                )
            except (OSError, subprocess.TimeoutExpired):
                return self.respond(502, error="slice")
            if sliced.returncode or not output.is_file() or not 0 < output.stat().st_size <= 40*1024*1024:
                said = (getattr(sliced, "stderr", None) or b"") + (getattr(sliced, "stdout", None) or b"")
                return self.respond(502, error="firstlayer" if b"no extrusions in the first layer" in said else "slice")
            try:
                gcode = output.read_bytes()
                area = footprint(gcode.decode("utf-8-sig"), profile_bytes.decode("utf-8-sig"))
                area["supports"] = b";TYPE:Support material" in gcode
            except (OSError, ValueError, KeyError):
                return self.respond(422, error="footprint")
        if not area["fits"]:
            return self.respond(422, error="bed", area=area)
        token = secrets.token_urlsafe(24)
        self.server.pending_print = (token, printer["id"], hashlib.sha256(model).digest(), time.monotonic()+300, gcode)
        try:
            estimate = gcode_estimate(gcode.decode("utf-8-sig"))
        except (UnicodeDecodeError, ValueError):
            estimate = {}
        self.respond(200, area=area, token=token, estimate=estimate)

    def confirm_print(self, model, printer):
        pending = getattr(self.server, "pending_print", None)
        if not pending:
            return self.respond(409, error="expired")
        token, printer_id, digest, expiry, gcode = pending
        if time.monotonic() >= expiry:
            self.server.pending_print = None  # an expired check must not keep its G-code in memory
        if (self.headers.get("X-Printform-Confirmation") != token or printer["id"] != printer_id
                or hashlib.sha256(model).digest() != digest or time.monotonic() >= expiry):
            return self.respond(409, error="expired")
        self.server.pending_print = None
        with tempfile.TemporaryDirectory(prefix="printform-m5-") as directory:
            output = Path(directory) / "printform.gcode"
            try:
                output.write_bytes(gcode)
            except OSError:
                return self.respond(502, error="slice")
            search = None
            try:
                # ankerctl sends to the printer's address on the network, which the Anker account may not give (or it
                # changed): look for the printer first and store what answers. No answer: try the stored address.
                search = self.ankerctl("pppp", "lan-search", "--store", timeout=30)
            except (OSError, subprocess.TimeoutExpired):
                pass
            if search is not None and "No printers responded" in f"{search.stdout}{getattr(search, 'stderr', '')}":
                return self.respond(502, error="offline")  # otherwise ankerctl waits for the printer until the time limit
            try:
                sent = self.ankerctl("--printer", str(printer["index"]), "pppp", "print-file", str(output), timeout=180)
            except (OSError, subprocess.TimeoutExpired):
                return self.respond(502, error="unknown")
            if sent.returncode or "Successfully sent print job" not in sent.stdout + sent.stderr:
                return self.respond(502, error="unknown")
        self.respond(200, accepted=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ankerctl", type=Path, help="Path to ankerctl.py; not required with --prepare-only")
    parser.add_argument("--ankerctl-home", type=Path, help="Folder holding src/ankerctl.py and its venv (what Install everything creates)")
    parser.add_argument("--prepare-only", action='store_true', help='Disable all printer operations; slice preview only')
    parser.add_argument("--slicer", type=Path, help="PrusaSlicer CLI executable or macOS .app; defaults to Applications on Mac")
    parser.add_argument("--profile", required=True, type=Path, help="Exported PrusaSlicer INI for the M5 and loaded filament")
    parser.add_argument("--port", default=8765, type=int)
    parser.add_argument("--site", default=SITE, help="Web page allowed to print through this helper; empty = only this computer's own page")
    options = parser.parse_args()
    if not options.prepare_only and options.ankerctl is None and options.ankerctl_home is None:
        parser.error('--ankerctl or --ankerctl-home required unless --prepare-only is selected')
    if options.ankerctl_home is not None:
        options.ankerctl_home = options.ankerctl_home.expanduser().resolve()
    try:
        options.slicer = resolve_slicer(options.slicer, sys.platform)
    except ValueError as exc:
        parser.error(str(exc))
    for name in ("ankerctl", "profile"):
        if name == 'ankerctl' and (options.prepare_only or options.ankerctl_home is not None):
            options.ankerctl = None
            continue
        path = getattr(options, name).expanduser().resolve()
        if not path.is_file():
            parser.error(f"--{name} does not point to a file")
        setattr(options, name, path)
    handler = partial(PrintHandler, directory=Path(__file__).resolve().parent / "dist")
    with ExclusiveServer(("127.0.0.1", options.port), handler) as server:
        server.options = options
        server.job = Lock()
        print(f"Printform M5: http://127.0.0.1:{server.server_port}/", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
