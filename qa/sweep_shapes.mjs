// Geometry sweep: every shape x form x (all-min, all-max, each field at min/max). Closed-mesh + M5 bounds. Read-only.
import {catalog,normalizeDesign,estimatePhone} from '../src/catalog.js';
import {createDesign} from '../src/shapes.js';
import {designForms} from '../src/design-forms.js';
import {inspectMesh} from '../src/photo-mesh.js';
const bad=[];let n=0,threw=0;
const lettering=[[-4,8,8,10]];
for(const kind of Object.keys(catalog)){
  const f=catalog[kind].fields,base=normalizeDesign(kind);
  const forms=Object.keys(designForms[kind]?.choices??designForms[kind]??{form:1});
  const combos=[{}];
  const min={},max={};for(const[k,[lo,hi]] of Object.entries(f)){min[k]=lo;max[k]=hi;}
  combos.push(min,max);
  for(const k of Object.keys(f)){combos.push({[k]:f[k][0]});combos.push({[k]:f[k][1]});}
  for(const form of (forms.length?forms:[undefined])){
    for(const c of combos){
      n++;const input={...base,...c,...(form?{form}:{})};
      try{
        const phone=kind==='stand'?estimatePhone('Galaxy S25 Ultra',true):undefined;
        const d=createDesign(kind,input,{phone,lettering});
        for(const faces of Object.values(d.parts??{main:d.faces})){
          const i=inspectMesh(faces);
          if(!i.closed)bad.push([kind,form,JSON.stringify(c),'not closed',i.badEdges,i.degenerate]);
          if(i.size.some((x,j)=>x>[235,235,250][j]+.01))bad.push([kind,form,JSON.stringify(c),'exceeds M5',i.size.map(x=>+x.toFixed(1)).join('x')]);
        }
      }catch(e){if(/Hinged box too deep|Box too small for magnets|too large for the other measurements/.test(e.message))continue;threw++;bad.push([kind,form,JSON.stringify(c),'THROW',e.message]);}
    }
  }
}
console.log('cases',n,'problems',bad.length,'threw',threw);
const seen=new Set();for(const b of bad){const k=b[0]+b[1]+b[3]+b[4];if(seen.has(k))continue;seen.add(k);console.log(b.join(' | '));}
