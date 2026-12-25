"""The Windows program: serves Printform on this computer and opens it in the browser.

A small window (English / Arabic) shows what is ready. Closing the window stops the local server. Nothing is printed
from here: a job is sent only after Print and then Confirm in the page.
"""
import json
import os
import sys
import threading
import urllib.request
import webbrowser
from argparse import Namespace
from functools import partial
from pathlib import Path
from threading import Lock

import make_m5_profile
import print_local

VERSION = "1.0.0"
NAME = "Printform for AnkerMake M5"
PORT = 8765
URL = f"http://127.0.0.1:{PORT}/"
HOME = Path(__file__).resolve().parent
DATA = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "PrintformM5"
GUIDE = "https://github.com/KhaledShukri/Printform-for-AnkerMake-M5#readme"
SLICER_PAGE = "https://www.prusa3d.com/page/prusaslicer_424/"

TEXT = {
    "en": {
        "open": "Open Printform", "guide": "Guide", "slicer": "Get PrusaSlicer", "language": "العربية",
        "running": "Printform is running on this computer.", "keep": "Keep this window open. Closing it stops Printform.",
        "ready": "PrusaSlicer found: slicing is ready.",
        "noslicer": "PrusaSlicer is not installed: design and download work. Install it to slice and print.",
        "noanker": "Wi-Fi printing is not set up: press Install everything in the page.",
        "anker": "Wi-Fi printing tool found.", "busy": "Another program is using port 8765. Close it and start Printform again.",
    },
    "ar": {
        "open": "افتح Printform", "guide": "الشرح", "slicer": "نزّل PrusaSlicer", "language": "English",
        "running": "Printform شغال على الكمبيوتر ده.", "keep": "سيب النافذة دي مفتوحة. قفلها بيوقف البرنامج.",
        "ready": "PrusaSlicer موجود: تقطيع الملف جاهز.",
        "noslicer": "PrusaSlicer مش متسطّب: التصميم والتنزيل شغالين. سطّبه علشان تقطّع وتطبع.",
        "noanker": "الطباعة بالواي فاي لسه مش متجهزة: دوس «ثبّت كل حاجة» في الصفحة.",
        "anker": "أداة الطباعة بالواي فاي موجودة.", "busy": "فيه برنامج تاني مستخدم المنفذ 8765. اقفله وشغّل Printform تاني.",
    },
}


def find_slicer():
    for root in (os.environ.get("ProgramFiles"), os.environ.get("ProgramFiles(x86)"), os.environ.get("LOCALAPPDATA")):
        if root:
            path = Path(root) / "Prusa3D" / "PrusaSlicer" / "prusa-slicer-console.exe"
            if path.is_file():
                return path
    return None


def find_ankerctl():
    for home in (Path("C:/Printform/ankerctl"), DATA / "ankerctl"):
        if (home / "src" / "ankerctl.py").is_file():
            return home
    return None


def prepare_profile(slicer):
    """An existing profile is never overwritten: the person may have replaced it with their own export."""
    profile = DATA / "m5-profile.ini"
    if slicer and not profile.is_file():
        vendor = slicer.parent / "resources" / "profiles" / "Anker.ini"
        if vendor.is_file():
            DATA.mkdir(parents=True, exist_ok=True)
            text, _ = make_m5_profile.build(vendor)
            profile.write_text(text, encoding="utf-8")
    return profile


def already_running():
    try:
        with urllib.request.urlopen(URL + "api/m5/prepare", timeout=2) as answer:
            body = answer.read()
    except urllib.error.HTTPError as error:
        body = error.read()
    except OSError:
        return False
    try:
        return json.loads(body).get("protocol") == "printform-local-v1"
    except (ValueError, AttributeError):
        return False


def make_server(port=PORT):
    slicer = find_slicer()
    ankerctl = find_ankerctl()
    options = Namespace(slicer=slicer, profile=prepare_profile(slicer), prepare_only=slicer is None,
                        ankerctl=None, ankerctl_home=ankerctl or Path("C:/Printform/ankerctl"), site=print_local.SITE, port=port)

    class Quiet(print_local.PrintHandler):
        def log_message(self, *args):
            pass  # a windowed program has no console to write to

    server = print_local.ExclusiveServer(("127.0.0.1", port), partial(Quiet, directory=HOME / "dist"))
    server.options = options
    server.job = Lock()
    return server


def self_test():
    """Used by the build: the packaged program serves its page on a free port. No window, no browser."""
    server = make_server(0)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{server.server_port}/", timeout=10) as answer:
            return 0 if b"<title>Printform" in answer.read() else 1
    finally:
        server.shutdown()


def main():
    if "--self-test" in sys.argv:
        return self_test()
    import tkinter as tk

    language = ["ar" if "--arabic" in sys.argv else "en"]
    server, problem = None, None
    if not already_running():
        try:
            server = make_server()
        except OSError:
            problem = "busy"
        else:
            threading.Thread(target=server.serve_forever, daemon=True).start()

    window = tk.Tk()
    window.title(f"{NAME} {VERSION}")
    window.configure(bg="#101a33", padx=28, pady=22)
    window.resizable(False, False)
    icon = HOME / "icon.ico"
    if icon.is_file():
        window.iconbitmap(str(icon))

    def label(size=10, color="#c9d4ee", weight="normal"):
        item = tk.Label(window, bg="#101a33", fg=color, font=("Segoe UI", size, weight), wraplength=420, justify="center")
        item.pack(pady=3)
        return item

    def button(command, color="#22315c"):
        item = tk.Button(window, command=command, bg=color, fg="white", activebackground="#3a4f8f", activeforeground="white",
                         relief="flat", font=("Segoe UI", 11, "bold"), width=26, pady=6, cursor="hand2")
        item.pack(pady=4)
        return item

    title = label(16, "#ffffff", "bold")
    title.configure(text=NAME)
    state, slicing, printing = label(11, "#7ee2a8", "bold"), label(), label()
    open_button = button(lambda: webbrowser.open(URL), "#3268f2")
    slicer_button = button(lambda: webbrowser.open(SLICER_PAGE))
    guide_button = button(lambda: webbrowser.open(GUIDE))

    def switch():
        language[0] = "en" if language[0] == "ar" else "ar"
        paint()

    language_button = button(switch)
    keep = label(9, "#8d9ac0")

    def paint():
        words = TEXT[language[0]]
        state.configure(text=words[problem or "running"], fg="#ff9d8a" if problem else "#7ee2a8")
        slicing.configure(text=words["ready" if find_slicer() else "noslicer"])
        printing.configure(text=words["anker" if find_ankerctl() else "noanker"])
        for item, key in ((open_button, "open"), (slicer_button, "slicer"), (guide_button, "guide"), (language_button, "language")):
            item.configure(text=words[key])
        keep.configure(text=words["keep"])
        if find_slicer():
            slicer_button.pack_forget()

    paint()
    if problem:
        open_button.configure(state="disabled")
    else:
        window.after(400, lambda: webbrowser.open(URL))
    window.mainloop()
    if server:
        server.shutdown()
    return 0


if __name__ == "__main__":
    sys.exit(main())
