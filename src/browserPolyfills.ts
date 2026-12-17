import { Buffer } from 'vite-plugin-node-polyfills/shims/buffer';

// Initialize before application imports evaluate browser-facing SDK dependencies.
Object.assign(globalThis, { Buffer: globalThis.Buffer ?? Buffer });