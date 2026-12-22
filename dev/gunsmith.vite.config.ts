import { defineConfig } from 'vite';
import base from '../vite.config';
/** Own dependency cache, so this harness can run beside other dev servers on the same checkout. */
export default defineConfig({ ...base, cacheDir: 'node_modules/.vite-gunsmith' });
