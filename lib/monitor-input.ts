import { monitorSchema } from "./validators";
import { parseMonitorUrl } from "./ssrf";

export function parseMonitorPayload(body: unknown) {
  const parsed = monitorSchema.safeParse(body);
  if (!parsed.success) {
    throw new Error("Monitor fields are invalid");
  }
  parseMonitorUrl(parsed.data.url);
  return {
    ...parsed.data,
    headers: parsed.data.headers ?? {},
    tags: parsed.data.tags ?? [],
    body: parsed.data.body ?? null,
    paused: parsed.data.paused ?? false,
  };
}
