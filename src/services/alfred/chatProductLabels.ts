/** Display only; never rewrite stored messages or operational token identities. */
import { displayAssetText } from '@/lib/assetDisplay';

export const chatProductLabels = (text: string) => displayAssetText(text).replace(/\bUSDY\b(?!\s*\(Ondo\))/gi, 'USDY (Ondo)');