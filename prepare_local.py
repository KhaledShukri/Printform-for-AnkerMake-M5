"""Slice-only helpers. No import of ankerctl and no printer operations."""
import hashlib
import math
import re
import struct
import subprocess
import tempfile
from pathlib import Path

from print_footprint import footprint, profile_bed


def profile_details(path):
    if path.stat().st_size > 2*1024*1024:
        raise ValueError('profile')
    return details_from_bytes(path.read_bytes())


def details_from_bytes(raw):
    # One read gives the details, the hash and (later) the exact bytes that are sliced, so what the user approved is what is used.
    text=raw.decode('utf-8-sig')
    def value(key):
        matches=re.findall(r'^'+re.escape(key)+r'\s*=\s*(.*?)\s*$',text,re.MULTILINE)
        return matches[-1] if matches else ''
    model=value('printer_model')
    material=value('filament_type').split(';')[0].strip('"')
    try:nozzle=float(value('nozzle_diameter').split(',')[0])
    except ValueError:nozzle=0
    ready=model in {'M5','AnkerMake M5','V8111','V8111_Model'} and bool(material) and .2<=nozzle<=1
    if ready:
        # The print-area check needs a valid rectangular bed: a profile without one is not ready.
        try:profile_bed(text)
        except (ValueError,KeyError,OverflowError):ready=False
    return {'ready':ready,'model':model[:40],'material':material[:40],'nozzle':nozzle,'hash':hashlib.sha256(raw).hexdigest()}


def validate_model(data):
    if not 84<len(data)<=10*1024*1024:
        raise ValueError('model')
    count=struct.unpack_from('<I',data,80)[0]
    if not 0<count<=200000 or len(data)!=84+50*count:
        raise ValueError('model')
    points=[]
    for i in range(count):
        coords=struct.unpack_from('<9f',data,84+50*i+12)
        if not all(math.isfinite(n) for n in coords):raise ValueError('model')
        points.extend(zip(coords[0::3],coords[1::3],coords[2::3]))
    check_solid(data,count)
    low=[min(p[i] for p in points) for i in range(3)]
    high=[max(p[i] for p in points) for i in range(3)]
    if any(high[i]-low[i]<=0 or high[i]-low[i]>[235.001,235.001,250.001][i] for i in range(3)) or low[2]<-.001:
        raise ValueError('model')


def check_solid(data,count):
    """The mesh must be a closed solid: no degenerate triangle, every edge shared by exactly two triangles that run in opposite directions, and a real volume."""
    ids={};edges=set();volume=0.0
    for i in range(count):
        c=struct.unpack_from('<9f',data,84+50*i+12)
        tri=[ids.setdefault(c[j:j+3],len(ids)) for j in (0,3,6)]
        ax,ay,az,bx,by,bz,cx,cy,cz=c
        ux,uy,uz=bx-ax,by-ay,bz-az;vx,vy,vz=cx-ax,cy-ay,cz-az
        nx,ny,nz=uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx
        if len(set(tri))<3 or nx*nx+ny*ny+nz*nz<1e-18:raise ValueError('model')
        volume+=(ax*(by*cz-bz*cy)-ay*(bx*cz-bz*cx)+az*(bx*cy-by*cx))/6
        for edge in ((tri[0],tri[1]),(tri[1],tri[2]),(tri[2],tri[0])):
            if edge in edges:raise ValueError('model')
            edges.add(edge)
    if any((v,u) not in edges for u,v in edges) or abs(volume)<1e-6:raise ValueError('model')
    # The faces around one corner must form ONE fan: two bodies touching at a single point are not a solid.
    fans={}
    for u,v in edges:fans.setdefault(u,{})
    for i in range(count):
        c=struct.unpack_from('<9f',data,84+50*i+12)
        a,b,d=(ids[c[j:j+3]] for j in (0,3,6))
        for corner,start,end in ((a,b,d),(b,d,a),(d,a,b)):fans[corner][start]=end
    for fan in fans.values():
        first=next(iter(fan));node=fan[first];length=1
        while node!=first and length<=len(fan):node=fan[node];length+=1
        if length!=len(fan):raise ValueError('model')


