// Every catalog example (English + Arabic) must parse to its own shape and build a closed mesh within the M5 bed.
import {catalog} from '../src/catalog.js';
import {parseDesignDescription,createDescriptionMesh} from '../src/description-design.js';
import {inspectMesh} from '../src/photo-mesh.js';
let ok=0;const bad=[];
for(const [kind,def] of Object.entries(catalog)){
  for(const phrase of def.example){
    const r=parseDesignDescription(phrase);
    if(r.error||r.kind!==kind){bad.push([kind,phrase,r.error||r.kind,JSON.stringify(r.issues||r.detail||'')]);continue;}
    try{const m=createDescriptionMesh(r,[[-4,8,8,10]]);for(const f of Object.values(m.parts??{main:m.faces})){const i=inspectMesh(f);if(!i.closed||i.size.some((x,j)=>x>[235,235,250][j]+.01))throw Error('mesh '+i.size);}ok++;}catch(e){bad.push([kind,phrase,e.message]);}
  }
}
console.log('ok',ok,'bad',bad.length);for(const b of bad)console.log(b.join(' | '));
