import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const tf = process.env.TF_BIN || "terraform";
const infra = fileURLToPath(new URL("../infra", import.meta.url));

const checks = [
  ["fmt", ["fmt", "-check", "-recursive"]],
  ["init", ["init", "-backend=false", "-input=false"]],
  ["validate", ["validate", "-no-color"]],
  ["test", ["test", "-no-color"]],
];

for (const [name, args] of checks) {
  console.log(`Running terraform ${name}...`);
  const { status, error } = spawnSync(tf, args, { cwd: infra, stdio: "inherit" });
  if (error) {
    console.error(error.message);
    process.exit(1);
  }
  if (status !== 0) process.exit(status ?? 1);
}
