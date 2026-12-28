import { execFile } from "node:child_process";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const execute = promisify(execFile);
const root = decodeURIComponent(new URL("../", import.meta.url).pathname);
const scratch = await mkdtemp(join(tmpdir(), "ctx9-isolated-install-"));

try {
  for (const name of ["@ctx9/ui", "@ctx9/web-auth", "@ctx9/identity"]) {
    await execute(
      "pnpm",
      ["--filter", name, "pack", "--pack-destination", scratch],
      { cwd: root },
    );
  }
  const archives = (await readdir(scratch)).filter((name) =>
    name.endsWith(".tgz"),
  );
  const ui = archives.find((name) => name.startsWith("ctx9-ui-"));
  const auth = archives.find((name) => name.startsWith("ctx9-web-auth-"));
  const identity = archives.find((name) => name.startsWith("ctx9-identity-"));
  if (!ui || !auth || !identity)
    throw new Error("Isolated install archives missing.");
  await writeFile(
    join(scratch, ".npmrc"),
    "registry=https://registry.npmjs.org/\n@ctx9:registry=https://registry.npmjs.org/\nengine-strict=true\n",
  );
  await writeFile(join(scratch, "global.npmrc"), "");
  await writeFile(
    join(scratch, "package.json"),
    JSON.stringify({
      private: true,
      type: "module",
      dependencies: {
        "@ctx9/ui": `file:./${ui}`,
        "@ctx9/web-auth": `file:./${auth}`,
        "@ctx9/identity": `file:./${identity}`,
        react: "19.3.1",
        "react-dom": "19.3.1",
      },
      devDependencies: {
        typescript: "5.9.3",
        "@types/react": "19.3.3",
        "@types/react-dom": "19.3.0",
      },
      overrides: { "motion-dom": "12.43.0", "motion-utils": "12.39.0" },
    }),
  );
  await writeFile(
    join(scratch, "consumer.tsx"),
    `
import { Button, NewChatIcon, Input, Checkbox, ColorPicker, NumberSelect, FormDisclosure, FormExampleAction, ShimmerBorderButton, FunkyLoaderButton, DataTable, createDataTableColumnHelper, AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel, createCtx9Applications } from '@ctx9/ui';
import * as auth from '@ctx9/web-auth';
import { createIdentityAuthority, toNodeHandler } from '@ctx9/identity';
import { renderToStaticMarkup } from 'react-dom/server';
import { checkStyleSource } from '@ctx9/ui/style-policy';
interface Row { id: string; name: string }
const helper = createDataTableColumnHelper<Row>();
const columns = [helper.accessor('name', { header: 'Name' })];
const app = <><Button variant="primary">Save</Button>
<Button preset="chatLauncher"><NewChatIcon />New chat</Button><Input aria-label="Name" />
<Button variant="secondary" preset="dateTimeMenu" state="dateTimeIntended">Schedule</Button>
<ShimmerBorderButton preset="upgrade">Upgrade</ShimmerBorderButton>
<FunkyLoaderButton preset="pricing">Select plan</FunkyLoaderButton>
<Checkbox aria-label="Selected" /><DataTable data={[{ id: '1', name: 'Example' }]}
columns={columns} getRowId={row => row.id} emptyMessage="Empty" />
<ColorPicker value="#3275F8" onChange={() => undefined} layer="raised" />
<NumberSelect value={2} min={1} max={5} onChange={() => undefined} />
<FormDisclosure label="Advanced" contentLayout="fields"><p>Options</p></FormDisclosure>
<FormExampleAction variant="suggestion">Example</FormExampleAction>
<AlertDialog><AlertDialogTrigger asChild><Button>Confirm action</Button></AlertDialogTrigger>
<AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Confirm</AlertDialogTitle>
<AlertDialogDescription>Confirm this action.</AlertDialogDescription></AlertDialogHeader>
<AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel>
<AlertDialogAction>Continue</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></>;
if (!renderToStaticMarkup(app).includes('Save')) throw new Error('Consumer render failed');
if (!Object.keys(auth).length) throw new Error('Auth package export failed');
if (createCtx9Applications({ current: 'publisher', origins: { publisher: 'https://files.example.test' } })[0]?.href !== 'https://files.example.test') throw new Error('Installation app menu failed');
if (typeof toNodeHandler !== 'function') throw new Error('Identity HTTP adapter failed');
if (typeof createIdentityAuthority !== 'function') throw new Error('Identity package export failed');
if (checkStyleSource('src/page.tsx', "import { Button } from '@ctx9/ui'; const view = <Button className='bg-red-500' />;").length !== 1) throw new Error('Consumer policy failed');
`,
  );
  await execute(
    process.execPath,
    [
      join(root, "node_modules", "npm", "bin", "npm-cli.js"),
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "--userconfig=/dev/null",
      `--globalconfig=${join(scratch, "global.npmrc")}`,
    ],
    { cwd: scratch, maxBuffer: 4_000_000 },
  );
  const compiler = join(scratch, "node_modules", "typescript", "bin", "tsc");
  await execute(
    process.execPath,
    [
      compiler,
      "consumer.tsx",
      "--outDir",
      "build",
      "--jsx",
      "react-jsx",
      "--module",
      "NodeNext",
      "--target",
      "ES2023",
      "--skipLibCheck",
      "--strict",
    ],
    { cwd: scratch },
  );
  await execute(process.execPath, [join(scratch, "build", "consumer.js")], {
    cwd: scratch,
  });
  console.log(
    "Isolated package install, typecheck, render and style policy passed.",
  );
} finally {
  await rm(scratch, { recursive: true, force: true });
}
