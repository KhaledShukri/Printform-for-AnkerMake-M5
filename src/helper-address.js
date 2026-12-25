// Where the print helper (print-local.py) is reached from this page.
// '' = this page was served by the helper itself; HELPER = our public website, talking to the helper on the same computer;
// null = any other address (no printing). The helper accepts only these two pages.
export const SITE = 'https://khaledshukri.github.io';
export const HELPER = 'http://127.0.0.1:8765';
export function helperBase(page = globalThis.location) {
  if (page?.protocol === 'http:' && page.hostname === '127.0.0.1') return '';
  return page?.origin === SITE ? HELPER : null;
}
