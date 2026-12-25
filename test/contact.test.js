import test from 'node:test';
import assert from 'node:assert/strict';
import { contactMail } from '../src/contact.js';

test('the contact form builds an email with the name, address and suggestion', () => {
  const mail = contactMail({ name: ' Ali ', email: 'ali@example.com', text: 'فكرة & more?' });
  assert.match(mail.href, /^mailto:[^?]+\?subject=Printform%20suggestion&body=/);
  assert.equal(decodeURIComponent(mail.href.split('&body=')[1]), 'Name: Ali\nEmail: ali@example.com\n\nفكرة & more?');
});
