import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../docs/assets/js/einwilligung.js', import.meta.url), 'utf8');
function fixture(ready) {
  let click;
  const hint = { hidden: true, textContent: '' };
  const window = { googlefc: { callbackQueue: { push: entry => ready(entry, window) } } };
  const document = {
    readyState: 'complete',
    querySelectorAll: selector => selector === '[data-privacy-settings]' ? [{ addEventListener: (_, fn) => { click = fn; } }] : [],
    querySelector: () => ({}),
    getElementById: () => hint,
  };
  vm.runInNewContext(source, { window, document, setTimeout() {} });
  return { window, hint, click: () => click({ preventDefault() {} }) };
}
test('synchronous ready callback without revocation API stays safe and displays final message', () => {
  const f = fixture(entry => entry.CONSENT_API_READY?.());
  assert.doesNotThrow(f.click);
  assert.equal(f.hint.hidden, false);
  assert.match(f.hint.textContent, /derzeit nicht verfügbar/);
  assert.equal(f.window['ga-disable-G-T00HRG2YVF'], true);
});
test('deferred ready callback opens the API when it becomes available', () => {
  let callback;
  let opened = 0;
  const f = fixture(entry => { if (entry.CONSENT_API_READY) callback = entry.CONSENT_API_READY; });
  f.click();
  f.window.googlefc.showRevocationMessage = () => opened++;
  callback();
  assert.equal(opened, 1);
});
