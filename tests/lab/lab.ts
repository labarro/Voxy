// Usage: tsx tests/lab/lab.ts <spec.json> <outDir>
// Spec: { "name": { "kind": "chess", "args": {...} }, ... }
import { chromium } from "playwright";
import { build } from "esbuild";
import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";

async function main() {
  const spec = JSON.parse(await readFile(process.argv[2], "utf8")),
    dir = resolve(process.argv[3] ?? "test-results/lab"),
    pub = resolve("src/renderer/public");
  await mkdir(dir, { recursive: true });
  const bundle = await build({
    entryPoints: ["tests/lab/lab.fixture.ts"],
    bundle: true,
    write: false,
    format: "iife",
  });
  const server = createServer((req, res) => {
    const path = decodeURIComponent((req.url ?? "/").split("?")[0]);
    if (path === "/") {
      res.setHeader("Content-Type", "text/html");
      return res.end(
        '<body style="margin:0"><script src="/bundle.js"></script>',
      );
    }
    if (path === "/bundle.js") {
      res.setHeader("Content-Type", "application/javascript");
      return res.end(bundle.outputFiles[0].text);
    }
    readFile(join(pub, path)).then(
      (data) => {
        res.setHeader(
          "Content-Type",
          extname(path) === ".png" ? "image/png" : "application/octet-stream",
        );
        res.end(data);
      },
      () => {
        res.statusCode = 404;
        res.end();
      },
    );
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({
    channel: "msedge",
    headless: true,
    args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=d3d11"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1500, height: 1000 },
    });
    page.on("pageerror", (e) => console.error("PAGE", e.message));
    page.on("console", (m) => {
      if (m.type() === "error") console.error("CONSOLE", m.text());
    });
    await page.addInitScript("window.__name=fn=>fn;");
    await page.goto(`http://127.0.0.1:${(server.address() as any).port}`);
    await page.waitForFunction(() => (window as any).ready);
    await page.evaluate(() => (window as any).lab.load());
    for (const [name, { kind, args }] of Object.entries<any>(spec)) {
      const result = await page.evaluate(
        ({ kind, args }) => (window as any).lab[kind](args),
        { kind, args },
      );
      await page.screenshot({
        path: join(dir, `${name}.jpg`),
        type: "jpeg",
        quality: 88,
      });
      console.log(name, JSON.stringify(result));
    }
  } finally {
    await browser.close();
    server.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
