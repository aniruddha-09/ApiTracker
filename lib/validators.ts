import { z } from "zod";

export const signupSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(72),
  name: z.string().min(1).max(80).optional(),
});

export const monitorSchema = z.object({
  name: z.string().min(1).max(80),
  url: z.string().url(),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"]),
  headers: z.record(z.string(), z.string()).optional(),
  body: z.string().max(20_000).nullable().optional(),
  expectedStatus: z.number().int().min(100).max(599),
  latencySlaMs: z.number().int().min(50).max(60_000),
  intervalMinutes: z.number().int().min(1).max(1440),
  tags: z.array(z.string().min(1).max(24)).max(12).optional(),
  paused: z.boolean().optional(),
});

export const assertionSchema = z.object({
  type: z.enum([
    "STATUS",
    "RESPONSE_TIME",
    "JSON_EQUALS",
    "JSON_EXISTS",
    "JSON_TYPE",
    "JSON_REGEX",
    "JSON_ARRAY_LENGTH",
  ]),
  path: z.string().max(200).nullable().optional(),
  expected: z.string().max(500).nullable().optional(),
});
