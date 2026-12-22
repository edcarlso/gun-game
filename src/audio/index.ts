import type { AudioApi } from '../core/types';
export function createAudio(): AudioApi {
  const n = () => {};
  return { unlock: n, setVolume: n, setListener: n, setSpace: n, gun: n, play: n, loop: () => ({ set: n, stop: n }), music: n, setIntensity: n, suspend: n };
}