# Every slice (owner request 10 Dec 2026): Arachne walls keep thin parts (a leaf, fins, small letters) that the vendor's
# classic walls drop or print badly. A supported PrusaSlicer setting since 2.5.
WALLS='perimeter_generator = arachne\n'
# The print quality chosen in the page for direct printing. Fine = thin layers, slower outer wall, organic (tree) supports
# that are easier to remove from curved, detailed models.
QUALITY={
    'fast':{'layer':.28,'extra':''},
    'normal':{'layer':None,'extra':''},
    'fine':{'layer':.12,'extra':'external_perimeter_speed = 60\nperimeter_speed = 120\nsmall_perimeter_speed = 40\nsupport_material_style = organic\n'},
}


def quality_config(quality,profile):
    """Slicer settings for 'fast', 'normal' (the profile's own layer) or 'fine'. A layer thicker than 80% of the nozzle is never used."""
    if quality not in QUALITY:raise ValueError('settings')
    chosen=QUALITY[quality];config=WALLS
    if chosen['layer'] is not None and chosen['layer']<=profile['nozzle']*.8:config+=f"layer_height = {chosen['layer']}\n"
    return config+chosen['extra']


def gcode_estimate(gcode):
    """The slicer's own time and filament weight from the G-code comments ({} when it wrote none)."""
    found={}
    for line in gcode.splitlines()[-400:]:
        time=re.match(r'^;\s*estimated printing time \(normal mode\)\s*=\s*(.+?)\s*$',line,re.IGNORECASE)
        if time:found['time']=time.group(1)[:40]
        grams=re.match(r'^;\s*filament used \[g\]\s*=\s*([\d.]+)\s*$',line,re.IGNORECASE)
        if grams:found['grams']=round(float(grams.group(1)),1)
    return found


def settings_config(settings,profile):
    """The layer height, infill and supports chosen in the page, as slicer settings. Used by the preview and by printing the same preview."""
    try:layer=float(settings['layer']);density=int(settings['density']);support=settings['support']
    except (KeyError,ValueError,TypeError):raise ValueError('settings') from None
    if layer not in {.12,.16,.2,.24,.28} or layer>profile['nozzle']*.8 or not 0<=density<=100 or support not in {'profile','none','auto'}:
        raise ValueError('settings')
    config=WALLS+f'layer_height = {layer}\nfill_density = {density}%\n'
    if support!='profile':config+=f'support_material = {1 if support=="auto" else 0}\nsupport_material_auto = {1 if support=="auto" else 0}\n'
    return config


def prepare_model(data,options,settings,run=subprocess.run,expected_hash=None):
    validate_model(data)
    if options.profile.stat().st_size>2*1024*1024:raise ValueError('profile')
    profile_bytes=options.profile.read_bytes()
    profile=details_from_bytes(profile_bytes)
    if not profile['ready']:raise ValueError('profile')
    # The profile the user reviewed (its hash was shown by /api/m5/prepare) must still be the one on disk.
    if expected_hash is not None and expected_hash!=profile['hash']:raise ValueError('profile')
    chosen=settings_config(settings,profile)
    with tempfile.TemporaryDirectory(prefix='printform-prepare-') as directory:
        root=Path(directory);source=root/'model.stl';output=root/'prepared.gcode';override=root/'settings.ini'
        source.write_bytes(data)
        # Never execute configured post-processing scripts from this new preview route.
        override.write_text(chosen+'post_process = \nbinary_gcode = 0\n',encoding='ascii')
        snapshot=root/'profile.ini';snapshot.write_bytes(profile_bytes)  # slice from this private copy, never from the live file
        result=run([str(options.slicer),'--load',str(snapshot),'--load',str(override),'--export-gcode','--output',str(output),str(source)],capture_output=True,timeout=180,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        if result.returncode or not output.is_file() or not 0<output.stat().st_size<=8*1024*1024:
            raise ValueError('slice')
        gcode=output.read_text(encoding='utf-8-sig')
        if gcode.startswith('GCDE') or '\x00' in gcode:raise ValueError('slice')
        # Informational only: how much bed the toolpaths (brim, skirt, supports) really use. It never blocks the preview or the G-code download.
        try:area=footprint(gcode,profile_bytes.decode('utf-8-sig'))
        except (ValueError,OSError,KeyError):area=None
        return {'gcode':gcode,'profile':profile,'sent':False,'area':area}
