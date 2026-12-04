// Exposes the local Frappe POS site (127.0.0.1:8000, loopback-only under Pilot)
// on all network interfaces so other machines can reach it.
// Usage: node scripts/pos-proxy.mjs   (env: LISTEN_PORT=8001 TARGET_PORT=8000 SITE=pos.localhost)
import http from "node:http";
import net from "node:net";

const LISTEN_PORT = Number(process.env.LISTEN_PORT || 8001);
const TARGET_PORT = Number(process.env.TARGET_PORT || 8000);
const SITE = process.env.SITE || "pos.localhost";

const server = http.createServer((req, res) => {
  const headers = { ...req.headers, host: SITE, "x-frappe-site-name": SITE };
  const up = http.request(
    { host: "127.0.0.1", port: TARGET_PORT, method: req.method, path: req.url, headers },
    (r) => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    }
  );
  up.on("error", (e) => { res.writeHead(502); res.end(String(e)); });
  req.pipe(up);
});

// WebSocket upgrades (realtime)
server.on("upgrade", (req, socket, head) => {
  const up = net.connect(TARGET_PORT, "127.0.0.1", () => {
    const lines = Object.entries({ ...req.headers, host: SITE }).map(([k, v]) => `${k}: ${v}`);
    up.write(`${req.method} ${req.url} HTTP/1.1\r\n${lines.join("\r\n")}\r\n\r\n`);
    up.write(head);
    socket.pipe(up).pipe(socket);
  });
  up.on("error", () => socket.destroy());
});

server.listen(LISTEN_PORT, "0.0.0.0", () =>
  console.log(`POS proxy: 0.0.0.0:${LISTEN_PORT} -> 127.0.0.1:${TARGET_PORT} (site ${SITE})`));
