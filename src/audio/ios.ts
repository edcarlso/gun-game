/**
 * iPhone and iPad play Web Audio on the "ambient" channel, which the ringer switch mutes. Ask for the media channel
 * instead, so the game behaves like a video: silent switch or not, the volume buttons are in charge.
 */
const isIos = () => typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

/** Half a second of 8-bit silence as a WAV data URI. */
function silence(): string {
  const n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
  let s = ''; for (const x of b) s += String.fromCharCode(x); return 'data:audio/wav;base64,' + btoa(s);
}
let el: HTMLAudioElement | null = null;
/** Call inside a user gesture. Safe to call repeatedly. */
export function claimMediaChannel() {
  if (!isIos()) return;
  // Safari 16.4+ has a direct switch.
  try { const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s && s.type !== 'playback') s.type = 'playback'; } catch { /* not allowed in this frame */ }
  // Everything else: a silent looping media element drags the whole page onto the media channel.
  try {
    if (!el) { el = document.createElement('audio'); el.setAttribute('playsinline', ''); el.setAttribute('x-webkit-airplay', 'deny'); el.disableRemotePlayback = true; el.loop = true; el.preload = 'auto'; el.src = silence(); }
    if (el.paused) void el.play().catch(() => {});
  } catch { /* no media element: ringer switch stays in charge */ }
}
export const releaseMediaChannel = () => el?.pause();
