// Festive Countdown: one file, zero dependencies.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const port = Number(process.env.PORT || 8080);
const page = fs.readFileSync(path.join(__dirname, "public", "index.html"), "utf8");
const json = (res, body) => {
  res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
};

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  if (pathname === "/healthz") return json(res, { status: "ok" });
  if (pathname === "/api/info") {
    return json(res, {
      message: process.env.GREETING || "Hello from my laptop",
      revision: process.env.CONTAINER_APP_REVISION || "local",
      replica: process.env.CONTAINER_APP_REPLICA_NAME || "local",
    });
  }
  if (pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page);
  }
  res.writeHead(404, { "content-type": "text/plain" });
  res.end("Not found");
});

server.listen(port, () => console.log(`Festive Countdown on http://localhost:${port}`));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
