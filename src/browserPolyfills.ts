import { Buffer } from '../node_modules/buffer/index.js';

// Initialize before application imports evaluate browser-facing SDK dependencies.
Object.assign(globalThis, { Buffer: globalThis.Buffer ?? Buffer });