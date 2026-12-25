// "Contact us": a small form that opens the visitor's own email program with the message ready.
// Nothing is sent by the website itself and nothing is stored.
const TO = 'khaledsiam19799@gmail.com';
const copy = {
  en: { title: 'Contact us', name: 'Name', email: 'Email', text: 'Suggestion', send: 'Send', close: 'Close', copy: 'Copy message',
    opened: 'Your email program should open with the message ready. Press Send there. If nothing opens, press Copy message and paste it into your email.',
    copied: 'Copied. Paste it into a new email and send it.', failed: 'Could not copy on this device.' },
  ar: { title: 'تواصل معنا', name: 'الاسم', email: 'الإيميل', text: 'الاقتراح', send: 'إرسال', close: 'إغلاق', copy: 'انسخ الرسالة',
    opened: 'المفروض برنامج الإيميل عندك يفتح والرسالة جاهزة. دوس Send من هناك. لو مفيش حاجة فتحت، دوس «انسخ الرسالة» والصقها في إيميلك.',
    copied: 'اتنسخت. الصقها في إيميل جديد وابعتها.', failed: 'النسخ ما نفعش على الجهاز ده.' },
};

export function contactMail({ name, email, text }) {
  const subject = 'Printform suggestion';
  const body = `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${text.trim()}`;
  return { to: TO, subject, body, href: `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
}

export function initContact({ getLanguage }) {
  const link = document.getElementById('contact-us');
  const dialog = document.getElementById('contact-dialog');
  const form = document.getElementById('contact-form');
  const status = document.getElementById('contact-status');
  const copyButton = document.getElementById('contact-copy');
  const words = () => copy[getLanguage()] || copy.en;
  const values = () => ({ name: form.elements.name.value, email: form.elements.email.value, text: form.elements.text.value });
  link.addEventListener('click', event => {
    event.preventDefault();
    const t = words();
    for (const node of dialog.querySelectorAll('[data-contact]')) node.textContent = t[node.dataset.contact];
    dialog.dir = getLanguage() === 'ar' ? 'rtl' : 'ltr';
    status.textContent = '';
    copyButton.hidden = true;
    dialog.showModal();
  });
  document.getElementById('contact-close').addEventListener('click', () => dialog.close());
  form.addEventListener('submit', event => {
    event.preventDefault();
    status.textContent = words().opened;
    copyButton.hidden = false;
    window.location.href = contactMail(values()).href;
  });
  copyButton.addEventListener('click', async () => {
    const mail = contactMail(values());
    try {
      await navigator.clipboard.writeText(`To: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.body}`);
      status.textContent = words().copied;
    } catch { status.textContent = words().failed; }
  });
}
