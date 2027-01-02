// Run: node src/lib/lazy.check.mjs
import assert from 'node:assert';
import { registerHooks } from 'node:module';

// Node needs the ending that Next adds by itself.
registerHooks({
  resolve: (name, context, next) => next(name === './connection' ? './connection.ts' : name, context),
});

const saved = new Map();
let reloads = 0;
let shopAnswers = false;
globalThis.sessionStorage = {
  getItem: (key) => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, value),
};
globalThis.window = { location: { reload: () => (reloads += 1) } };
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
globalThis.fetch = async () => {
  if (!shopAnswers) throw new TypeError('no answer');
  return { ok: true };
};
globalThis.setTimeout = (run) => queueMicrotask(run); // no waiting

const { loadPage, isLoadFailure } = await import('./lazy.ts');
const { noAnswerMessage, serverErrorMessage } = await import('./connection.ts');
const gone = Object.assign(new Error('Loading chunk 12 failed.'), { name: 'ChunkLoadError' });
const failing = async () => {
  throw gone;
};

// A short break: the page opens after all.
let tries = 0;
assert.equal(await loadPage(async () => (++tries < 3 ? failing() : 'page')), 'page');
assert.equal(tries, 3);

// No answer at all, and no network.
await assert.rejects(loadPage(failing), { problem: 'silent' });
navigator.onLine = false;
await assert.rejects(loadPage(failing), { problem: 'offline' });
assert.match(noAnswerMessage('post'), /No internet/);
navigator.onLine = true;
assert.equal(reloads, 0);

// The shop answers but the file is gone: one reload, and not a second one within the minute.
shopAnswers = true;
void loadPage(failing);
await new Promise((resolve) => setImmediate(resolve));
assert.equal(reloads, 1);
await assert.rejects(loadPage(failing), { problem: 'missing' });
assert.equal(reloads, 1);

// A fault in the page's own code is not retried.
tries = 0;
const broken = new TypeError('x is undefined');
await assert.rejects(
  loadPage(async () => {
    tries += 1;
    throw broken;
  }),
  broken
);
assert.equal(tries, 1);
assert.ok(!isLoadFailure(broken));

// An order may have been saved although its answer got lost.
assert.match(noAnswerMessage('get'), /try again in a minute/);
assert.match(noAnswerMessage('post'), /check before you try again/);
assert.match(serverErrorMessage(502, 'post'), /check before you try again/);
console.log('lazy: ok');
