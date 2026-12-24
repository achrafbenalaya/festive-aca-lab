// Reads the issue, keeps the shared board. The board lives in the shared .git folder,
// so every worktree (every agent session) sees and updates the same one.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const root = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
export const STATUSES = ["todo", "building", "ready", "live", "failed"];

const boardFile = (() => {
  try {
    const dir = execFileSync("git", ["rev-parse", "--git-common-dir"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    return join(resolve(root, dir), "issue-3d.json");
  } catch {
    return join(root, ".issue-3d.json");
  }
})();
export { boardFile };

// Turn "## Components" and "## Gates" tables into rows keyed by column name.
function table(markdown, heading) {
  const section = markdown.split(/^##\s+/m).find((s) => s.toLowerCase().startsWith(heading));
  if (!section) return [];
  const rows = section.split(/\r?\n/).filter((l) => l.trim().startsWith("|"))
    .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
  const [head, , ...body] = rows;
  if (!head) return [];
  return body.map((cells) => Object.fromEntries(head.map((h, i) => [h.toLowerCase(), (cells[i] || "").replace(/`/g, "")])));
}

export function parseIssue({ number = null, title, url = null, body }) {
  const items = [
    ...table(body, "components").map((r) => ({
      id: r.id, kind: "component", label: r.component, terraform: r["terraform name"],
      needs: (r.needs || "").split(",").map((s) => s.trim()).filter((s) => s && s !== "-"),
      owner: /^(a|b|you)$/i.test(r.owner) ? r.owner : null, detail: r["done when"],
      status: /^done$/i.test(r.owner) ? "ready" : "todo", note: "",
    })),
    ...table(body, "gates").map((r) => ({
      id: r.id, kind: "gate", label: r.gate, terraform: r.command, needs: [],
      owner: r.owner || null, detail: r.proves, status: "todo", note: "",
    })),
  ].filter((i) => i.id);
  if (!items.length) throw new Error("The issue has no Components or Gates table to draw.");
  return { issue: { number, title, url }, items, selected: null, traffic: false, updated: Date.now() };
}

export function readIssue(number) {
  if (number) {
    const out = execFileSync("gh", ["issue", "view", String(Number(number)), "--json", "number,title,url,body"], { cwd: root, encoding: "utf8" });
    return parseIssue(JSON.parse(out));
  }
  const text = readFileSync(join(root, "ISSUE.md"), "utf8");
  const [, title = "Issue"] = text.match(/^#\s+(.+)$/m) || [];
  return parseIssue({ title, body: text });
}

export function save(board) {
  board.updated = Date.now();
  const tmp = `${boardFile}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(board, null, 2));
  renameSync(tmp, boardFile);
  return board;
}

export function load() {
  if (existsSync(boardFile)) {
    try { return JSON.parse(readFileSync(boardFile, "utf8")); } catch { /* rebuilt below */ }
  }
  return save(readIssue());
}

export function setStatus({ id, status, note = "" }) {
  const board = load();
  const item = board.items.find((i) => i.id === id);
  if (!item) throw new Error(`Unknown item "${id}". Use one of: ${board.items.map((i) => i.id).join(", ")}`);
  if (!STATUSES.includes(status)) throw new Error(`Unknown status "${status}". Use one of: ${STATUSES.join(", ")}`);
  item.status = status;
  item.note = String(note).slice(0, 200);
  return save(board);
}

export function patch(changes) {
  const board = load();
  if ("selected" in changes) board.selected = board.items.some((i) => i.id === changes.selected) ? changes.selected : null;
  if ("traffic" in changes) board.traffic = Boolean(changes.traffic);
  return save(board);
}
