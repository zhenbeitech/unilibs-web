// Include indirect dependencies such as rest, which rest-client imports.
import { readFileSync, readdirSync } from "node:fs";

export function lockedTypeScriptPackages(lockfile, version) {
  const names = new Set();
  for (const [, name, pinned] of lockfile.matchAll(
    /^  '(@zhenbei\/unilibs-[a-z0-9-]+)@([^']+)':/gm,
  )) {
    if (pinned !== version)
      throw new Error(name + " must match Web " + version + ", found " + pinned);
    names.add(name);
  }
  if (names.size === 0) throw new Error("No pinned TypeScript packages found in the lockfile");
  return [...names].sort();
}

if (import.meta.main) {
  const { version } = JSON.parse(readFileSync("packages/web-utils/package.json", "utf8"));
  const names = lockedTypeScriptPackages(readFileSync("pnpm-lock.yaml", "utf8"), version);
  for (const dir of readdirSync("packages")) {
    if (dir.startsWith(".")) continue;
    const pkg = JSON.parse(readFileSync("packages/" + dir + "/package.json", "utf8"));
    for (const [name, range] of Object.entries(pkg.dependencies ?? {})) {
      if (!name.startsWith("@zhenbei/unilibs-") || range === "workspace:*") continue;
      if (range !== version || !names.includes(name))
        throw new Error("Missing or inconsistent TS dependency " + name);
    }
  }
  for (const name of names) console.log(name + "\t" + version);
}
