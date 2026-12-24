import type { SiteStatus } from '@/lib/site-status';

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'Printer Point';

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * The whole page as text, sent by the middleware. It loads nothing from the shop's code, so it
 * works whatever state the shop is in, and it opens the shop by itself when it is live again.
 */
export const maintenancePage = ({ logo, contact }: SiteStatus): string => {
  const name = escapeHtml(SITE_NAME);
  const contacts = [
    contact.whatsapp &&
      `<a class="btn btn-main" href="https://wa.me/${contact.whatsapp.replace(/\D/g, '')}">Message us on WhatsApp</a>`,
    contact.phone &&
      `<a class="btn" href="tel:${escapeHtml(contact.phone)}">Call ${escapeHtml(contact.phone.replace(/^\+91(?=\d{10}$)/, "+91 "))}</a>`,
    contact.email &&
      `<a class="mail" href="mailto:${escapeHtml(contact.email)}">${escapeHtml(contact.email)}</a>`,
  ].filter(Boolean);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name} is closed for maintenance</title>
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/assets/logo.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..600&display=swap">
<style>
*{box-sizing:border-box;margin:0}
html{color-scheme:light;-webkit-text-size-adjust:100%}
body{--side:clamp(24px,6.67vw,96px);position:relative;overflow-x:clip;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;padding:40px var(--side) 64px;background:#fff;color:#0f1a2a;font:400 18px/1.55 Inter,system-ui,sans-serif}
.logo{position:relative;z-index:1;align-self:flex-start;width:auto;height:72px;max-width:220px;object-fit:contain}
/* The built-in logo has empty space on its left. */
.logo-own{margin-left:-12px}
.part{position:absolute;top:0;right:0;width:min(64vw,1180px,130svh);height:auto;aspect-ratio:1500/960}
main{position:relative;z-index:1;margin-top:auto;padding-top:48px;max-width:min(620px,44vw)}
h1{font-size:clamp(36px,4.3vw,64px);line-height:1.05;font-weight:600;letter-spacing:-.035em;text-wrap:balance}
p{margin-top:24px;color:#46566b;text-wrap:pretty}
p strong{color:#0f1a2a;font-weight:600}
.contacts{display:flex;flex-wrap:wrap;align-items:center;gap:12px;width:max-content;max-width:calc(100vw - 2*var(--side));margin-top:36px}
a{color:inherit}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border:1px solid #b9c5d3;border-radius:8px;background:#fff;font-size:16px;font-weight:500;text-decoration:none;white-space:nowrap;transition:background-color .15s,border-color .15s,transform .09s}
.btn:hover{border-color:#0f1a2a;background:#f4f7fa}
.btn-main{border-color:#1e78be;background:#1e78be;color:#fff}
.btn-main:hover{border-color:#165f98;background:#165f98}
.btn:active{transform:scale(.98)}
.mail{display:inline-flex;align-items:center;min-height:48px;padding:0 10px;font-size:16px;font-weight:500;text-underline-offset:4px;text-decoration-color:#b9c5d3;overflow-wrap:anywhere;transition:text-decoration-color .15s}
.mail:hover{text-decoration-color:currentColor}
a:focus-visible{outline:3px solid #1e78be;outline-offset:3px;border-radius:8px}
@media (max-width:899px){
body{padding-top:24px;padding-bottom:40px;font-size:17px}
.logo{height:56px}
.part{width:max(100vw,360px);max-width:none}
main{max-width:620px;padding-top:calc(max(100vw,360px)*.64 - 72px)}
}
@media (max-width:479px){
p{margin-top:18px}
.contacts{flex-direction:column;align-items:stretch;width:auto;margin-top:28px}
.mail{justify-content:center}
}
@media (prefers-reduced-motion:no-preference){
.part{animation:arrive 1s cubic-bezier(.22,1,.36,1) backwards}
h1,p,.contacts{animation:rise .7s cubic-bezier(.22,1,.36,1) backwards}
p{animation-delay:.12s}.contacts{animation-delay:.2s}
@keyframes arrive{from{opacity:0;transform:translate(6%,-4%)}}
@keyframes rise{from{opacity:0;transform:translateY(14px)}}
}
</style>
</head>
<body>
<img class="logo${logo ? '' : ' logo-own'}" src="${escapeHtml(logo || '/assets/logo.png')}" alt="${name}" onerror="this.onerror=null;this.src='/assets/logo.png'">
<img class="part" src="/assets/maintenance.webp" width="1500" height="960" alt="">
<main>
<h1>${name} is closed for maintenance</h1>
<p>We are working on the website, so you cannot browse or order right now. Leave this page open and the shop comes back here by itself.</p>
<p><strong>Already ordered or paid?</strong> Your order is safe. We still confirm payments, and your order emails arrive as usual.</p>
${contacts.length ? `<div class="contacts">${contacts.join('')}</div>` : ''}
</main>
<script>
(function () {
  function check() {
    if (document.hidden) return;
    fetch('/site-status/', { cache: 'no-store' })
      .then(function (res) { return res.json(); })
      .then(function (status) { if (status.maintenance === false) location.reload(); })
      .catch(function () {});
  }
  setInterval(check, 15000);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('pageshow', function (event) { if (event.persisted) check(); });
})();
</script>
</body>
</html>`;
};
