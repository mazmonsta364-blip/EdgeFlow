import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { storeWebhookToken } from '../src/lib/webhook-token-core.mjs';
import { writeFileSync } from 'node:fs';

const [userId, label = 'TradingView primary', ...flags] = process.argv.slice(2);
if (!userId) { console.error('Usage: node scripts/create-webhook-token.mjs <userId> [label] [--test]'); process.exit(1); }
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
try {
  if (!await prisma.user.findUnique({ where: { id: userId }, select: { id: true } })) throw new Error('User does not exist');
  const { rawToken, tokenId } = await storeWebhookToken(prisma, userId, label);
  const payload = { token: rawToken, ticker: 'SPY', signal: 'CALL', score: 78, regime: 'RANGE_DAY', entry: 550.25, sl: 548.25, tp1: 552.25, tp2: 554.25, pattern: 'INTEGRATION TEST - synthetic prices, not a trading recommendation', mtfScore: '2/3', volumeMultiplier: 1.2, timestamp: new Date().toISOString() };
  console.log('Token created:', tokenId, 'for user:', userId);
  if (flags.includes('--test')) {
    writeFileSync('.env.webhook-token', `TRADINGVIEW_WEBHOOK_TOKEN=${rawToken}\n`, { mode: 0o600, flag: 'wx' });
    console.log('Raw token saved locally in .env.webhook-token (ignored by Git).');
    const response = await fetch('http://localhost:3000/api/webhooks/tradingview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(60000) });
    const body = await response.json();
    console.log('Webhook status:', response.status, 'result:', JSON.stringify(body));
    if (response.status !== 201) throw new Error('Webhook test did not create a signal');
    const duplicate = await fetch('http://localhost:3000/api/webhooks/tradingview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const replay = await duplicate.json();
    if (!replay.duplicate || replay.signalId !== body.signalId) throw new Error('Idempotency check failed');
    console.log('Duplicate delivery verified: same signal, no second insertion.');
  } else {
    console.log('Raw token (shown once):', rawToken);
    console.log('Test payload:', JSON.stringify(payload, null, 2));
  }
} catch (error) { console.error('Token/setup failed:', error.message); process.exitCode = 1; }
finally { await prisma.$disconnect(); }
