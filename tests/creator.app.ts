import { gameClients } from "./games.app.harness";
import { join } from "node:path";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
// Walks the whole character creator in the real app: each option must produce
// its own picture of the real character (an option without effect would repeat
// another one), and the saved character must survive.
async function main() {
  const h = await gameClients(1, "creator-app", 43189),
    { pages, root } = h,
    page = pages[0];
  try {
    await page
      .getByRole("button", { name: "Configurações", exact: true })
      .click();
    await page.getByRole("button", { name: "Salas 3D", exact: true }).click();
    await page
      .getByRole("button", { name: /Seu personagem, do seu jeito/ })
      .click();
    await page.locator('.avatar-studio[data-ready="true"]').waitFor();
    const summary: Record<string, number> = {};
    for (const tab of ["Corpo", "Rosto", "Cabelo", "Roupas", "Acessórios"]) {
      const started = Date.now();
      await page.getByRole("tab", { name: tab, exact: true }).click();
      await page.waitForFunction(
        () =>
          !document.querySelector(
            ".creator-options > button > svg:not(.creator-chosen)",
          ),
        {},
        { timeout: 45000, polling: 100 },
      );
      summary[tab] = Date.now() - started;
      const groups = await page.locator(".creator-options").evaluateAll((all) =>
        all.map((g) => ({
          label: g.getAttribute("aria-label") ?? "Acessórios",
          options: [...g.querySelectorAll("button")].map((b) => ({
            name: b.getAttribute("aria-label"),
            src: b.querySelector("img")!.src,
          })),
        })),
      );
      for (const g of groups) {
        const seen = new Map<string, string>();
        for (const o of g.options) {
          assert(!seen.has(o.src), `${o.name} equals ${seen.get(o.src)}`);
          seen.set(o.src, o.name!);
        }
      }
      if (tab === "Corpo") {
        // Control: an equivalent look, drawn again, gives the same picture.
        const read = () =>
          page
            .getByRole("button", { name: "Corpo Esbelto", exact: true })
            .locator("img")
            .getAttribute("src", { timeout: 20000 });
        const before = await read(),
          height = page.getByLabel("Altura do personagem");
        await height.fill("1.05");
        await page.waitForTimeout(600);
        assert((await read()) !== before, "height is visible");
        await height.fill("1");
        await page.waitForTimeout(600);
        assert((await read()) === before, "pictures are repeatable");
      }
      await page.waitForTimeout(700);
      await page.screenshot({ path: join(root, `tab-${tab}.png`) });
    }
    for (const pose of ["Andando", "Sentado", "Acenar", "Beber", "Dançar"]) {
      await page.getByRole("button", { name: pose, exact: true }).click();
      await page.waitForTimeout(pose === "Beber" ? 2100 : 1100);
      await page
        .locator(".creator-preview")
        .screenshot({ path: join(root, `pose-${pose}.png`) });
    }
    await page.getByRole("tab", { name: "Corpo", exact: true }).click();
    await page
      .getByRole("button", { name: "Base Feminina", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Aplicar personagem", exact: true })
      .click();
    await page.locator("dialog[open]").waitFor({ state: "detached" });
    assert.equal(
      (await page.evaluate(() => window.voxy.profile())).avatar3d?.base,
      "f",
    );
    assert.deepEqual(h.errors, []);
    await writeFile(join(root, "results.json"), JSON.stringify(summary));
    console.log(root, summary);
  } catch (e) {
    await page.screenshot({ path: join(root, "failure.png") });
    throw e;
  } finally {
    await h.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
