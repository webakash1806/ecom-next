// Plain text, no React: also used by the page that is shown when the shop cannot be reached.

const AMBER = '#c2680a';
const RED = '#c8102e';

const PICTURES = {
  wifiOff:
    '<path d="M12 20h.01M8.5 16.429a5 5 0 0 1 7 0M5 12.859a10 10 0 0 1 5.17-2.69M19 12.859a10 10 0 0 0-2.007-1.523M2 8.82a15 15 0 0 1 4.177-2.643M22 8.82a15 15 0 0 0-11.288-3.764M2 2l20 20"/>',
  unplug:
    '<path d="m19 5 3-3M2 22l3-3M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4ZM7.5 13.5 10 11M10.5 16.5 13 14M12 6l6 6 2.3-2.3a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0Z"/>',
  server:
    '<path d="M6 10H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M6 14H4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2h-2M6 6h.01M6 18h.01M13 6l-4 6h6l-4 6"/>',
  file: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2zM14 2v5a1 1 0 0 0 1 1h5M14.5 12.5l-5 5M9.5 12.5l5 5"/>',
  warning:
    '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01"/>',
};

const sign = (paths: string, color: string) =>
  `<g transform="translate(150 218) scale(2.5)" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths}</g>`;

export const PROBLEMS = {
  offline: {
    sign: sign(PICTURES.wifiOff, AMBER),
    title: 'No internet connection',
    text: 'Check your Wi-Fi or mobile data. This page opens by itself when you are back online.',
  },
  silent: {
    sign: sign(PICTURES.unplug, AMBER),
    title: "We can't reach our server",
    text: 'If other websites open, the problem is on our side. Please try again in a minute.',
  },
  failing: {
    sign: sign(PICTURES.server, RED),
    title: 'Our website has a problem',
    text: 'Your internet is fine, the problem is on our side. Please try again in a minute.',
  },
  missing: {
    sign: sign(PICTURES.file, AMBER),
    title: "This page didn't load",
    text: 'We may have just updated the website. Please try again in a minute.',
  },
  fault: {
    sign: sign(PICTURES.warning, RED),
    title: 'Something went wrong on this page',
    text: 'Please try again. If it keeps happening, tell us and we will help you with your order.',
  },
};

export type Problem = keyof typeof PROBLEMS;

/** With no internet only a call works, so it comes first. */
export const HELP_TEXT = 'Need help now? Contact us';

const cube = (x: number, y: number, color: string) =>
  `<g transform="translate(${x} ${y})"><path fill="${color}" d="M0-10 17.3 0v20L0 30l-17.3-10V0z"/><path fill="#fff" opacity=".28" d="M0-10 17.3 0 0 10-17.3 0z"/><path opacity=".16" d="M17.3 0v20L0 30V10z"/></g>`;

/** The printer and cubes of the maintenance page's drawing, printing a page with this on it. */
export const printerPicture = (onPage: string) =>
  `<svg viewBox="36 104 348 236" aria-hidden="true" style="display:block;width:100%;height:auto">
<path d="M122 112h116v60H122z" fill="#fff" stroke="#c6ced8" stroke-width="3"/>
<rect x="80" y="166" width="200" height="102" rx="12" fill="#dde3ea"/>
<path d="M92 166h176a12 12 0 0 1 12 12v12H80v-12a12 12 0 0 1 12-12z" fill="#a9b4c1"/>
<circle cx="246" cy="178" r="4" fill="#12a5e0"/><circle cx="260" cy="178" r="4" fill="#f5c800"/>
<rect x="40" y="268" width="340" height="13" rx="6.5" fill="#8b97a5"/>
<rect x="108" y="204" width="144" height="11" rx="5.5" fill="#566373"/>
<path d="M120 210h120v126H120z" fill="#fff" stroke="#c6ced8" stroke-width="3"/>
${onPage}
<rect x="136" y="292" width="26" height="12" rx="2" fill="#12a5e0"/><rect x="167" y="292" width="26" height="12" rx="2" fill="#e5127d"/><rect x="198" y="292" width="26" height="12" rx="2" fill="#f5c800"/>
<path d="M136 316h88" stroke="#d5dbe2" stroke-width="3.5"/>
<g transform="translate(330 224) scale(.88)">${cube(0, 0, '#30353d')}${cube(-17.3, 10, '#f5c800')}${cube(17.3, 10, '#12a5e0')}${cube(0, 20, '#e5127d')}</g>
</svg>`;
