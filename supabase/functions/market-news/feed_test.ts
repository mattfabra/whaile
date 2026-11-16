import { parseNewsFeed } from './feed.ts';

Deno.test('RSS preserves real source, date and link while rejecting invalid or stale entries', () => {
  const xml = '<rss><channel><item><title>Zcash report</title><source>CoinDesk</source><pubDate>Mon, 16 Nov 2026 00:00:00 GMT</pubDate><link>https://example.com/report</link></item><item><title>Placeholder</title><source>Fake</source><pubDate>Mon, 16 Nov 2026 00:00:00 GMT</pubDate><link>#</link></item><item><title>Old report</title><source>CoinDesk</source><pubDate>Sun, 01 Nov 2026 00:00:00 GMT</pubDate><link>https://example.com/old</link></item></channel></rss>';
  const articles = parseNewsFeed(xml, Date.parse('2026-11-16T01:50:00Z'));
  if (articles.length !== 1 || articles[0]?.title !== 'Zcash report' || articles[0]?.source !== 'CoinDesk' || articles[0]?.url !== 'https://example.com/report' || articles[0]?.date !== '2026-11-16T00:00:00.000Z') throw new Error('Invalid RSS filtering');
});