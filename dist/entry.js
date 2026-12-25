import { initUserGuide } from './user-guide.js';

const entryForm = document.getElementById('entry-form');
const entry = document.getElementById('entry');
const loginTransition = document.getElementById('login-transition');
const loginTitle = document.getElementById('login-title');
const brandSlot = loginTransition.querySelector('.login-brand-slot');
const workspace = document.getElementById('studio-workspace');
const welcome = document.getElementById('studio-welcome');
const loginDuration = 10000;
initUserGuide(workspace);

function positionWelcomeBadge() {
  const bounds = loginTransition.getBoundingClientRect();
  const slot = brandSlot.getBoundingClientRect();
  const left = 18 - (slot.left - bounds.left);
  brandSlot.style.setProperty('--brand-left', left + 'px');
  brandSlot.style.setProperty('--brand-right', (bounds.width - slot.width - 36 + left) + 'px');
  brandSlot.style.setProperty('--brand-top', (68 - (slot.top - bounds.top)) + 'px');
}

// Spoken welcome (voice only, nothing is shown). Runs from the Sign In click, which browsers accept as permission to play sound.
export const welcomeSpeech = 'Welcome to 3D printing world';
function speakWelcome() {
  try {
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(welcomeSpeech);
    utterance.lang = 'en-US';
    utterance.rate = 0.65;
    utterance.pitch = 1;
    const english = synth.getVoices().filter(voice => /^en/i.test(voice.lang));
    utterance.voice = english.find(voice => /natural|online/i.test(voice.name))
      || english.find(voice => /google|aria|zira|samantha/i.test(voice.name))
      || english[0] || null;
    synth.speak(utterance);
  } catch { /* silence is acceptable; the welcome screen still works */ }
}

entryForm.addEventListener('submit', event => {
  event.preventDefault();
  if (entry.hidden) return;

  const greeting = 'Welcome';
  loginTransition.style.setProperty('--login-duration', loginDuration + 'ms');
  entry.hidden = true;
  loginTransition.hidden = false;
  window.scrollTo(0, 0);
  positionWelcomeBadge();
  window.addEventListener('resize', positionWelcomeBadge);
  loginTitle.focus({ preventScroll: true });
  speakWelcome();

  window.setTimeout(() => {
    window.removeEventListener('resize', positionWelcomeBadge);
    welcome.textContent = greeting;
    loginTransition.hidden = true;
    workspace.classList.add('studio-arrival');
    workspace.hidden = false;
    window.scrollTo(0, 0);
    welcome.focus({ preventScroll: true });
  }, loginDuration);
});
