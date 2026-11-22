import { Buffer } from 'buffer';

// Initialize before application imports evaluate browser-facing SDK dependencies.
Object.assign(globalThis, { Buffer: globalThis.Buffer ?? Buffer });