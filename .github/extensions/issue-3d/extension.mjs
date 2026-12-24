// Issue in 3D: a canvas for the GitHub Copilot app.
// You click, the agent updates, and both see the same board.
import { CanvasError, createCanvas, joinSession } from "@github/copilot-sdk/extension";
import { randomUUID } from "node:crypto";
import { readFileSync, unwatchFile, watchFile } from "node:fs";
import { createServer } from "node:http";
import { STATUSES, boardFile, load, patch, readIssue, save, setStatus } from "./board.mjs";

const files = {
  "": ["index.html", "text/html; charset=utf-8"],
  "scene.js": ["scene.js", "text/javascript; charset=utf-8"],
  "three.min.js": ["three.min.js", "text/javascript; charset=utf-8"],
};
const servers = new Map(); // instanceId -> { server, url, clients }
let session;

const safely = (fn) => async (ctx) => {
  try { return await fn(ctx?.input ?? {}); } catch (e) { throw new CanvasError("issue_3d_error", e.message); }
};
const summary = (b) => ({
  issue: b.issue,
  selected: b.items.find((i) => i.id === b.selected) || null,
  items: b.items.map(({ id, label, terraform, owner, status, note, detail }) => ({ id, label, terraform, owner, status, note, detail })),
});

async function readJson(req) {
  let text = "";
  for await (const chunk of req) { text += chunk; if (text.length > 10_000) throw new Error("Too large"); }
  return JSON.parse(text || "{}");
}

async function start(instanceId) {
  const token = randomUUID(); // only the canvas knows the address
  const clients = new Set();
  const push = () => { const data = `data: ${JSON.stringify(load())}\n\n`; for (const c of clients) c.write(data); };

  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, "http://127.0.0.1");
    const [, key, ...rest] = pathname.split("/");
    if (key !== token) { res.writeHead(404); return res.end(); }
    const route = rest.join("/");
    try {
      if (req.method === "GET" && files[route]) {
        const [name, type] = files[route];
        res.writeHead(200, { "content-type": type, "cache-control": "no-store" });
        return res.end(readFileSync(new URL(`./ui/${name}`, import.meta.url)));
      }
      if (req.method === "GET" && route === "events") {
        res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" });
        res.write(`data: ${JSON.stringify(load())}\n\n`);
        clients.add(res);
        return req.on("close", () => clients.delete(res));
      }
      if (req.method === "POST") {
        const body = await readJson(req);
        if (route === "select") patch({ selected: body.id });
        else if (route === "status") setStatus(body);
        else if (route === "traffic") patch({ traffic: body.on });
        else if (route === "ask") {
          const item = load().items.find((i) => i.id === body.id);
          if (!item) throw new Error("Select something first.");
          await session.send({ prompt: `In the 3D issue canvas I selected "${item.label}" (${item.terraform}). In 3 short bullets: what it is, what it needs, and what could go wrong. Do not change any file.` });
        } else { res.writeHead(404); return res.end(); }
        res.writeHead(200, { "content-type": "application/json" });
        return res.end('{"ok":true}');
      }
      res.writeHead(404); res.end();
    } catch (e) {
      res.writeHead(400, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: e.message }));
    }
  });

  await new Promise((ok, fail) => { server.once("error", fail); server.listen(0, "127.0.0.1", ok); });
  watchFile(boardFile, { interval: 400 }, push); // also catches updates from the other worktrees
  return { server, clients, push, url: `http://127.0.0.1:${server.address().port}/${token}/` };
}

const canvas = createCanvas({
  id: "issue-3d",
  displayName: "Issue in 3D",
  description: "Shows the current issue as a 3D scene: components, gates, owners and live status. The user can click an item to select it.",
  inputSchema: {
    type: "object",
    properties: { issue: { type: "integer", description: "GitHub issue number. Leave out to use ISSUE.md." } },
  },
  actions: [
    { name: "get_board", description: "Read every item, its owner and status, and what the user has selected.", handler: safely(() => summary(load())) },
    {
      name: "set_status", description: "Change the status of one item. The scene updates at once.",
      inputSchema: {
        type: "object", required: ["id", "status"],
        properties: { id: { type: "string" }, status: { type: "string", enum: STATUSES }, note: { type: "string", description: "A few words shown on the board" } },
      },
      handler: safely((i) => summary(setStatus(i))),
    },
    {
      name: "focus", description: "Select an item and move the camera to it.",
      inputSchema: { type: "object", required: ["id"], properties: { id: { type: "string" } } },
      handler: safely((i) => summary(patch({ selected: i.id }))),
    },
    {
      name: "show_traffic", description: "Start or stop visitors reaching the app in the scene.",
      inputSchema: { type: "object", required: ["on"], properties: { on: { type: "boolean" } } },
      handler: safely((i) => summary(patch({ traffic: i.on }))),
    },
    {
      name: "reload_issue", description: "Read the issue again and reset every status.",
      inputSchema: { type: "object", properties: { issue: { type: "integer" } } },
      handler: safely((i) => summary(save(readIssue(i.issue)))),
    },
  ],
  open: async (ctx) => {
    if (ctx.input?.issue) {
      try { if (load().issue.number !== ctx.input.issue) save(readIssue(ctx.input.issue)); }
      catch (e) { throw new CanvasError("issue_not_readable", `Could not read issue ${ctx.input.issue}: ${e.message}`); }
    }
    if (!servers.has(ctx.instanceId)) servers.set(ctx.instanceId, await start(ctx.instanceId));
    return { url: servers.get(ctx.instanceId).url, title: "Issue in 3D" };
  },
  onClose: (ctx) => {
    const s = servers.get(ctx.instanceId);
    if (!s) return;
    unwatchFile(boardFile, s.push);
    for (const c of s.clients) c.end();
    s.server.close();
    servers.delete(ctx.instanceId);
  },
});

session = await joinSession({
  canvases: [canvas],
  // The same update as a plain tool, so an agent in another worktree can report without opening the canvas.
  tools: [{
    name: "issue_board_update",
    description: "Report progress on one item of the issue to the shared 3D board. Call it when you start (building) and finish (ready) an item, or when a check fails (failed).",
    parameters: {
      type: "object", required: ["id", "status"],
      properties: {
        id: { type: "string", description: "Item id from the issue tables, for example app or test" },
        status: { type: "string", enum: STATUSES },
        note: { type: "string", description: "A few words, for example 5 tests passed" },
      },
    },
    skipPermission: true,
    handler: async (args) => { setStatus(args); return `Board updated: ${args.id} is ${args.status}.`; },
  }],
});
