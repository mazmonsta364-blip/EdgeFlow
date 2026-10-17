import { randomBytes, createHash } from 'node:crypto';

export function generateWebhookToken() {
  const rawToken = `efw_${randomBytes(32).toString('hex')}`;
  return { rawToken, hashedToken: createHash('sha256').update(rawToken).digest('hex') };
}

export async function storeWebhookToken(prisma, userId, label = 'TradingView primary') {
  const { rawToken, hashedToken } = generateWebhookToken();
  const record = await prisma.webhookToken.create({ data: { userId, token: hashedToken, label, active: true } });
  return { rawToken, tokenId: record.id };
}
