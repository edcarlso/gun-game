import { type BankId, render, type Take } from './bank';

let order: [BankId, number][] = [], busy = false;
const post = (m: unknown, t: Transferable[] = []) => (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, t);
/**
 * Short bursts, so "want" messages can reorder the queue in between. Each burst is one message: a main thread busy drawing
 * may only get round to one message per frame, and there are hundreds of takes.
 */
function step() {
  if (!order.length) { busy = false; post('done'); return; }
  const t0 = performance.now(), out: Take[] = []; while (order.length && performance.now() - t0 < 50) { const [id, v] = order.shift()!; out.push(render(id, v)); }
  post(out, out.map((t) => t.data.buffer as ArrayBuffer)); setTimeout(step, 0);
}
self.onmessage = (e: MessageEvent<{ add?: [BankId, number][]; later?: [BankId, number][]; drop?: BankId[]; want?: BankId }>) => {
  const { add, later, drop, want } = e.data;
  if (add) { order = [...add, ...order.filter(([x]) => !drop?.includes(x)), ...(later ?? [])]; if (!busy) { busy = true; step(); } } else if (want) { const i = order.findIndex(([x]) => x === want); if (i > 0) order.unshift(...order.splice(i, 1)); }
};
