/** localStorage that never throws. What it refuses to keep (blocked, full) this tab remembers for as long as it is open, and tries again when there is room. */
const mem = new Map<string, { v: string; /** What was there when it refused. If that has changed, another tab got through and this is old. */ over: string | null }>();
const raw = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
export const get = (k: string): string | null => { const m = mem.get(k), now = raw(k); if (!m) return now; if (now === m.over) return m.v; mem.delete(k); return now; };
export const set = (k: string, v: string): boolean => { try { localStorage.setItem(k, v); mem.delete(k); return true; } catch { mem.set(k, { v, over: raw(k) }); return false; } };
/** Shown, but not kept: worth another try. */ export const stuck = (k: string) => mem.has(k);
export const drop = (k: string) => { mem.delete(k); try { localStorage.removeItem(k); } catch { /* nothing there then */ } for (const q of [...mem.keys()]) { const v = get(q); if (mem.has(q)) set(q, v!); } /* there may be room now */ };
export const keys = (): string[] => { const l = new Set(mem.keys()); try { for (let i = 0; i < localStorage.length; i++) l.add(localStorage.key(i)!); } catch { /* storage blocked */ } return [...l]; };
/** Something would not stick: it is gone when the tab is. */
export const forgetful = () => mem.size > 0;
/** The same for what belongs to this tab alone and has to survive a reload. */
export const tab = { get(k: string): string | null { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k: string, v: string): boolean { try { sessionStorage.setItem(k, v); return true; } catch { return false; } }, drop(k: string) { try { sessionStorage.removeItem(k); } catch { /* storage blocked */ } } };
