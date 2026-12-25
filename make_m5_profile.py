"""Builds a flat PrusaSlicer INI for the AnkerMake M5 from the official Anker vendor bundle that ships inside PrusaSlicer.

Nothing is invented: every value comes from PrusaSlicer's own Anker.ini (printer AnkerMake M5 0.4 nozzle, its default print
preset and the chosen filament preset). The result is what prepare_local.py expects (printer_model M5, filament type,
nozzle). It is a starting point: check that the filament shown in Printform is the one actually loaded in the printer.
"""
import argparse
import re
import sys
from pathlib import Path

DROP = {'inherits', 'compatible_printers', 'compatible_printers_condition', 'compatible_prints', 'compatible_prints_condition',
        'default_print_profile', 'default_filament_profile', 'printer_settings_id', 'print_settings_id', 'filament_settings_id',
        'printer_vendor', 'printer_model_name', 'thumbnail'}
PRINTER = 'AnkerMake M5 (0.4 mm nozzle)'


def parse(path):
    sections, current = {}, None
    for raw in path.read_text(encoding='utf-8-sig').splitlines():
        line = raw.strip()
        if not line or line.startswith('#'):
            continue
        header = re.fullmatch(r'\[([^:\]]+):(.+)\]', line)
        if header:
            current = sections.setdefault((header.group(1), header.group(2)), {})
        elif line.startswith('['):
            current = None
        elif current is not None and '=' in line:
            key, _, value = line.partition('=')
            current[key.strip()] = value.strip()
    return sections


def resolve(sections, kind, name, seen=()):
    if (kind, name) in seen or (kind, name) not in sections:
        raise ValueError(f'preset not found: {kind}:{name}')
    own = sections[(kind, name)]
    merged = {}
    for parent in [p.strip() for p in own.get('inherits', '').split(';') if p.strip()]:
        merged.update(resolve(sections, kind, parent, seen + ((kind, name),)))
    merged.update(own)
    return merged


def find_vendor(explicit):
    if explicit:
        return Path(explicit)
    candidates = [
        Path('C:/Program Files/Prusa3D/PrusaSlicer/resources/profiles/Anker.ini'),
        Path('C:/Program Files (x86)/Prusa3D/PrusaSlicer/resources/profiles/Anker.ini'),
        Path('/Applications/PrusaSlicer.app/Contents/Resources/profiles/Anker.ini'),
        Path.home() / 'Applications/PrusaSlicer.app/Contents/Resources/profiles/Anker.ini',
    ]
    return next((p for p in candidates if p.is_file()), None)


def fix_bed_shape(value):
    """PrusaSlicer's Anker.ini has the typo '235-0' for the corner 235x0; write the corner the way PrusaSlicer itself reads it."""
    pattern = r'^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$'
    return ','.join(re.sub(pattern, r'\1x\2', corner.strip()) for corner in value.split(','))


def build(vendor, filament='Generic PLA @ANKER'):
    sections = parse(vendor)
    printer = resolve(sections, 'printer', PRINTER)
    print_name = printer.get('default_print_profile') or ''
    # The default print preset of the M5 printer is not always present in the bundle: fall back to the NORMAL 0.20 mm one.
    if ('print', print_name) not in sections:
        print_name = '0.20 mm NORMAL (0.4 mm nozzle) @ANKER'
    config = {}
    for kind, name in (('print', print_name), ('filament', filament), ('printer', PRINTER)):
        config.update(resolve(sections, kind, name))
    # PrusaSlicer's own Anker.ini has the typo '235-0' for the bed corner 235x0 (PrusaSlicer reads it as 235x0 and writes 235x0 in its G-code). Write the corrected corner so the bed-fit check can read the profile.
    if 'bed_shape' in config:
        config['bed_shape'] = fix_bed_shape(config['bed_shape'])
    lines = [f'{k} = {v}' for k, v in config.items() if k not in DROP]
    header = f'# Generated from PrusaSlicer Anker.ini: {PRINTER} / {print_name} / {filament}\n'
    return header + '\n'.join(lines) + '\n', print_name


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--vendor', help='Path to PrusaSlicer resources/profiles/Anker.ini (auto-detected by default)')
    parser.add_argument('--filament', default='Generic PLA @ANKER', help='Filament preset name from Anker.ini')
    parser.add_argument('--out', required=True, type=Path)
    args = parser.parse_args()
    vendor = find_vendor(args.vendor)
    if not vendor or not vendor.is_file():
        print('PrusaSlicer Anker.ini not found: install PrusaSlicer first.', file=sys.stderr)
        return 2
    text, print_name = build(vendor, args.filament)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(text, encoding='utf-8')
    print(f'Wrote {args.out} (printer {PRINTER}, print {print_name}, filament {args.filament})')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
