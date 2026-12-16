import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import https from "node:https";
import http from "node:http";
import { chromium } from "playwright";

const [, , port, dir] = process.argv;
const proxy = https.createServer(
  {
    key: readFileSync(dir + "/key.pem"),
    cert: readFileSync(dir + "/cert.pem"),
  },
  (req, res) => {
    const upstream = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path: req.url,
        method: req.method,
        headers: { ...req.headers, host: "127.0.0.1:" + port },
      },
      (r) => {
        res.writeHead(r.statusCode, r.headers);
        r.pipe(res);
      },
    );
    upstream.on("error", () => res.destroy());
    req.pipe(upstream);
  },
);
await new Promise((resolve) => proxy.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    args: [
      "--no-proxy-server",
      "--host-resolver-rules=MAP preview.invalid 127.0.0.1:" +
        proxy.address().port,
    ],
  });
  const page = await browser.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 360, height: 800 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(10000);
  const email = crypto.randomUUID() + "@example.invalid";
  const password = crypto.randomUUID();
  for (const mode of ["register", "login"]) {
    await page.goto("https://preview.invalid/" + mode);
    if (mode === "register") await page.fill("#name", "MC Prueba");
    await page.fill("#email", email);
    await page.fill("#password", password);
    await page.click("#" + mode);
    await page.waitForURL("**/dashboard");
    await page.waitForSelector("#logout");
    const cookie = (await page.context().cookies()).find(
      (c) => c.name === "neos_session",
    );
    assert.ok(
      cookie?.secure &&
        cookie.httpOnly &&
        cookie.sameSite === "Strict" &&
        cookie.domain === "preview.invalid",
    );
    await page.click("#logout");
    await page.waitForSelector("#login");
    assert.ok(
      !(await page.context().cookies()).some((c) => c.name === "neos_session"),
    );
  }
  console.log(
    "HTTPS local → HTTP Wrangler · registro, sesión segura, salida y reingreso",
  );
} finally {
  await browser?.close();
  proxy.close();
}
