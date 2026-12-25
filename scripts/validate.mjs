import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const tf = process.env.TF_BIN || "terraform";
const infra = fileURLToPath(new URL("../infra", import.meta.url));

const steps = [
  ["fmt", "-check", "-recursive"],
  ["init", "-backend=false", "-input=false"],
  ["validate"],
  ["test"],
];

for (const args of steps) {
  const { status, error } = spawnSync(tf, args, { cwd: infra, stdio: "inherit" });
  if (error) {
    console.error(error.message);
    process.exit(1);
  }
  if (status !== 0) process.exit(status ?? 1);
}
