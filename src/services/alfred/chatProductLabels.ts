/** Display only; never rewrite stored messages or operational token identities. */
export const chatProductLabels = (text: string) => text.replace(/\bUSDY\b(?!\s*\(Ondo\))/gi, 'USDY (Ondo)');