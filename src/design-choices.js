import { catalog } from './catalog.js';
import { designGroups } from './design-presets.js';
import { designForms } from './design-forms.js';

const symbols = {
  stand: [
    ['shade', 'M7 35v4l18 6 16-8v-4l-17 7Z'],
    ['lit', 'M7 35l17-8 17 6-16 8Z'],
    ['face', 'M22 32l8-14 6 15-8 4Z'],
    ['shade', 'M30 8l4 2-4 23-4 2 4-8Z'],
    ['lit', 'M13 5l16 3q2 .4 1.6 2.4L27 32l-2 2-16-4-1.2-2.6 3.3-20Q11.5 5.1 13 5Z'],
    ['cutout', 'M13 8l15 3-3.2 19-14.7-3.5Z'],
    ['line', 'M14 12l10 2m-12 9 7-8m-.4 13 3 .6'],
  ],
  box: [
    ['face', 'M8 20l16 7v16L8 35Z'],
    ['shade', 'M24 27l16-7v15l-16 8Z'],
    ['face', 'M5 16v5l19 9 19-9v-5l-19 10Z'],
    ['lit', 'M5 16L24 7l19 9-19 9Z'],
    ['line', 'M11 16l13-6 13 6m-12 14v8m-12-6 6 3'],
  ],
  tray: [
    ['shade', 'M5 19v8l20 11 18-10v-8l-18 8Z'],
    ['lit', 'M5 19l18-10 20 11-18 10Z'],
    ['cutout', 'M9 19l5.8-3.2 7 3.6-6 3.3Zm8.4-4.5 5.8-3.2 7 3.6-5.8 3.4Zm1 9.8 6-3.4 7 3.7-6 3.4Zm8.6-4.8 5.8-3.3 6.2 3.5-5.8 3.3Z'],
    ['line', 'M9 28l15 8m4-.9 11-6.1'],
  ],
  cable: [
    ['shade', 'M5 31v5l20 8 18-9v-5l-18 8Z'],
    ['lit', 'M5 31l18-9 20 8-18 9Z'],
    ['cutout', 'M10 30l3-1.5 6 2.5-2.8 1.5Zm8.1-4 3-1.5 6.2 2.5-3 1.5Zm7.9 7.7 3.2-1.6 5.3 2.2-3.1 1.7Z'],
    ['cable', 'M12 30V17a5.5 5.5 0 0 1 11 0v8.3a4.4 4.4 0 0 0 8.8 0V15'],
    ['face', 'M28.5 9h6.5v7h-6.5Z'],
    ['line', 'M30 9V5m3.5 4V5'],
  ],
  pen: [
    ['cutout', 'M10 21c0-3 6-5 14-5s14 2 14 5-6 5-14 5-14-2-14-5Z'],
    ['face', 'M17 23l-5-14 2.5-4 3.8 2.5 4.8 14Zm9.2-1.8L30 6l4.2 1 1 3.5-3.4 13Z'],
    ['lit', 'M10 21c0 3 6 5 14 5s14-2 14-5l-3 16c-.6 4-5.7 5-11 5s-10.5-1-11.1-5Z'],
    ['shade', 'M31 25c4-.8 6.6-2.2 7-4l-3 16c-.3 2.5-2.7 4-5 4.7Z'],
    ['line', 'M17 28l1.5 9m4-8v9m4-9v7'],
  ],
  hook: [
    ['shade', 'M11 10l15-5 6 3v25l-15 7-6-4Z'],
    ['lit', 'M11 10l15-5v25l-15 6Z'],
    ['cutout', 'M16 13a2 2 0 1 0 3.7-1.4A2 2 0 0 0 16 13Zm.2 17a2 2 0 1 0 3.7-1.5 2 2 0 0 0-3.7 1.5Z'],
    ['face', 'M23 21l5.5-2 1 10c.2 2 3.3 2.6 4.5.8l.7-3.2 4-2 .5 4c0 5.5-4.3 10.3-9.5 9.4-3.7-.6-6.7-3.5-6.7-7.5Z'],
    ['line', 'M26.5 23v7.1c0 3.3 2.7 5.7 6 5.2'],
  ],
  pot: [
    ['cutout', 'M10 24c0-3 6-5 14-5s14 2 14 5-6 5-14 5-14-2-14-5Z'],
    ['face', 'M24.6 22C24 13 19 8 10 7c0 8 5 13 13 13Z'],
    ['lit', 'M23.6 22c.6-8.8 4.6-13.6 13.6-16 0 8-5.6 13.7-12.6 14.5Z'],
    ['line', 'M24 24c-.4-3.7 2.6-9 6.7-12.3m-7.4 6.1-7.6-5.3'],
    ['lit', 'M10 24c0 3.2 6 5 14 5s14-1.8 14-5l-4.3 13.5C33 40 28.6 42 24 42s-9-2-9.8-4.5Z'],
    ['shade', 'M31 28.3c3.8-.9 6.4-2.2 7-4.3l-4.3 13.5c-.4 1.5-2 2.8-4 3.6Z'],
    ['line', 'M16 33c3 1.5 8.5 2.5 13.3 1.5'],
  ],
  nameplate: [
    ['shade', 'M6 32v5l19 6 17-8v-4l-17 7Z'],
    ['face', 'M6 32l17-8 19 7-17 8Z'],
    ['shade', 'M35 13l4 2v19l-4 2Z'],
    ['lit', 'M9 11l26 2v22L9 29Z'],
    ['cutout', 'M12 15l20 1.8v13.7L12 26Z'],
    ['line', 'M15 24l3-6 3 7m-5-3 4 .8m3-2.7 6 1m-6 3.3 6 1.2'],
  ],
  coaster: [
    ['shade', 'M5 29v5c0 4.4 8.5 8 19 8s19-3.6 19-8v-5Z'],
    ['lit', 'M5 29c0-4.4 8.5-8 19-8s19 3.6 19 8-8.5 8-19 8-19-3.6-19-8Z'],
    ['face', 'M10 29c0-2.8 6.3-5 14-5s14 2.2 14 5-6.3 5-14 5-14-2.2-14-5Z'],
    ['cutout', 'M17 15h14v8c0 3-3 5-7 5s-7-2-7-5Z'],
    ['lit', 'M17 15c0-2 3-3.5 7-3.5s7 1.5 7 3.5-3 3.5-7 3.5-7-1.5-7-3.5Z'],
    ['line', 'M31 17h3a3 3 0 0 1 0 6h-3M9 36c3 2 8 3.4 13 3.5'],
  ],
  saucer: [
    ['shade', 'M5 21l4 13c1 4 7.4 7 15 7s14-3 15-7l4-13Z'],
    ['lit', 'M5 21c0-6 8.5-10 19-10s19 4 19 10-8.5 10-19 10S5 27 5 21Z'],
    ['cutout', 'M10 21c0-4 6.3-6.5 14-6.5S38 17 38 21s-6.3 6.5-14 6.5S10 25 10 21Z'],
    ['line', 'M13 22c2-2 6-3 11-3m-6 14c4 .8 8 .8 12 0'],
  ],
  keytag: [
    ['shade', 'M7 22v5l13 12 21-14v-5L21 33Z'],
    ['lit', 'M7 22c-2-2-2-5 1-7L27 5l14 12c2 2 2 4-.5 6L21 36Z'],
    ['cutout', 'M13 19c0-1.5 1.8-2.4 3.6-1.8 1.9.6 2.8 2.2 2 3.4-.8 1.3-3.1 1.4-4.5.3-.7-.5-1.1-1.2-1.1-1.9Z'],
    ['line', 'M21 18l5-4 4 4-4 3m1 2 5-4m-12 6 3-2'],
  ],
  ball: [
    ['shade', 'M12 35c0-2 5.4-3 12-3s12 1 12 3v4c0 2-5.4 4-12 4s-12-2-12-4Z'],
    ['lit', 'M24 5a16 16 0 0 1 9 29c-2.5 1.8-15.5 1.8-18 0A16 16 0 0 1 24 5Z'],
    ['face', 'M25 9c7 2 12 10 10 17-.8 3.2-2.4 5.2-5 7.4-4 1.2-11 1-14.8-.8 9-.8 15.4-13.2 9.8-23.6Z'],
    ['line', 'M12 20c.8-4.8 4-8.5 8-10m-4 28c4 1.4 10.5 1.7 15 .3'],
  ],
  house: [
    ['shade', 'M25 9l15 9v17l-14 7-10-7V19Z'],
    ['face', 'M8 21l9-11 10 11v21l-19-6Z'],
    ['lit', 'M5 22L17 7l14 4 12 12-14 5L17 15 9 25Z'],
    ['cutout', 'M15 26l6 2v12l-6-2Z M31 27l5-2v6l-5 2Z'],
    ['line', 'M8 19l9-11 12 13m2 16 7-3'],
  ],
  gift: [
    ['face', 'M7 20l17 8v15L7 35Z'],
    ['shade', 'M24 28l17-8v15l-17 8Z'],
    ['lit', 'M5 17l19-9 19 9v5L24 31 5 22Z'],
    ['cutout', 'M20.5 29l4 2 4.4-2v12l-4.9 2-3.5-1.7Z'],
    ['line', 'M6 17l18 9 18-9M24 26v5m-7-19 15 7M31 12l-15 7M24 13c-7 1-8-3-7-6 2-3.6 6 1 7 6Zm0 0c7 1 8-3 7-6-2-3.6-6 1-7 6Z'],
  ],
};

