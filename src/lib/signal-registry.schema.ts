import { z } from "zod";

const numericString = z.string().trim().transform(Number).pipe(z.number().finite());
const numberLike = z.union([z.number().finite(), numericString]);

const optionalBooleanLike = z.union([
  z.boolean(),
  z.string().trim().toLowerCase().transform(value => value === "true" || value === "1"),
]).optional();

const webhookPayloadSchema = z.preprocess(raw => {
  if (!raw || typeof raw !== "object") return raw;
  const payload = raw as Record<string, unknown>;

  return {
    ...payload,
    signal: payload.signal ?? payload.signalType,
    sl: payload.sl ?? payload.stopLoss,
    timestamp: payload.timestamp ?? new Date().toISOString(),
  };
}, z.object({
  secret: z.string().min(1).optional(),
  token: z.string().min(1).optional(),
  ticker: z.string().trim().min(1).max(12).transform(value => value.toUpperCase()),
  signal: z.enum(["CALL", "PUT"]),
  score: numberLike.pipe(z.number().int().min(0).max(100)),
  grade: z.string().trim().min(1).optional(),
  quality: z.string().trim().min(1).optional(),
  regime: z.enum(["TREND_DAY", "MOMENTUM", "RANGE_DAY", "VOL_EXPANSION", "VOL_COMPRESSION"]),
  entry: numberLike.pipe(z.number().positive()),
  sl: numberLike.pipe(z.number().positive()),
  tp1: numberLike.pipe(z.number().positive()),
  tp2: numberLike.pipe(z.number().positive()),
  tp3: numberLike.pipe(z.number().positive()).optional(),
  pattern: z.string().trim().min(1).default("Unclassified setup"),
  mtfScore: z.string().trim().min(1).default("0/3"),
  volumeMultiplier: numberLike.pipe(z.number().nonnegative()).default(1),
  rsi: numberLike.pipe(z.number().min(0).max(100)).optional(),
  vwapAbove: optionalBooleanLike,
  bosDetected: optionalBooleanLike,
  timestamp: z.string().trim().refine(value => !Number.isNaN(Date.parse(value)), {
    message: "timestamp must be a valid ISO date string",
  }),
  traderId: z.string().trim().min(1).optional(),
})).superRefine((value, ctx) => {
  if (!value.secret && !value.token) {
    ctx.addIssue({
      code: "custom",
      message: "secret or token is required",
      path: ["token"],
    });
  }

  if (value.signal === "CALL" && value.sl >= value.entry) {
    ctx.addIssue({
      code: "custom",
      message: "CALL stop loss should be below entry",
      path: ["sl"],
    });
  }

  if (value.signal === "PUT" && value.sl <= value.entry) {
    ctx.addIssue({
      code: "custom",
      message: "PUT stop loss should be above entry",
      path: ["sl"],
    });
  }
});

export type ValidatedWebhookPayload = z.infer<typeof webhookPayloadSchema>;

export function validateWebhookPayload(raw: unknown):
  | { success: true; data: ValidatedWebhookPayload }
  | { success: false; errors: string[] } {
  const parsed = webhookPayloadSchema.safeParse(raw);

  if (parsed.success) {
    return { success: true, data: parsed.data };
  }

  return {
    success: false,
    errors: parsed.error.issues.map(issue => {
      const path = issue.path.length ? `${issue.path.join(".")}: ` : "";
      return `${path}${issue.message}`;
    }),
  };
}
