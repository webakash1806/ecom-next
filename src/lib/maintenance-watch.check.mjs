// Run: node src/lib/maintenance-watch.check.mjs
import assert from 'node:assert';

import { checkSiteStatus, whilePaying } from './maintenance-watch.ts';

let reloads = 0;
let answer = { maintenance: true };
globalThis.window = { location: { reload: () => (reloads += 1) } };
globalThis.fetch = async () => ({ json: async () => answer });

// A tab waits while a payment window is open, also when the payment fails.
let finish;
const paying = whilePaying(() => new Promise((_, reject) => (finish = reject)))();
await checkSiteStatus();
assert.equal(reloads, 0, 'must not reload during a payment');
finish(new Error('cancelled'));
await assert.rejects(paying);
await checkSiteStatus();
assert.equal(reloads, 1, 'reloads once the payment window is closed');

// Live, or not readable: the tab stays.
for (const maintenance of [false, null]) {
  answer = { maintenance };
  await checkSiteStatus();
}
assert.equal(reloads, 1);
console.log('maintenance-watch: ok');
