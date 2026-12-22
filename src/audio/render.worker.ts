import { type BankId, render, type Take } from './bank';

let order: [BankId, number][] = [];
const post = (m: unknown, t: Transferable[] = []) => (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, t);
/**
 * Short bursts, so "want" messages can reorder the queue in between. Each burst is one message: a main thread busy drawing
 * may only get round to one message per frame, and there are hundreds of takes.
 */
function step() {
  if (!order.length) { post('done'); return; }
  const t0 = performance.now(), out: Take[] = []; while (order.length && performance.now() - t0 < 50) { const [id, v] = order.shift()!; out.push(render(id, v)); }
  post(out, out.map((t) => t.data.buffer as ArrayBuffer)); setTimeout(step, 0);
}
self.onmessage = (e: MessageEvent<{ order?: [BankId, number][]; want?: BankId }>) => {
  const { order: o, want } = e.data;
  if (o) { order = o; step(); } else if (want) { const i = order.findIndex(([x]) => x === want); if (i > 0) order.unshift(...order.splice(i, 1)); }
};
