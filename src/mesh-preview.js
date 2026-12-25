import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export function meshPreview(root) {
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));root.append(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.1,3000);camera.up.set(0,0,1);
 scene.add(new THREE.HemisphereLight(0xffffff,0x26334f,3));const lamp=new THREE.DirectionalLight(0xffffff,3);lamp.position.set(100,-100,200);scene.add(lamp);
 const controls=new OrbitControls(camera,renderer.domElement);let content=null;
 function draw(){if(root.closest('[hidden]')||!root.clientWidth)return;renderer.setSize(root.clientWidth,340,false);camera.aspect=root.clientWidth/340;camera.updateProjectionMatrix();renderer.render(scene,camera);}
 controls.addEventListener('change',draw);new ResizeObserver(draw).observe(root);
 function replace(object){if(content){scene.remove(content);content.geometry.dispose();content.material.dispose();}content=object;scene.add(content);draw();}
 // Size marks (owner request 10 Dec 2026): a 1 cm grid under the model and the width, depth and height in mm on its edges.
 let marks=null;
 const note=document.createElement('p');note.className='preview-scale';note.dir='ltr';note.textContent='▦ = 1 cm';note.hidden=true;root.append(note);
 function clearMarks(){if(!marks)return;scene.remove(marks);marks.traverse(item=>{item.geometry?.dispose();item.material?.map?.dispose();item.material?.dispose();});marks=null;note.hidden=true;}
 function label(text,size){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=72;const g=canvas.getContext('2d');
  g.fillStyle='rgba(8,20,36,.82)';g.beginPath();g.roundRect(4,8,248,56,16);g.fill();
  g.fillStyle='#ffe27a';g.font='bold 34px system-ui, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,128,37);
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),depthTest:false,transparent:true}));
  sprite.scale.set(size*.42,size*.118,1);sprite.renderOrder=2;return sprite;
 }
 function showMarks(box){
  clearMarks();marks=new THREE.Group();
  const lo=box.min,hi=box.max,w=hi.x-lo.x,d=hi.y-lo.y,h=hi.z-lo.z,size=Math.max(w,d,h,10);
  const cells=Math.min(60,Math.ceil(Math.max(w,d)*1.4/10)+1),grid=new THREE.GridHelper(cells*10,cells,0x7d93ad,0x3d5068);
  grid.rotation.x=Math.PI/2;grid.position.set((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z-.05);grid.material.transparent=true;grid.material.opacity=.55;marks.add(grid);
  const gap=size*.06,line=points=>new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p))),new THREE.LineBasicMaterial({color:0xffe27a}));
  const mm=n=>`${Math.round(n*10)/10} mm`;
  marks.add(line([[lo.x,lo.y-gap,lo.z],[hi.x,lo.y-gap,lo.z]]),line([[hi.x+gap,lo.y,lo.z],[hi.x+gap,hi.y,lo.z]]),line([[hi.x+gap,lo.y-gap,lo.z],[hi.x+gap,lo.y-gap,hi.z]]));
  const tags=[[mm(w),[(lo.x+hi.x)/2,lo.y-gap*3,lo.z]],[mm(d),[hi.x+gap*4.5,(lo.y+hi.y)/2+d*.15,lo.z]],[mm(h),[hi.x+gap,lo.y-gap,hi.z+gap*1.6]]];
  for(const [text,at] of tags){const tag=label(text,size);tag.position.set(...at);marks.add(tag);}
  scene.add(marks);note.hidden=false;
 }
 return {
  model(faces,color=0x6cddff,triangles=null){
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute((triangles?.map(item=>item.face)??faces).flat(2),3));
   if(triangles){
    const rgb=new THREE.Color();
    const colors=triangles.flatMap(item=>{rgb.set(item.color);return [...rgb,...rgb,...rgb];});
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
   }
   geometry.computeVertexNormals();geometry.computeBoundingBox();
   const box=geometry.boundingBox,center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()).length();
   camera.position.copy(center).add(new THREE.Vector3(size*1.05,-size*1.6,size*1.1));
   controls.target.copy(center);controls.update();
   showMarks(box);
   replace(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:triangles?0xffffff:color,vertexColors:!!triangles,roughness:.55,side:THREE.DoubleSide})));
  },
  color(value){if(content?.isMesh){content.material.color.set(value);draw();}},
  layer(layer){clearMarks();const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(layer.segments.flat(),3));geometry.computeBoundingBox();const center=geometry.boundingBox.getCenter(new THREE.Vector3()),size=Math.max(20,geometry.boundingBox.getSize(new THREE.Vector3()).length());camera.position.copy(center).add(new THREE.Vector3(size*.5,-size*.9,size*1.2));controls.target.copy(center);controls.update();replace(new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xffc76e})));},draw
 };
}
