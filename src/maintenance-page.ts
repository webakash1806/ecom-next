import { buildTrackingScript } from '@/app/_seo/trackingScript';
import type { ShopContact } from '@/components/shop-contact';
import type { SiteStatus } from '@/lib/site-status';

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'Printer Point';

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const icon = (paths: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const PHONE = 'M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.5 2.8.7a2 2 0 0 1 1.7 2z';
const ICONS = {
  whatsapp: icon(`<path d="M3 21l1.7-4.7A9 9 0 1 1 8 19.6z"/><path transform="translate(7 6.5) scale(.42)" stroke-width="4" d="${PHONE}"/>`),
  phone: icon(`<path d="${PHONE}"/>`),
  email: icon('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 6.5L22 7"/>'),
};

/** Our own drawing: a crane finishing a printer with the cubes of the logo. */
const cube = (x: number, y: number, color: string) =>
  `<g transform="translate(${x} ${y})"><path fill="${color}" d="M0-10 17.3 0v20L0 30l-17.3-10V0z"/><path fill="#fff" opacity=".28" d="M0-10 17.3 0 0 10-17.3 0z"/><path opacity=".16" d="M17.3 0v20L0 30V10z"/></g>`;

const PICTURE = `<svg class="picture" viewBox="28 8 584 410" aria-hidden="true">
<g stroke="#d5dbe2" stroke-width="5" fill="none"><path d="M84 282v124M180 282v124M276 282v124"/><path stroke-width="4" d="M84 284l96 60-96 60M180 284l-96 60 96 60M180 284l96 60-96 60M276 284l-96 60 96 60"/></g>
<rect x="56" y="268" width="248" height="13" rx="6.5" fill="#8b97a5"/>
<path d="M122 128h116v44H122z" fill="#fff" stroke="#c6ced8" stroke-width="3"/>
<rect x="80" y="166" width="200" height="102" rx="12" fill="#dde3ea"/>
<path d="M92 166h176a12 12 0 0 1 12 12v12H80v-12a12 12 0 0 1 12-12z" fill="#a9b4c1"/>
<circle cx="246" cy="178" r="4" fill="#12a5e0"/><circle cx="260" cy="178" r="4" fill="#f5c800"/>
<rect x="108" y="204" width="144" height="11" rx="5.5" fill="#566373"/>
<path d="M120 210h120v50H120z" fill="#fff"/>
<rect x="130" y="219" width="44" height="26" rx="2" fill="#12a5e0"/><rect x="182" y="219" width="20" height="11" rx="2" fill="#e5127d"/><rect x="208" y="219" width="20" height="11" rx="2" fill="#f5c800"/>
<path d="M182 237h46M182 244h32M130 252h98" stroke="#d5dbe2" stroke-width="3.5"/>
<g fill="none"><path d="M508 268 404 190" stroke="#d3dae2" stroke-width="24"/><path d="M412 196 292 106" stroke="#bcc6d1" stroke-width="17"/><path d="M298 110.5 182 23.5" stroke="#98a4b2" stroke-width="10" stroke-linecap="round"/><path d="M404 178l-12 16M292 94l-10 13" stroke="#6f7c8b" stroke-width="7" stroke-linecap="round"/></g>
<g class="load"><path d="M181 24v24" stroke="#6f7c8b" stroke-width="3"/><circle cx="181" cy="50" r="5.5" fill="#6f7c8b"/><path d="M181 52l-30 26M181 52l30 26" stroke="#6f7c8b" stroke-width="2.5"/><g transform="translate(181 68) scale(.88)">${cube(0, 0, '#30353d')}${cube(-17.3, 10, '#f5c800')}${cube(17.3, 10, '#12a5e0')}${cube(0, 20, '#e5127d')}</g></g>
<rect x="396" y="340" width="196" height="28" rx="4" fill="#6f7c8b"/><rect x="484" y="326" width="58" height="18" fill="#566373"/>
<path d="M452 330v-34a32 32 0 0 1 32-32h76a14 14 0 0 1 14 14v52z" fill="#e4e9ef"/><path d="M462 314v-16a24 24 0 0 1 24-24h12v40z" fill="#fff" stroke="#98a4b2" stroke-width="4"/><path d="M476 314v-16h14v16z" fill="#f5c800"/>
<path d="M516 288h44M516 300h44M516 312h44" stroke="#c0cad5" stroke-width="4"/>
<path d="M322 374v-24a18 18 0 0 1 14-17.5l24-6 14-34a16 16 0 0 1 15-10h29a10 10 0 0 1 10 10v82z" fill="#e4e9ef"/><path d="M372 326l12-28a8 8 0 0 1 7-5h21v33z" fill="#fff" stroke="#98a4b2" stroke-width="4"/><path d="M396 326v-15h12v15z" fill="#12a5e0"/>
<path d="M404 340h14" stroke="#98a4b2" stroke-width="4" stroke-linecap="round"/><rect x="314" y="366" width="30" height="13" rx="4" fill="#6f7c8b"/><rect x="323" y="345" width="13" height="10" rx="3" fill="#f5c800"/>
<g fill="#4a5564"><circle cx="374" cy="384" r="25"/><circle cx="548" cy="384" r="25"/></g><g fill="#a9b4c1"><circle cx="374" cy="384" r="12"/><circle cx="548" cy="384" r="12"/></g>
<rect x="36" y="406" width="568" height="7" rx="3.5" fill="#8b97a5"/>
</svg>`;

const STYLES = `*{box-sizing:border-box;margin:0}
html{color-scheme:light;-webkit-text-size-adjust:100%}
body{min-height:100vh;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 24px 40px;background:#fff;color:#23272e;font:400 18px/1.55 Inter,system-ui,sans-serif;text-align:center}
.logo{width:auto;height:56px;max-width:200px;object-fit:contain}
.picture{display:block;width:min(100%,460px,62svh);height:auto;margin-top:28px}
h1{margin-top:32px;font-size:clamp(26px,3vw,34px);line-height:1.2;font-weight:600;letter-spacing:-.02em;text-wrap:balance}
p{max-width:35em;margin-top:14px;color:#46515f;text-wrap:balance}
.note{font-size:16px}
.contacts{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px;margin-top:28px}
a{color:inherit}
button{font:inherit;cursor:pointer}
[hidden]{display:none!important}
.btn svg{width:20px;height:20px;flex:none}
.btn{display:inline-flex;gap:10px;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border:1px solid #b9c5d3;border-radius:8px;background:#fff;font-size:16px;font-weight:500;text-decoration:none;white-space:nowrap;transition:background-color .15s,border-color .15s,transform .09s}
.btn:hover{border-color:#0f1a2a;background:#f4f7fa}
.btn-main{border-color:#1e78be;background:#1e78be;color:#fff}
.btn-main:hover{border-color:#165f98;background:#165f98}
.btn:active{transform:scale(.98)}
a:focus-visible{outline:3px solid #1e78be;outline-offset:3px;border-radius:8px}
@media (max-width:479px){
body{font-size:17px}
.contacts{flex-direction:column;align-items:stretch;width:100%}
}
`;

type StandalonePage = {
  title: string;
  logo: string;
  /** Shown when the logo does not load. */
  spareLogo?: string;
  /** Extra tags for <head>. */
  head?: string;
  body: string;
  contacts: string[];
  script: string;
};

/** A whole page as text: it loads nothing from the shop's code, so it works whatever state the shop is in. */
export const standalonePage = ({
  title,
  logo,
  spareLogo = '/assets/logo.png',
  head = '',
  body,
  contacts,
  script,
}: StandalonePage): string => {
  const name = escapeHtml(SITE_NAME);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | ${name}</title>
<meta name="theme-color" content="#ffffff">
${head}
<link rel="icon" type="image/png" href="/assets/favicon.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..600&display=swap">
<style>
${STYLES}</style>
</head>
<body>
<img class="logo" src="${escapeHtml(logo || spareLogo)}" alt="${name}" onerror="this.onerror=null;this.src='${spareLogo}'">
${body}
${contacts.length ? `<div class="contacts">${contacts.join('')}</div>` : ''}
<script>
${script}</script>
</body>
</html>`;
};

/** With `written`, the number and address are shown in full, for when the links themselves cannot work. */
export const contactLinks = ({ whatsapp, phone, email }: ShopContact, written = false): string[] => {
  const show = (number: string) => escapeHtml(number.replace(/^\+91(?=\d{10}$)/, '+91 '));
  const look = written ? 'btn' : 'btn btn-main';
  const links = [
    whatsapp &&
      `<a class="${look}" href="https://wa.me/${whatsapp.replace(/\D/g, '')}">${ICONS.whatsapp}WhatsApp ${written ? show(whatsapp) : 'us'}</a>`,
    phone && `<a class="btn" href="tel:${escapeHtml(phone)}">${ICONS.phone}Call ${show(phone)}</a>`,
    email &&
      `<a class="btn" href="mailto:${escapeHtml(email)}">${ICONS.email}${written ? escapeHtml(email) : 'Email us'}</a>`,
  ].filter((link) => link !== '');
  // With no internet only a call works, so there it comes first.
  return written ? links.sort((a, b) => Number(b.includes('tel:')) - Number(a.includes('tel:'))) : links;
};

const SWAY = `<style>
@media (prefers-reduced-motion:no-preference){
.load{transform-origin:181px 24px;animation:sway 5s ease-in-out infinite alternate}
@keyframes sway{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
}
</style>`;

/**
 * Sent by the middleware. Tag Manager counts its visits, under this page's title. No timer: it asks
 * again only when the visitor comes back to it.
 */
export const maintenancePage = ({ logo, contact, tracking }: SiteStatus): string =>
  standalonePage({
    title: 'Website under maintenance',
    logo,
    head: `${tracking?.gtmId ? `<script>${buildTrackingScript(tracking)}</script>` : ''}${SWAY}`,
    body: `${PICTURE}
<main>
<h1>Website under maintenance</h1>
<p>We are working on our website right now. We should be back shortly.</p>
<p class="note">Already ordered or paid? Your order is safe.</p>
</main>`,
    contacts: contactLinks(contact),
    script: `(function () {
  function check() {
    if (document.hidden) return;
    fetch('/site-status/', { cache: 'no-store' })
      .then(function (res) { return res.json(); })
      .then(function (status) { if (status.maintenance === false) location.reload(); })
      .catch(function () {});
  }
  document.addEventListener('visibilitychange', check);
  window.addEventListener('pageshow', function (event) { if (event.persisted) check(); });
})();
`,
  });
