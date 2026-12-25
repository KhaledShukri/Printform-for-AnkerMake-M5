import { customMesh, readFlatSVG } from './custom-model.js';
import { createLettering } from './shapes.js';
import { studioOutput } from './studio-output.js';

const words = {
  en: {title:'Customization tools', kind:'Design', key:'Keychain', plate:'Nameplate or badge', cutter:'Outline cutter',
    text:'Name or label', file:'Flat artwork file', width:'Width (mm)', depth:'Depth (mm)', thickness:'Thickness / cutter height (mm)',
    relief:'Letter height or engraving depth (mm)', wall:'Cutter wall (mm)', hole:'Ring hole diameter (mm)',
    placement:'Ring hole position', left:'Left', right:'Right', finish:'Lettering', raised:'Raised', engraved:'Engraved',
    base:'Base color', top:'Raised lettering color', generate:'Preview design',
    guide:'Type a name or use a flat SVG for a logo. For a cutter, use an SVG or a single solid black silhouette on white or transparent PNG/JPG. Cutter width is measured across the longest axis of the cutting opening.',
    invalid:'Check dimensions, name and artwork. Use a simple filled SVG with outlined text, or a cutter image with one solid silhouette and no holes.'},
  ar: {title:'أدوات التخصيص', kind:'نوع التصميم', key:'ميدالية مفاتيح', plate:'لوحة اسم أو بادج', cutter:'قاطع من رسمة',
    text:'الاسم أو النص', file:'ملف رسمة مسطّحة', width:'العرض (مم)', depth:'العمق (مم)', thickness:'السُمك أو ارتفاع القاطع (مم)',
    relief:'ارتفاع الكتابة أو عمق الحفر (مم)', wall:'سُمك جدار القاطع (مم)', hole:'قطر فتحة الحلقة (مم)',
    placement:'مكان فتحة الحلقة', left:'شمال', right:'يمين', finish:'الكتابة', raised:'بارزة', engraved:'محفورة',
    base:'لون القاعدة', top:'لون الكتابة البارزة', generate:'اعرض التصميم',
    guide:'اكتب الاسم أو استخدم SVG مسطّح للوجو. للقاطع استخدم SVG أو شكل أسود واحد على خلفية بيضاء أو شفافة بصيغة PNG أو JPG. عرض القاطع هو أطول بُعد للفتحة الداخلية.',
    invalid:'راجع المقاسات والاسم والرسمة. استخدم SVG بسيط مملوء والحروف فيه محوّلة لأشكال، أو صورة قاطع فيها شكل مصمت واحد من غير ثقوب.'}
};

