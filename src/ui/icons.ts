/** Hand-drawn 24x24 icons. Filled with currentColor; class "s" paths are stroked instead. */
const P = {
  play: '<path d="M6 3l15 9-15 9z"/>',
  x: '<path d="M5 2l7 7 7-7 3 3-7 7 7 7-3 3-7-7-7 7-3-3 7-7-7-7z"/>',
  back: '<path d="M14 3v6h8v6h-8v6L2 12z"/>',
  gun: '<path d="M2 6h19l1 2v4h-9l-1 3H9l-2 6H2l2-9H2z"/>',
  wrench: '<path d="M21 6.5l-3.7 3.7-3.5-3.5L17.5 3A6 6 0 0 0 10 10.5L2.5 18 6 21.5 13.5 14A6 6 0 0 0 21 6.5z"/>',
  gear: '<path fill-rule="evenodd" d="M10 2h4l.6 2.8 1.9.8L19 4.2 21.8 7l-1.5 2.4.8 1.9L23 12l-2 2.7-.8 1.9L21.7 19 19 21.8l-2.4-1.5-1.9.8L14 23h-4l-.7-2-1.9-.8L5 21.7 2.2 19l1.5-2.4-.8-1.9L1 14v-4l2-.6.8-1.9L2.3 5 5 2.2l2.4 1.5L9.3 3zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/>',
  lock: '<path fill-rule="evenodd" d="M4 10h2V8a6 6 0 0 1 12 0v2h2v12H4zm5 0h6V8a3 3 0 0 0-6 0zm3 3a2 2 0 0 0-1 3.7V19h2v-2.3A2 2 0 0 0 12 13z"/>',
  star: '<path d="M12 1l3.2 7.2 7.8.8-5.9 5.2 1.7 7.7L12 17.9 5.2 21.9l1.7-7.7L1 9l7.8-.8z"/>',
  medal: '<path fill-rule="evenodd" d="M5 0h5l2 5 2-5h5l-3.6 8.2a7.8 7.8 0 1 1-6.8 0zM12 11l-1.4 2.9-3.1.4 2.3 2.2-.6 3.1L12 18.1l2.8 1.5-.6-3.1 2.3-2.2-3.1-.4z"/>',
  help: '<path d="M7 8a5 5 0 1 1 7.5 4.3c-1 .6-1.2 1-1.2 2.2h-3c0-2.5.6-3.5 2.2-4.5A2 2 0 1 0 10 8.3zM10.2 17h3.3v3.3h-3.3z"/>',
  full: '<path d="M3 3h7v3H6v4H3zM14 3h7v7h-3V6h-4zM3 14h3v4h4v3H3zM18 14h3v7h-7v-3h4z"/>',
  pause: '<path d="M5 3h5v18H5zM14 3h5v18h-5z"/>',
  reload: '<path d="M12 3a9 9 0 0 1 7.5 4L22 4.5V12h-7.5l2.7-2.7A6 6 0 1 0 17.7 14l2.9.9A9 9 0 1 1 12 3z"/>',
  aim: '<path fill-rule="evenodd" d="M10.7 1h2.6v3.1a8 8 0 0 1 6.6 6.6H23v2.6h-3.1a8 8 0 0 1-6.6 6.6V23h-2.6v-3.1a8 8 0 0 1-6.6-6.6H1v-2.6h3.1a8 8 0 0 1 6.6-6.6zM12 6.6a5.4 5.4 0 1 0 0 10.8 5.4 5.4 0 0 0 0-10.8zM12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/>',
  swap: '<path d="M15 2l7 5-7 5V9H3V5h12zM9 12v3h12v4H9v3l-7-5z"/>',
  hand: '<path d="M7 11V4.5a1.5 1.5 0 0 1 3 0V10h.7V2.5a1.5 1.5 0 0 1 3 0V10h.7V3.7a1.5 1.5 0 0 1 3 0V11h.6V6.5a1.5 1.5 0 0 1 3 0V15c0 4.5-2.5 7-6.5 7-3.5 0-5-1.5-6.5-4L3.2 13c-.8-1.5 1-2.8 2.2-1.6z"/>',
  spin: '<path d="M12 2a10 10 0 0 1 10 10h-3.5A6.5 6.5 0 0 0 12 5.5V9L6.5 4.5 12 0zM12 22A10 10 0 0 1 2 12h3.5a6.5 6.5 0 0 0 6.5 6.5V15l5.5 4.5L12 24z"/><circle cx="12" cy="12" r="2.5"/>',
  grenade: '<path fill-rule="evenodd" d="M9 1h8v3h-2v1.6A8 8 0 1 1 9 5.6V4H7l-3 4-2-1.5L6 1zM8 12v3h8v-3z"/>',
  group: '<path d="M2 3h14v3H9L8 9H5L4 6H2zM5 10.5h17v4H12l-1.5 5H6l1.5-5H5zM16 17h6v3h-6z"/>',
  fire: '<path d="M12 0l2 7 6-4-3 6 7 1-6 3.5 4 6.5-7-3-1 7-3-6-5 4 2-6.5L0 14l7-3-5-6 7.5 2.5z"/>',
  home: '<path d="M12 2l11 10h-3v10h-6v-6h-4v6H4V12H1z"/>',
  map: '<path d="M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3zM8.5 5v11.5l7 2.7V7.7z" fill-rule="evenodd"/>',
  part: '<path fill-rule="evenodd" d="M1 8h4l2-3h10l2 3h4v7h-4l-2 2h-3v4h-4v-4H7l-2-2H1zm8 0v5h6V8z"/>',
  perk: '<path fill-rule="evenodd" d="M2 4h20v16H2zm3 3v7h6V7zm8 0v2h6V7zm0 4v2h6v-2zM5 16v1.5h14V16z"/>',
  check: '<path d="M3 12l4-4 3.5 3.5L18 4l3.5 3.5L10.5 19z"/>',
  share: '<path d="M12 1l5 5-2 2-1.5-1.5V15h-3V6.5L9 8 7 6zM4 10h4v3H7v7h10v-7h-1v-3h4v13H4z"/>',
  restart: '<path d="M4 3h3.5v4A9 9 0 1 1 3 14h3.5A5.5 5.5 0 1 0 10 8.7V13L3.5 8z"/>',
  drop: '<path fill-rule="evenodd" d="M12 1c4 5.5 7 9 7 13.2A7 7 0 0 1 5 14.2C5 10 8 6.5 12 1zM8 14a4.2 4.2 0 0 0 4 4.6v-2.2a2.2 2.2 0 0 1-1.8-2.4z"/>',
  flag: '<path d="M4 1h3v2h14l-4 5 4 5H7v10H4z"/>',
  sound: '<path d="M2 8.5h4.5L13 3v18l-6.5-5.5H2z"/><path fill="none" stroke="currentColor" stroke-width="2.4" d="M16 8.5a5 5 0 0 1 0 7M19 5.5a9.2 9.2 0 0 1 0 13"/>',
  bin: '<path d="M8 1h8v3h6v3H2V4h6zM4 8.5h16L18.5 23h-13z"/>',
} as const;
export type IconName = keyof typeof P;
export const iconSvg = (n: IconName) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${P[n]}</svg>`;
const t = document.createElement('template');
export function icon(n: IconName): Node { t.innerHTML = iconSvg(n); return t.content.firstChild!.cloneNode(true); }
