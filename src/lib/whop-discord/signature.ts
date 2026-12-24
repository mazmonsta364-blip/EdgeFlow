import { createHmac, timingSafeEqual } from "node:crypto";
import { unwrapWebhook } from "@whop/sdk/helpers";

export type WebhookSignatureHeaders = {
  webhookId: string | null;
  webhookTimestamp: string | null;
  webhookSignature: string | null;
};

const fiveMinutesInSeconds = 5 * 60;

function decodeSecret(secret: string) {
  const value = secret.startsWith("whsec_") ? secret.slice("whsec_".length) : secret;
  return Buffer.from(value, "base64");
}

function parseSignatures(header: string) {
  return header
    .split(" ")
    .flatMap((part) => part.split(","))
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [, maybeSignature] = part.match(/^v\d+,(.+)$/) ?? [];
      return maybeSignature ?? part;
    });
}

export function verifyWhopWebhookSignature(params: {
  rawBody: string;
  secret: string;
  headers: WebhookSignatureHeaders;
  originalHeaders?: Record<string, string>;
  now?: Date;
}) {
  const { rawBody, secret, headers, originalHeaders, now = new Date() } = params;

  if (!headers.webhookId || !headers.webhookTimestamp || !headers.webhookSignature) {
    return { valid: false, reason: "missing_standard_webhook_headers" };
  }

  const timestamp = Number(headers.webhookTimestamp);
  if (!Number.isFinite(timestamp)) {
    return { valid: false, reason: "invalid_webhook_timestamp" };
  }

  const drift = Math.abs(Math.floor(now.getTime() / 1000) - timestamp);
  if (drift > fiveMinutesInSeconds) {
    return { valid: false, reason: "stale_webhook_timestamp" };
  }

  if (secret.startsWith("ws_")) {
    try {
      unwrapWebhook(rawBody, {
        headers: originalHeaders ?? {
          "webhook-id": headers.webhookId,
          "webhook-timestamp": headers.webhookTimestamp,
          "webhook-signature": headers.webhookSignature,
        },
        key: secret,
      });
      return { valid: true as const };
    } catch {
      return { valid: false as const, reason: "signature_mismatch" };
    }
  }

  const signedPayload = `${headers.webhookId}.${headers.webhookTimestamp}.${rawBody}`;
  const expected = createHmac("sha256", decodeSecret(secret)).update(signedPayload).digest("base64");
  const expectedBuffer = Buffer.from(expected);

  const matched = parseSignatures(headers.webhookSignature).some((signature) => {
    const actualBuffer = Buffer.from(signature);
    return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
  });

  return matched ? { valid: true as const } : { valid: false as const, reason: "signature_mismatch" };
}
