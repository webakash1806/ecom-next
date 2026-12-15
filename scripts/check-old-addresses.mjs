// Opens every address of the old WordPress site on this site and lists the ones that
// don't work. Run against a test copy before switching the domain:
//
//   node scripts/check-old-addresses.mjs https://test.example.com            (all)
//   node scripts/check-old-addresses.mjs http://localhost:5174 --every 100   (a sample)
//
// The list came from the old site's sitemaps (15 December 2026).
import { readFileSync } from 'node:fs';

const [base, flag, step] = process.argv.slice(2);
if (!base) throw new Error('Usage: node scripts/check-old-addresses.mjs <site address> [--every N]');

const every = flag === '--every' ? Number(step) : 1;
const paths = readFileSync(new URL('./old-site-paths.txt', import.meta.url), 'utf8')
  .split('\n')
  .filter((path, index) => path && index % every === 0);

const problems = { redirected: [], 'not found': [], 'wrong official address': [], failed: [] };
const same = (a, b) => decodeURIComponent(a).toLowerCase() === decodeURIComponent(b).toLowerCase();

const check = async (path) => {
  const res = await fetch(new URL(path, base), { redirect: 'manual', signal: AbortSignal.timeout(60_000) });
  if (res.status >= 300 && res.status < 400) {
    problems.redirected.push(`${path} -> ${res.headers.get('location')}`);
  } else if (res.status === 404) {
    problems['not found'].push(path);
  } else if (!res.ok) {
    problems.failed.push(`${path} (${res.status})`);
  } else {
    const canonical = (await res.text()).match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if (canonical && !same(new URL(canonical).pathname, path)) {
      problems['wrong official address'].push(`${path} -> ${canonical}`);
    } else if (!canonical && path !== '/') {
      problems['wrong official address'].push(`${path} -> none`);
    }
  }
};

let next = 0;
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (next < paths.length) {
      const path = paths[next++];
      await check(path).catch((error) => problems.failed.push(`${path} (${error.message})`));
      if (next % 1000 === 0) console.log(`${next} of ${paths.length}`);
    }
  })
);

for (const [name, list] of Object.entries(problems)) {
  console.log(`\n${name}: ${list.length}`);
  list.forEach((line) => console.log(`  ${line}`));
}
console.log(`\nChecked ${paths.length} addresses.`);
