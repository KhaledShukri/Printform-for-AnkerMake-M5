import {Manifold,curve,meshFrom} from './design.js';
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const distance=(p,a,b)=>{const v=[b[0]-a[0],b[1]-a[1]],q=[p[0]-a[0],p[1]-a[1]],t=Math.max(0,Math.min(1,(q[0]*v[0]+q[1]*v[1])/(v[0]**2+v[1]**2)));return Math.hypot(q[0]-t*v[0],q[1]-t*v[1]);};
function intersects(a,b,c,d){const eps=1e-8,ab1=cross(a,b,c),ab2=cross(a,b,d),cd1=cross(c,d,a),cd2=cross(c,d,b);if(ab1*ab2<0&&cd1*cd2<0)return true;return (Math.abs(ab1)<eps&&distance(c,a,b)<eps)||(Math.abs(ab2)<eps&&distance(d,a,b)<eps)||(Math.abs(cd1)<eps&&distance(a,c,d)<eps)||(Math.abs(cd2)<eps&&distance(b,c,d)<eps);}
function inside(p,points){let yes=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
export function validateSketch(spec){
 if(!spec||spec.version!==1||Object.keys(spec).some(k=>!['version','points','holes','height','color'].includes(k)))throw Error('invalid');
 const {points,holes,height,color}=spec;
 if(!Array.isArray(points)||points.length<3||points.length>64||!Array.isArray(holes)||holes.length>8||!finite(height)||height<1||height>250||!/^#[0-9a-f]{6}$/i.test(color))throw Error('invalid');
 if(points.some(p=>!Array.isArray(p)||p.length!==2||p.some(n=>!finite(n)||n<0||n>235)))throw Error('points');
 let area=0;
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])<.05)throw Error('shortEdge');area+=a[0]*b[1]-b[0]*a[1];
  for(let j=i+1;j<points.length;j++){if(j===i+1||(i===0&&j===points.length-1))continue;if(intersects(a,b,points[j],points[(j+1)%points.length]))throw Error('intersection');}
 }
 if(Math.abs(area)<2)throw Error('area');
 for(let i=0;i<holes.length;i++){
  const p=holes[i];if(!Array.isArray(p)||p.length!==3||p.some(n=>!finite(n))||p[2]<2||p[2]>150)throw Error('hole');
  const center=p.slice(0,2),radius=p[2]/2;if(!inside(center,points))throw Error('hole');
  for(let j=0;j<points.length;j++)if(distance(center,points[j],points[(j+1)%points.length])<radius+1.2)throw Error('holeWall');
  for(let j=0;j<i;j++)if(Math.hypot(p[0]-holes[j][0],p[1]-holes[j][1])<radius+holes[j][2]/2+1.2)throw Error('holeWall');
 }
 return {...spec,points:area>0?points.map(p=>[...p]):points.slice().reverse().map(p=>[...p]),holes:holes.map(p=>[...p])};
}
export function extrudeSketch(input){
 const spec=validateSketch(input),temporary=[],keep=s=>(temporary.push(s),s);
 try{
  let solid=keep(Manifold.extrude([spec.points],spec.height));
  for(const [x,y,d]of spec.holes){const cylinder=keep(Manifold.cylinder(spec.height+2,d/2,d/2,curve(d/2))),cut=keep(cylinder.translate([x,y,-1]));solid=keep(Manifold.difference([solid,cut]));}
  const mesh=meshFrom(solid),box=solid.boundingBox(),center=[(box.min[0]+box.max[0])/2,(box.min[1]+box.max[1])/2,box.min[2]];
  mesh.faces=mesh.faces.map(tri=>tri.map(v=>v.map((n,i)=>n-center[i])));return mesh;
 }finally{temporary.reverse().forEach(s=>s.delete());}
}
export function sketchPreset(kind,width=80,depth=50){
 if(!finite(width)||!finite(depth)||width<5||depth<5||width>235||depth>235)throw Error('points');
 if(kind==='circle')return Array.from({length:64},(_,i)=>[width/2+width/2*Math.cos(i*Math.PI/32),width/2+width/2*Math.sin(i*Math.PI/32)]);
 if(kind==='angle')return [[0,0],[width,0],[width,depth*.25],[width*.25,depth*.25],[width*.25,depth],[0,depth]];
 return [[0,0],[width,0],[width,depth],[0,depth]];
}
