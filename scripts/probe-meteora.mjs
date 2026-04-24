import DLMM from '@meteora-ag/dlmm';
import { Connection, PublicKey } from '@solana/web3.js';

const conn = new Connection(process.env.RPC, 'confirmed');
const wallet = new PublicKey('3rYu1hVgeEGjmsoAcKfd3FS7KpJ77K9YMhZ7AHDv4RN2');

console.log('typeof DLMM:', typeof DLMM);
console.log('typeof DLMM.getAllLbPairPositionsByUser:', typeof DLMM?.getAllLbPairPositionsByUser);
console.log('Calling...');
const t = Date.now();
const map = await DLMM.getAllLbPairPositionsByUser(conn, wallet);
console.log('done in', Date.now()-t, 'ms. entries:', map.size);
for (const [k, v] of map.entries()) {
  console.log(' pair key:', k);
  const lps = v.lbPairPositionsData || [];
  console.log('  positions:', lps.length);
  for (const p of lps) {
    const pd = p.positionData || {};
    console.log('   pos pubkey:', p.publicKey?.toBase58?.());
    console.log('   totalXAmount:', String(pd.totalXAmount));
    console.log('   totalYAmount:', String(pd.totalYAmount));
    console.log('   feeX:', String(pd.feeX), 'feeY:', String(pd.feeY));
  }
}
