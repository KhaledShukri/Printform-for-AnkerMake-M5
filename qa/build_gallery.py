"""Pictures for the shape gallery (owner request 10 Dec 2026): dist/gallery/<kind>.webp, one per catalog shape.

Each picture is the model the Description card makes from that shape's own example sentence (the same words the
gallery's "Make this" button types in), rendered once in headless Chrome with three.js. Run it after adding or
changing a shape:  py qa/build_gallery.py   (test/gallery.test.js fails when a shape has no picture)."""
import base64
import functools
import http.server
import json
import subprocess
import sys
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

repo = Path(__file__).resolve().parents[1]
out = repo / 'dist' / 'gallery'
SIZE = 160

ENTRY = """
import * as THREE from 'three';
import {catalog} from %(catalog)s;
import {parseDesignDescription,createDescriptionMesh} from %(description)s;
import {createDesignLettering} from %(shapes)s;
import {loadLibrary} from %(library)s;
import {colorHex} from %(design)s;
const size=%(size)d;
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(size,size);document.body.append(renderer.domElement);
window.kinds=Object.keys(catalog);
window.picture=async kind=>{
  const example=catalog[kind].example[0];
  const spec=parseDesignDescription(example);
  if(spec.error)throw Error(kind+': '+JSON.stringify(spec));
  const lettering=catalog[kind].lettered?createDesignLettering(kind,spec.values):null;
  await loadLibrary(kind,location.href);
  const model=createDescriptionMesh(spec,lettering);
  const parts=Object.values(model.parts||{body:model.faces});
  const scene=new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff,0x334466,2.2));
  const light=new THREE.DirectionalLight(0xffffff,2.4);light.position.set(1,-1.4,2.2);scene.add(light);
  const group=new THREE.Group();let offset=0;
  for(const faces of parts){
    const array=new Float32Array(faces.length*9);let i=0;
    for(const tri of faces)for(const p of tri){array[i++]=p[0];array[i++]=p[1];array[i++]=p[2];}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(array,3));geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:colorHex(spec.values.color),roughness:.55,metalness:.05,flatShading:faces.length<4000}));
    // A lid is shown beside its box.
    mesh.position.x=offset-geometry.boundingBox.min.x;offset+=geometry.boundingBox.max.x-geometry.boundingBox.min.x+4;
    group.add(mesh);
  }
  const box=new THREE.Box3().setFromObject(group),center=box.getCenter(new THREE.Vector3()),radius=box.getBoundingSphere(new THREE.Sphere()).radius;
  group.position.sub(center);scene.add(group);
  const camera=new THREE.PerspectiveCamera(30,1,radius/50,radius*20);camera.up.set(0,0,1);
  const distance=radius/Math.sin(THREE.MathUtils.degToRad(15))*1.02;
  camera.position.set(distance*.55,-distance*.68,distance*.48);camera.lookAt(0,0,0);
  renderer.render(scene,camera);
  for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();}
  return renderer.domElement.toDataURL('image/webp',.86);
};
window.ready=true;
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    only = set(sys.argv[1:])
    work = Path(tempfile.mkdtemp(prefix='printform-gallery-'))
    entry = work / 'gallery.mjs'
    names = {k: json.dumps((repo / 'src' / f).as_posix()) for k, f in
             [('catalog', 'catalog.js'), ('description', 'description-design.js'), ('shapes', 'shapes.js'),
              ('library', 'shape-library.js'), ('design', 'design.js')]}
    entry.write_text(ENTRY % {**names, 'size': SIZE}, encoding='utf-8')
    bundle = repo / 'dist' / '_gallery-build.js'
    subprocess.run(['node', '--input-type=module', '-e',
                    "import {build} from 'esbuild';await build({entryPoints:[" + json.dumps(str(entry)) +
                    "],bundle:true,format:'esm',external:['node:*'],nodePaths:[" + json.dumps(str(repo / 'node_modules')) +
                    "],outfile:" + json.dumps(str(bundle)) + "});"],
                   cwd=repo, check=True)
    page_file = repo / 'dist' / '_gallery-build.html'
    page_file.write_text('<!doctype html><body style="margin:0"><script type="module" src="_gallery-build.js"></script>', encoding='utf-8')
    http.server.ThreadingHTTPServer.request_queue_size = 128
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 8779), functools.partial(Quiet, directory=str(repo / 'dist')))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    out.mkdir(exist_ok=True)
    made = 0
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel='chrome', headless=True, args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto('http://127.0.0.1:8779/_gallery-build.html')
            page.wait_for_function('window.ready===true', timeout=60000)
            for kind in page.evaluate('window.kinds'):
                if only and kind not in only:
                    continue
                data = page.evaluate('k=>window.picture(k)', kind)
                assert data.startswith('data:image/webp;base64,'), kind
                (out / f'{kind}.webp').write_bytes(base64.b64decode(data.split(',', 1)[1]))
                made += 1
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()
        bundle.unlink(missing_ok=True)
        page_file.unlink(missing_ok=True)
    total = sum(f.stat().st_size for f in out.glob('*.webp'))
    print(json.dumps({'pictures': made, 'folder': str(out), 'kilobytes': round(total / 1024)}))


if __name__ == '__main__':
    main()
