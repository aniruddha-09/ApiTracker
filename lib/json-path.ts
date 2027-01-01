export type PathLookup = {
  found: boolean;
  value: unknown;
};

function tokenize(path: string): Array<string | number> {
  const trimmed = path.trim().replace(/^\$\.?/, "");
  if (!trimmed) return [];
  const tokens: Array<string | number> = [];
  const pattern = /([^[.\]]+)|\[(\d+)\]/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(trimmed))) {
    if (match[1] !== undefined) {
      tokens.push(match[1]);
    } else if (match[2] !== undefined) {
      tokens.push(Number(match[2]));
    }
  }
  return tokens;
}

export function getByPath(input: unknown, path: string): PathLookup {
  const tokens = tokenize(path);
  let current: unknown = input;
  for (const token of tokens) {
    if (current === null || current === undefined) {
      return { found: false, value: undefined };
    }
    if (typeof token === "number") {
      if (!Array.isArray(current) || token < 0 || token >= current.length) {
        return { found: false, value: undefined };
      }
      current = current[token];
      continue;
    }
    if (typeof current !== "object" || Array.isArray(current)) {
      return { found: false, value: undefined };
    }
    const record = current as Record<string, unknown>;
    if (!(token in record)) {
      return { found: false, value: undefined };
    }
    current = record[token];
  }
  return { found: true, value: current };
}

export function jsonTypeName(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}