async function readSilhouette(file) {
  const image = await createImageBitmap(file);
  try {
    const scale = 96 / Math.max(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    context.drawImage(image,0,0,canvas.width,canvas.height);
    const {width,height} = canvas;
    const {data} = context.getImageData(0,0,width,height);
    const dark = (x,y) => {
      const i = (x+y*width)*4;
      return data[i+3] > 127 && data[i]+data[i+1]+data[i+2] < 384;
    };
    const contours = [];
    for(let y=0;y<height;y++){
      for(let x=0;x<width;x++){
        if(!dark(x,y)) continue;
        const start=x;
        while(x+1<width && dark(x+1,y)) x++;
        contours.push([[start,-y-1],[x+1,-y-1],[x+1,-y],[start,-y]]);
      }
    }
    return contours;
  } finally { image.close(); }
}

export function initCustomStudio(root,getLanguage,{onPrint,onChange}={}) {
  const select = (id,options) => `<select id="custom-${id}">${options.map(key=>`<option value="${key}" data-custom="${key}"></option>`).join('')}</select>`;
  const field = (id,control,scope='') => `<label data-scope="${scope}"><span data-custom="${id}"></span>${control}</label>`;
  const input = (id,type,value,extra='') => `<input id="custom-${id}" type="${type}" value="${value}" ${extra}>`;
  const number = (id,value,scope) => field(id,input(id,'number',value,'step="0.1" required'),scope);
  root.innerHTML = `<summary data-custom="title"></summary><p class="photo-note" data-custom="guide"></p>
    <form class="advanced-controls">
      ${field('kind',select('kind',['key','plate','cutter']))}
      ${field('text',input('text','text','','maxlength="40" dir="auto"'),'label')}
      ${field('file','<input id="custom-file" type="file">')}
      ${number('width',65)}${number('depth',28,'label')}${number('thickness',3)}
      ${number('relief',1,'label')}${number('wall',1.2,'cutter')}${number('hole',5,'key')}
      ${field('placement',select('placement',['left','right']),'key')}
      ${field('finish',select('finish',['raised','engraved']),'plate')}
      ${field('base',input('base','color','#3268f2'))}${field('top',input('top','color','#ffffff'),'raised')}
      <button class="primary" data-custom="generate"></button>
    </form><p role="status"></p><div class="custom-output"></div>`;
  const $ = id=>root.querySelector('#custom-'+id);
  const form=root.querySelector('form'), status=root.querySelector('[role=status]');
  const output=studioOutput(root.querySelector('.custom-output'),{getLanguage,onPrint,onChange},'custom');
  let revision=0, invalid=false;
  function refresh() {
    const t=words[getLanguage()];
    root.querySelectorAll('[data-custom]').forEach(node=>node.textContent=t[node.dataset.custom]);
    status.textContent=invalid?t.invalid:'';
    output.refresh();
  }
  function syncFields() {
    const kind=$('kind').value;
    const visible=new Set(['',kind]);
    if(kind!=='cutter') visible.add('label');
    if(kind==='key'||kind==='plate'&&$('finish').value==='raised') visible.add('raised');
    root.querySelectorAll('[data-scope]').forEach(label=>{
      label.hidden=!visible.has(label.dataset.scope);
      label.querySelector('input,select').disabled=label.hidden;
    });
    $('file').accept=kind==='cutter'?'.svg,.png,.jpg,.jpeg':'.svg';
  }
  function invalidate() {
    revision++;
    invalid=false;
    output.clear();
    refresh();
  }
  form.addEventListener('input',()=>{
    syncFields();
    invalidate();
  });
  $('kind').addEventListener('change',()=>{
    $('file').value='';
    $('thickness').value=$('kind').value==='cutter'?'12':'3';
    syncFields();
  });
  form.onsubmit=async event=>{
    event.preventDefault();
    invalidate();
    const ticket=revision, kind=$('kind').value, file=$('file').files[0];
    try {
      const spec=Object.fromEntries(['width','depth','thickness','relief','wall','hole'].map(id=>[id,$(id).valueAsNumber]));
      spec.kind=kind;
      spec.placement=$('placement').value;
      spec.finish=kind==='key'?'raised':$('finish').value;
      if(file) {
        if(file.size>2*1024*1024) throw Error('file');
        if(/\.svg$/i.test(file.name)) spec.contours=readFlatSVG(await file.text());
        else if(kind==='cutter' && /\.(png|jpe?g)$/i.test(file.name)) spec.contours=await readSilhouette(file);
        else throw Error('file');
      } else if(kind!=='cutter') {
        spec.lettering=createLettering($('text').value.trim(),spec.width-(kind==='key'?22:0),spec.depth);
        if(!spec.lettering) throw Error('text');
      }
      if(ticket!==revision) return;
      const stops=kind!=='cutter'&&spec.finish==='raised'?[{height:Math.fround(spec.thickness),color:$('top').value}]:[];
      output.show(customMesh(spec),$('base').value,stops);
    } catch {
      if(ticket!==revision) return;
      invalid=true;
      refresh();
    }
  };
  syncFields();
  refresh();
  return {refresh,getModel:output.getModel,setPrintStatus:output.setPrintStatus};
}
