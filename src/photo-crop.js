// Photo tips and an optional crop (owner request 10 Dec 2026): the model is better when the photo shows only the
// object. The visitor turns Crop on, drags a box on the photo, and only that part is uploaded. Done in the browser.
const words = {
  en: {
    tips: 'For a good model: one object only · a plain background that differs from it · even light, no hard shadows · the whole object in the frame, seen a little from above.',
    crop: 'Crop the photo', cropping: 'Drag a box around the object, then press Done.', done: 'Done', clear: 'Remove the crop',
    kept: 'Only the part inside the box will be sent.',
  },
  ar: {
    tips: 'عشان المجسّم يطلع كويس: حاجة واحدة بس في الصورة · خلفية سادة لونها مختلف عنها · إضاءة متساوية من غير ظل قوي · الحاجة كلها جوه الصورة ومتصوّرة من فوق شوية.',
    crop: 'قُص الصورة', cropping: 'اسحب مربع حوالين الحاجة، وبعدين اضغط تمام.', done: 'تمام', clear: 'شيل القص',
    kept: 'الجزء اللي جوه المربع بس هو اللي هيتبعت.',
  },
};
const clamp = n => Math.min(1, Math.max(0, n));

export function photoCrop(img, getLanguage) {
  const frame = document.createElement('div');
  frame.className = 'photo-crop';
  img.before(frame);
  frame.append(img);
  const box = document.createElement('div');
  box.className = 'photo-crop-box';
  box.hidden = true;
  frame.append(box);
  const panel = document.createElement('div');
  panel.className = 'photo-crop-panel';
  const tips = document.createElement('p');
  tips.className = 'photo-note';
  tips.id = 'photo-tips';
  const toggle = document.createElement('button');
  toggle.type = 'button'; toggle.id = 'photo-crop';
  const clear = document.createElement('button');
  clear.type = 'button'; clear.id = 'photo-crop-clear';
  const note = document.createElement('p');
  note.className = 'photo-note'; note.id = 'photo-crop-note';
  panel.append(tips, toggle, clear, note);
  frame.after(panel);
  let area = null, active = false, start = null;

  const point = event => {
    const r = img.getBoundingClientRect();
    return [clamp((event.clientX - r.left) / r.width), clamp((event.clientY - r.top) / r.height)];
  };
  function draw() {
    const copy = words[getLanguage()] || words.en;
    tips.textContent = copy.tips;
    toggle.textContent = active ? copy.done : copy.crop;
    clear.textContent = copy.clear;
    toggle.hidden = img.hidden;
    clear.hidden = !area || active || img.hidden;
    note.textContent = img.hidden ? '' : active ? copy.cropping : area ? copy.kept : '';
    frame.classList.toggle('cropping', active);
    box.hidden = !area;
    if (area) Object.assign(box.style, { left: area[0] * 100 + '%', top: area[1] * 100 + '%', width: (area[2] - area[0]) * 100 + '%', height: (area[3] - area[1]) * 100 + '%' });
  }
  frame.addEventListener('pointerdown', event => {
    if (!active || img.hidden) return;
    event.preventDefault();
    frame.setPointerCapture?.(event.pointerId);
    start = point(event);
    area = [...start, ...start];
    draw();
  });
  frame.addEventListener('pointermove', event => {
    if (!active || !start) return;
    const [x, y] = point(event);
    area = [Math.min(start[0], x), Math.min(start[1], y), Math.max(start[0], x), Math.max(start[1], y)];
    draw();
  });
  const end = () => {
    if (!start) return;
    start = null;
    if (area && (area[2] - area[0] < .05 || area[3] - area[1] < .05)) area = null;   // a click, not a box
    draw();
  };
  frame.addEventListener('pointerup', end);
  frame.addEventListener('pointercancel', end);
  toggle.addEventListener('click', () => { active = !active; draw(); });
  clear.addEventListener('click', () => { area = null; draw(); });

  return {
    refresh: draw,
    reset() { area = null; active = false; start = null; draw(); },
    get area() { return area; },
    // The photo to send: the original, or the part inside the box as a new image of the same kind.
    async file(original) {
      if (!area || !img.naturalWidth) return original;
      const w = img.naturalWidth, h = img.naturalHeight;
      const sx = Math.round(area[0] * w), sy = Math.round(area[1] * h);
      const sw = Math.max(1, Math.round((area[2] - area[0]) * w)), sh = Math.max(1, Math.round((area[3] - area[1]) * h));
      const canvas = document.createElement('canvas');
      canvas.width = sw; canvas.height = sh;
      canvas.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const type = original.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
      const blob = await new Promise(resolve => canvas.toBlob(resolve, type, .95));
      if (!blob) return original;
      return new File([blob], 'photo-cropped.' + (type === 'image/jpeg' ? 'jpg' : 'png'), { type });
    },
  };
}
