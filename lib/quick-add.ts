export type QuickAddResult = {
  name: string;
  url: string;
  intervalMinutes: number;
  expectedStatus: number;
  latencySlaMs: number;
  method: "GET";
};

const DEFAULTS = {
  intervalMinutes: 5,
  expectedStatus: 200,
  latencySlaMs: 500,
};

export function parseQuickAdd(input: string): QuickAddResult {
  const text = input.trim();
  if (!text) {
    throw new Error("Enter a monitor description");
  }

  const urlMatch = text.match(/https?:\/\/[^\s]+/i);
  if (!urlMatch) {
    throw new Error("Include a URL such as https://api.example.com/health");
  }
  const url = urlMatch[0].replace(/[.,;]+$/, "");

  const intervalMatch = text.match(/every\s+(\d+)\s*(m|min|mins|minute|minutes|h|hr|hour|hours)\b/i);
  let intervalMinutes = DEFAULTS.intervalMinutes;
  if (intervalMatch) {
    const amount = Number(intervalMatch[1]);
    const unit = intervalMatch[2].toLowerCase();
    intervalMinutes = unit.startsWith("h") ? amount * 60 : amount;
  }

  const statusMatch = text.match(/(?:expect(?:ed)?|status)\s+(\d{3})\b/i);
  const expectedStatus = statusMatch ? Number(statusMatch[1]) : DEFAULTS.expectedStatus;

  const slaMatch = text.match(/(?:under|below|<)\s*(\d+)\s*(ms|s|sec|seconds)?\b/i);
  let latencySlaMs = DEFAULTS.latencySlaMs;
  if (slaMatch) {
    const amount = Number(slaMatch[1]);
    const unit = (slaMatch[2] ?? "ms").toLowerCase();
    latencySlaMs = unit === "ms" ? amount : amount * 1000;
  }

  let hostname = url;
  try {
    hostname = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    hostname = url;
  }

  return {
    name: hostname,
    url,
    intervalMinutes,
    expectedStatus,
    latencySlaMs,
    method: "GET",
  };
}
