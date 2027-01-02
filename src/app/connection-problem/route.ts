import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { getShopSettings } from '@/app/_seo/site';
import { HELP_TEXT, PROBLEMS, printerPicture } from '@/lib/problems';
import { contactLinks, standalonePage } from '@/maintenance-page';

export const dynamic = 'force-dynamic';

const view = (name: 'offline' | 'silent', hidden = false) => {
  const { sign, title, text } = PROBLEMS[name];
  return `<section id="${name}"${hidden ? ' hidden' : ''}>
<div class="picture">${printerPicture(sign)}</div>
<h1>${title}</h1>
<p>${text}</p>
</section>`;
};

const SCRIPT = `(function () {
  var button = document.getElementById('again');
  function show() {
    document.getElementById('offline').hidden = navigator.onLine;
    document.getElementById('silent').hidden = !navigator.onLine;
  }
  function tryAgain() {
    button.disabled = true;
    button.textContent = 'Checking...';
    show();
    Promise.all([
      fetch('/site-status/', { cache: 'no-store' }).then(function (res) { return res.ok; }, function () { return false; }),
      new Promise(function (resolve) { setTimeout(resolve, 600); })
    ]).then(function (answers) {
      if (answers[0]) return location.reload();
      button.disabled = false;
      button.textContent = 'Try again';
    });
  }
  button.addEventListener('click', tryAgain);
  window.addEventListener('online', tryAgain);
  window.addEventListener('offline', show);
  show();
})();
`;

/** Kept by the visitor's browser (public/sw.js) and shown there when the shop cannot be reached. */
export const GET = async () => {
  const [{ logo, contact }, spare] = await Promise.all([
    getShopSettings(),
    // Inside the page, because a picture cannot be loaded when it is shown.
    readFile(path.join(process.cwd(), 'public/assets/logo.png'), 'base64').catch(() => ''),
  ]);
  const page = standalonePage({
    title: 'No connection',
    logo: logo ?? '',
    spareLogo: spare ? `data:image/png;base64,${spare}` : undefined,
    head: '<meta name="robots" content="noindex">',
    body: `<main>
${view('offline', true)}
${view('silent')}
<div class="contacts"><button id="again" type="button" class="btn btn-main">Try again</button></div>
<p class="note">${HELP_TEXT}</p>
</main>`,
    contacts: contactLinks(contact, true),
    script: SCRIPT,
  });
  return new Response(page, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
