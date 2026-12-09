import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../docs/assets/js/einwilligung.js', import.meta.url), 'utf8');
for (const mobile of [false, true]) {
  for (const deferred of [false, true]) {
    test(`only visible slots initialized: mobile=${mobile}, deferred loader=${deferred}`, () => {
      const slots = ['desktop', 'mobile', 'content'].map(name => {
        const box = { display: (name === 'desktop' && mobile) || (name === 'mobile' && !mobile) ? 'none' : 'block', remove() { slot.removed = true; } };
        const slot = { name, dataset: {}, closest: () => box };
        return slot;
      });
      const processed = [];
      const fill = () => {
        const next = slots.find(s => !s.removed && !s.done);
        assert.ok(next, 'push must have a matching visible slot');
        next.done = true; processed.push(next.name);
      };
      const queue = [];
      const window = { adsbygoogle: deferred ? queue : { push: fill } };
      const document = { readyState: 'complete', querySelectorAll: selector => selector.startsWith('ins.') ? slots.filter(s => !s.removed) : [] };
      vm.runInNewContext(source, { window, document, getComputedStyle: box => box, setTimeout() {} });
      queue.forEach(fill);
      assert.deepEqual(processed, [mobile ? 'mobile' : 'desktop', 'content']);
      assert.equal(window['ga-disable-G-T00HRG2YVF'], true);
    });
  }
}
