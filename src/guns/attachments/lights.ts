import * as THREE from 'three';
import type { PartDef } from '../../core/types';
import type { Surf } from '../../core/sculpt';
import { BLACK, STEEL, clamp, frame, knurl, lens, ownGlow, rail, shotWatcher, topSocket } from './kit';

const laser = (id: 'laser_red' | 'laser_green', name: string, tagline: string, glow: string, hex: number, L: number, w: number, extra: PartDef['mods']): PartDef => ({
  id, name, tagline, kind: 'laser', fits: ['rail'], weight: 0.25, sockets: [topSocket(0.042, 0, L * 0.7)], mods: extra,
  build(c) {
    const s = c.sculpt(id), y = 0.022, paint: Surf = ['paint', id === 'laser_red' ? '#d3122a' : '#2fb53a'];
    clamp(s, c, L * 0.7);
    s.rbox(c.body, w, 0.022, L, 0.004, { p: [0, y, 0] });
    for (let i = 0; i < 4; i++) s.box(paint, w + 0.002, 0.018, 0.003, { p: [0, y, L * (-0.08 + i * 0.1)] });
    s.tube(paint, 0.0098, 0.006, 0.012, { p: [0, y, -L / 2 - 0.004] }, 'z', 18); lens(s, ['glow', glow], 0.006, -L / 2 - 0.006, y);
    s.cyl(BLACK, 0.006, 0.006, 0.006, { p: [0, y, L / 2 + 0.002] }, 'z', 12); s.sphere(['glow', glow], 0.0022, { p: [w * 0.3, y + 0.006, L / 2] }, 8);
    s.box(c.dark, 0.012, 0.008, L * 0.7, { p: [0, 0.036, 0] }); rail(s, c, 0.042, 0, L * 0.7);
    if (id === 'laser_green') for (const x of [-1, 1]) for (let i = 0; i < 5; i++) s.box(STEEL, 0.006, 0.016, 0.002, { p: [x * (w / 2 + 0.002), y, 0.012 + i * 0.006 - 0.02] });
    return { group: s.build(), laser: { emitter: frame([0, y, -L / 2 - 0.012]), color: hex, kind: 'laser' } };
  },
});

export const LIGHTS: PartDef[] = [
  laser('laser_red', 'Red Laser Sight', 'Officially for presentations.', '#ff2418', 0xff2418, 0.062, 0.024, { spread: 0.8 }),
  laser('laser_green', 'Green Laser Sight', 'Green is redder than red. Ask anyone.', '#3dff5a', 0x3dff5a, 0.088, 0.03, { spread: 0.65 }),
  {
    id: 'flashlight', name: 'Weapon Light', tagline: 'It was daytime. You felt it was missing.', kind: 'laser', fits: ['rail'], weight: 0.3, sockets: [topSocket(0.05, 0.02, 0.05)], mods: { spread: 0.95, flash: 1.3 },
    build(c) {
      const s = c.sculpt('flashlight'), y = 0.026, yel: Surf = c.finish === 'stock' ? ['gunmetal', '#4a4f58'] : c.body;
      clamp(s, c, 0.05, 0.02); s.tube(c.dark, 0.018, 0.013, 0.02, { p: [0, y, 0.02] }, 'z', 16);
      s.cyl(yel, 0.0145, 0.0145, 0.09, { p: [0, y, 0.015] }, 'z', 20); knurl(s, BLACK, 0.0148, 0.034, [0, y, 0.044], 16);
      s.cyl(yel, 0.0145, 0.026, 0.024, { p: [0, y, -0.042] }, 'z', 22); s.tube(yel, 0.026, 0.022, 0.02, { p: [0, y, -0.064] }, 'z', 24); s.tube(BLACK, 0.0275, 0.022, 0.006, { p: [0, y, -0.074] }, 'z', 24);
      s.lathe(['chrome', '#ffffff'], [[0.0215, 0.016], [0.012, 0.004], [0.004, 0]], { p: [0, y, -0.052], r: [-Math.PI / 2, 0, 0] }, 20);
      s.cyl(BLACK, 0.0125, 0.0125, 0.01, { p: [0, y, 0.064] }, 'z', 16); s.cyl(['paint', '#e5172f'], 0.006, 0.006, 0.005, { p: [0, y, 0.071] }, 'z', 12);
      s.box(c.dark, 0.012, 0.01, 0.05, { p: [0, 0.043, 0.02] }); rail(s, c, 0.05, 0.02, 0.05);
      const mat = ownGlow(0xfff2c8), bulb = new THREE.Mesh(new THREE.CircleGeometry(0.0215, 22), mat); bulb.rotation.y = Math.PI; bulb.position.set(0, y, -0.069); s.add(bulb);
      const shot = shotWatcher(); let flick = 0;
      // Cheap torch: a hard knock makes it flicker.
      return { group: s.build(), laser: { emitter: frame([0, y, -0.08]), color: 0xfff2c8, kind: 'flashlight' }, tick(dt, t, fired) { if (shot(fired)) flick = 0.25; flick = Math.max(0, flick - dt); mat.color.setRGB(1, 0.94, 0.78).multiplyScalar(flick > 0 && Math.sin(t * 90) > 0 ? 0.45 : 1.4); } };
    },
  },
];
