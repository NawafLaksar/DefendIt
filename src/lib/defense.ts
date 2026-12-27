export const sample: Record<string, string> = {
  "booking.ts": `import { isTaken, save } from './reservations';
import { priceFor } from './pricing';

export function reserve(court: string, hour: number) {
  if (hour < 8 || hour >= 22) return 'Closed';
  if (isTaken(court, hour)) return 'Unavailable';

  const cost = priceFor(hour);
  save(court, hour);
  return 'Booked for RM ' + cost;
}`,
  "pricing.ts": `export function priceFor(hour: number) {
  if (hour >= 18) return 35;
  return 20;
}`,
  "reservations.ts": `const slots = new Set<string>();

export function isTaken(court: string, hour: number) {
  return slots.has(court + ':' + hour);
}

export function save(court: string, hour: number) {
  slots.add(court + ':' + hour);
}`,
  "checkout.ts": `import { reserve } from './booking';

export function checkout(court: string, hour: number) {
  const result = reserve(court, hour);
  if (result === 'Unavailable') return 'Choose another time';
  return result;
}`,
};
export type Fact = {
  line: number;
  kind: "guard" | "function" | "call" | "import" | "value";
  label: string;
  code: string;
};
export type ModuleInfo = {
  path: string;
  text: string;
  imports: string[];
  facts: Fact[];
};
export const supported = (path: string) =>
  /\.[cm]?[jt]sx?$/i.test(path) &&
  !/(^|\/)(node_modules|dist|build|vendor|coverage|\.next)\/|\.min\.|\.d\.ts$/i.test(
    path,
  );
export function dependencies(file: ModuleInfo, paths: Set<string>) {
  const targets = new Set<string>();
  for (const name of file.imports) {
    const base = name.startsWith(".")
      ? file.path.split("/").slice(0, -1)
      : name.startsWith("@/")
        ? ["src"]
        : null;
    if (!base) continue;
    for (const part of name.replace(/^@\//, "").split("/")) {
      if (part === "..") base.pop();
      else if (part !== ".") base.push(part);
    }
    const key = base.join("/");
    const stem = key.replace(/\.[cm]?jsx?$/, "");
    const match = [
      key,
      ...[".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts"].flatMap(
        (ext) => [stem + ext, key + "/index" + ext],
      ),
    ].find((p) => paths.has(p));
    if (match) targets.add(match);
  }
  return [...targets];
}
export const limit = 96 * 1024;
export function affected(path: string, graph: Map<string, string[]>) {
  const seen = new Set([path]);
  for (const target of seen)
    for (const [src, links] of graph) if (links.includes(target)) seen.add(src);
  seen.delete(path);
  return [...seen];
}