const svgNamespace = 'http://www.w3.org/2000/svg';

function designIcon(type, prefix = 'design-icon-light-') {
  const icon = document.createElement('span');
  icon.className = 'design-choice-icon';
  icon.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(svgNamespace, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.classList.add('design-art');
  const defs = document.createElementNS(svgNamespace, 'defs');
  const gradient = document.createElementNS(svgNamespace, 'linearGradient');
  const gradientId = prefix + type;
  gradient.setAttribute('id', gradientId);
  gradient.setAttribute('x2', '85%');
  gradient.setAttribute('y2', '100%');
  for (const [name, offset] of [['highlight', '0%'], ['midtone', '47%'], ['lowlight', '100%']]) {
    const stop = document.createElementNS(svgNamespace, 'stop');
    stop.setAttribute('offset', offset);
    stop.setAttribute('class', 'facet-' + name);
    gradient.append(stop);
  }
  defs.append(gradient);
  svg.append(defs);
  for (const [facet, d] of symbols[type]) {
    const path = document.createElementNS(svgNamespace, 'path');
    path.setAttribute('class', 'facet-' + facet);
    path.setAttribute('d', d);
    if (facet === 'lit') path.setAttribute('fill', `url(#${gradientId})`);
    svg.append(path);
  }
  icon.append(svg);
  return icon;
}

export function createDesignChoices({ categories, designs }, selectType) {
  const choices = new Map();
  const groupButtons = new Map();
  let activeGroup = designGroups[0];
  let currentType;
  let language = 0;

  for (const group of designGroups) {
    const button = document.createElement('button');
    const label = document.createElement('span');
    button.type = 'button';
    button.className = 'design-category';
    button.id = 'category-' + group.id;
    button.dataset.category = group.id;
    label.className = 'design-category-name';
    button.append(designIcon(group.icon, 'category-icon-light-'), label);
    button.setAttribute('aria-controls', 'catalog-options');
    button.addEventListener('click', () => {
      activeGroup = group;
      if (!group.types.includes(currentType)) selectType(group.types[0]);
      else render();
    });
    categories.append(button);
    groupButtons.set(group, { button, label });

  }
  for (const type of Object.keys(catalog).filter(key => !catalog[key].extra)) {
    const button = document.createElement('button');
    const label = document.createElement('span');
    button.type = 'button';
    button.className = 'design-choice';
    button.dataset.design = type;
    label.className = 'design-choice-name';
    button.append(designIcon(type), label);
    button.addEventListener('click', () => selectType(type));
    designs.append(button);
    choices.set(type, { button, label });
  }
  function render() {
    designs.hidden = activeGroup.id === 'devices';
    designs.setAttribute('aria-labelledby', groupButtons.get(activeGroup).button.id);
    for (const [group, { button, label }] of groupButtons) {
      label.textContent = group.names[language];
      button.setAttribute('aria-pressed', String(group === activeGroup));
    }
    for (const [type, { button, label }] of choices) {
      label.textContent = catalog[type].names[language];
      button.hidden = !activeGroup.types.includes(type);
      button.setAttribute('aria-pressed', String(type === currentType));
    }
  }

  return (selected, languageIndex) => {
    if (selected !== currentType) {
      currentType = selected;
      activeGroup = designGroups.find(group => group.types.includes(selected));
    }
    language = languageIndex;
    render();
  };
}

export function createFormChoices(container, chooseForm) {
  const buttons = new Map();
  let renderedType;

  return (type, selected, language) => {
    if (renderedType !== type) {
      buttons.clear();
      container.replaceChildren();
      renderedType = type;
      for (const id of Object.keys(designForms[type])) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'design-form';
        button.dataset.form = id;
        button.addEventListener('click', () => chooseForm(id));
        container.append(button);
        buttons.set(id, button);
      }
    }
    for (const [id, button] of buttons) {
      button.textContent = designForms[type][id].names[language];
      button.setAttribute('aria-pressed', String(id === (selected ?? 'standard')));
    }
  };
}
