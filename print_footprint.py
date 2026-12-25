"""Conservative bounds for deposited paths in text PrusaSlicer G-code."""
import math
import re

NUMBER = r"[+-]?(?:\d+(?:\.\d*)?|\.\d+)"
WORD = re.compile(r"([A-Z])\s*(" + NUMBER + r")")
SAFE_G = {"G4", "G10", "G11", "G21", "G29"}
UNVERIFIED_MOTION = {"M92", "M206", "M218", "M290", "M428", "M600", "M605"}


def profile_bed(text):
    settings = dict(re.findall(r"^([a-z_]+)[ \t]*=[ \t]*([^\r\n]*)", text, re.M))
    if settings.get("printer_model", "").strip() not in {"M5", "AnkerMake M5", "V8111", "V8111_Model"}:
        raise ValueError("footprint")
    corners = {tuple(map(float, point.strip().split("x"))) for point in settings["bed_shape"].split(",")}
    xs, ys = zip(*corners)
    left, right, front, back = min(xs), max(xs), min(ys), max(ys)
    if (corners != {(x, y) for x in (left, right) for y in (front, back)}
            or not all(math.isfinite(n) for n in (left, right, front, back))
            or not 0 < right-left <= 235.001 or not 0 < back-front <= 235.001
            or left < -0.001 or front < -0.001 or right > 235.001 or back > 235.001):  # the M5 bed is 0..235: a shifted profile would send coordinates the printer does not have
        raise ValueError("footprint")
    # A multi-extruder profile lists one nozzle per extruder ("0.4,0.4"): read every one and use the widest.
    nozzles = [float(part) for part in settings["nozzle_diameter"].split(",") if part.strip()]
    if not nozzles or not all(.2 <= n <= 1 for n in nozzles):
        raise ValueError("footprint")
    nozzle = max(nozzles)
    widths = [1.5 * nozzle]
    for key, value in settings.items():
        if key.endswith("extrusion_width"):
            for value in value.split(","):
                value = value.strip()
                if not value:
                    continue
                widths.append(float(value[:-1]) / 100 * max(1, nozzle) if value.endswith("%") else float(value))
    if not all(math.isfinite(width) and width >= 0 for width in widths):
        raise ValueError("footprint")
    return (left, right, front, back), max(widths)


def footprint(gcode, profile):
    bed, width = profile_bed(profile)
    if "\x00" in gcode:
        raise ValueError("footprint")
    for observed in re.findall(r"^;\s*WIDTH:\s*(" + NUMBER + r")", gcode, re.M):
        width = max(width, float(observed))
    position = dict.fromkeys("XYZ", None)
    position["E"] = 0.0
    absolute = absolute_e = True
    low, high = [math.inf] * 3, [-math.inf] * 3
    travel = False  # a move without extrusion that leaves the M5 volume: reported as a warning, never a refusal
    for line in gcode.splitlines():
        command = line.split(";", 1)[0].strip().upper()
        if not command:
            continue
        match = re.fullmatch(r"([GMT]\d+)(.*)", command)
        if not match:
            raise ValueError("footprint")
        code, tail = match.groups()
        if code in {"G90", "G91"}:
            absolute = absolute_e = code == "G90"
        elif code in {"M82", "M83"}:
            absolute_e = code == "M82"
        elif code in {"G0", "G1", "G92"}:
            words = WORD.findall(tail)
            if WORD.sub("", tail).strip() or len(dict(words)) != len(words):
                raise ValueError("footprint")
            values = {axis: float(number) for axis, number in words}
            if values.keys() - set("XYZEF") or not all(map(math.isfinite, values.values())):
                raise ValueError("footprint")
            if code == "G92":
                if values.keys() != {"E"}:
                    raise ValueError("footprint")
                position["E"] = values["E"]
                continue
            before = position.copy()
            for axis, value in values.items():
                if axis == "F":
                    continue
                mode = absolute_e if axis == "E" else absolute
                position[axis] = value if mode else None if before[axis] is None else before[axis] + value
            for axis, limit in zip("XYZ", (235, 235, 250)):
                if axis in values and position[axis] is not None and not -0.001 <= position[axis] <= limit + 0.001:
                    travel = True
            if position["E"] > before["E"] and values.keys() & {"X", "Y", "Z"}:
                for i, axis in enumerate("XYZ"):
                    if before[axis] is None or position[axis] is None:
                        raise ValueError("footprint")
                    low[i] = min(low[i], before[axis], position[axis])
                    high[i] = max(high[i], before[axis], position[axis])
        elif code == "G28":
            position.update(dict.fromkeys("XYZ"))
        elif ((code.startswith("G") and code not in SAFE_G)
              or (code in {"G10", "G11"} and tail.strip())
              or (code.startswith("T") and code != "T0")
              or code in UNVERIFIED_MOTION):
            raise ValueError("footprint")
    if not all(map(math.isfinite, low + high)):
        raise ValueError("footprint")
    left, right, front, back = bed
    pad = width / 2
    bounds = [low[0]-pad, high[0]+pad, low[1]-pad, high[1]+pad]
    over = [left-bounds[0], bounds[1]-right, front-bounds[2], bounds[3]-back]
    return {
        "width": math.ceil((bounds[1]-bounds[0])*100)/100,
        "depth": math.ceil((bounds[3]-bounds[2])*100)/100,
        "height": math.ceil(high[2]*100)/100,
        "over": [max(0, math.ceil(n*100)/100) for n in over],
        "box": [
            (bounds[0]-left)/(right-left),
            (back-bounds[3])/(back-front),
            (bounds[1]-bounds[0])/(right-left),
            (bounds[3]-bounds[2])/(back-front),
        ],
        "fits": max(over) <= 0 and low[2] >= 0 and high[2] <= 250,
        "travel": travel,
    }
