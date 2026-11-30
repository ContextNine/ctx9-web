import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const directory = fileURLToPath(new URL("../packages/ui/", import.meta.url));
const snapshot: unknown = JSON.parse(
  await readFile(resolve(directory, "snapshot.json"), "utf8"),
);
if (
  typeof snapshot !== "object" ||
  snapshot === null ||
  !("commit" in snapshot) ||
  typeof snapshot.commit !== "string" ||
  !/^[a-f0-9]{40}$/u.test(snapshot.commit) ||
  !("files" in snapshot) ||
  typeof snapshot.files !== "object" ||
  snapshot.files === null ||
  Array.isArray(snapshot.files)
)
  throw new Error("ui-snapshot-metadata-invalid");

const files = new Set<string>();
for (const [path, expected] of Object.entries(snapshot.files)) {
  const target = resolve(directory, path);
  if (
    relative(directory, target) !== path ||
    path.startsWith("..") ||
    typeof expected !== "string" ||
    !/^[a-f0-9]{64}$/u.test(expected)
  )
    throw new Error(`ui-snapshot-path-invalid:${path}`);
  const actual = createHash("sha256")
    .update(await readFile(target))
    .digest("hex");
  if (actual !== expected) throw new Error(`ui-snapshot-modified:${path}`);
  files.add(path);
}
for (const required of ["package.json", "src/index.ts", "LICENSE", "NOTICE"])
  if (!files.has(required))
    throw new Error(`ui-snapshot-file-missing:${required}`);

async function checkDirectory(path: string): Promise<void> {
  for (const entry of await readdir(resolve(directory, path), {
    withFileTypes: true,
  })) {
    const name = `${path}/${entry.name}`;
    if (entry.isDirectory()) await checkDirectory(name);
    else if (!entry.isFile() || !files.has(name))
      throw new Error(`ui-snapshot-file-unrecorded:${name}`);
  }
}
await checkDirectory("src");
await checkDirectory("scripts");
console.log(`UI snapshot verified from Impression ${snapshot.commit}`);
