import {
  _electron as electron,
  type ElectronApplication,
  type Page,
} from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { randomUUID } from "node:crypto";
import * as T from "three";
import {
  POOL,
  POCKET_NAMES,
  onEight,
  type PoolState,
} from "../src/shared/pool";
import { chooseShot, placement } from "./pool.bot";
import assert from "node:assert/strict";
// --eight plays a complete Bola 8 match (mode chosen and 8 called in the HUD).
const EIGHT = process.argv.includes("--eight");
async function main() {
  const root = resolve(
    "test-results",
    (EIGHT ? "pool8-match-" : "pool-match-") + Date.now(),
  );
  await mkdir(root, { recursive: true });
  const apps: ElectronApplication[] = [],
    pages: Page[] = [],
    errors: string[] = [],
    shots: unknown[] = [];
  const focus = async (i: number) => {
    await apps[i].evaluate(({ BrowserWindow }) => {
      const w = BrowserWindow.getAllWindows()[0];
      w.show();
      w.focus();
    });
  };
  const project = async (page: Page, x: number, z: number) => {
    const canvas = page.locator(".room3d canvas");
    const box = (await canvas.boundingBox())!;
    const cam = new T.PerspectiveCamera(55, box.width / box.height, 0.12, 80);
    cam.position.set(
      POOL.x + Math.sin(1.1) * 3.3,
      4.5,
      POOL.z + Math.cos(1.1) * 3.3,
    );
    cam.lookAt(POOL.x, 1, POOL.z);
    cam.updateMatrixWorld(true);
    const p = new T.Vector3(
      POOL.x + x * POOL.scale,
      POOL.clothY,
      POOL.z + z * POOL.scale,
    ).project(cam);
    return {
      x: box.x + ((p.x + 1) * box.width) / 2,
      y: box.y + ((1 - p.y) * box.height) / 2,
    };
  };
  try {
    for (let i = 0; i < 2; i++) {
      const data = join(root, String(i));
      await mkdir(data, { recursive: true });
      await writeFile(
        join(data, "profile.json"),
        JSON.stringify({
          id: randomUUID(),
          name: i ? "Bruno" : "Ana",
          avatar: i ? "🦊" : "🌙",
          input: "",
          output: "",
          callSounds: false,
          room3d: {
            entry: "always",
            quality: "medium",
            proximity: true,
            range: 10,
            volume: 1,
            sensitivity: 1,
            names: true,
          },
        }),
      );
      const env = Object.fromEntries(
        Object.entries(process.env).filter(
          (e): e is [string, string] => e[1] !== undefined,
        ),
      );
      delete env.ELECTRON_RUN_AS_NODE;
      env.VOXY_DATA_DIR = data;
      const app = await electron.launch({
        args: [
          ".",
          "--use-fake-ui-for-media-stream",
          "--use-fake-device-for-media-stream",
        ],
        env,
      });
      apps.push(app);
      const page = await app.firstWindow();
      pages.push(page);
      page.on("pageerror", (e) => errors.push(e.message));
      await page
        .getByRole("button", { name: "Configurações", exact: true })
        .waitFor();
      const notes = page.getByRole("button", { name: "Entendi, vamos lá" });
      if (await notes.count()) await notes.click();
      await page.evaluate(() =>
        window.voxy.onEvent((e) => {
          if (e.type === "room-pool") {
            (window as any).pool = e.game;
            ((window as any).packets ??= []).push(e.game);
          }
          if (e.type === "state") (window as any).room = e.state;
        }),
      );
    }
    const [a, b] = pages;
    const host = await a.evaluate(() =>
      window.voxy.host({
        address: "127.0.0.1",
        port: 43186,
        name: "Sinuca completa",
      }),
    );
    await b.evaluate((invite) => window.voxy.connect(invite), host.invite);
    await a.evaluate(async () => {
      const state = await new Promise<any>((resolve) => {
        const off = window.voxy.onEvent((e) => {
          if (e.type === "state") {
            off();
            resolve(e.state);
          }
        });
        void window.voxy.command({
          type: "status",
          muted: false,
          deafened: false,
          sharing: false,
        });
      });
      const c = state.channels.find((c: any) => c.kind === "voice");
      await window.voxy.command({
        type: "channel.room",
        id: c.id,
        preset: "lounge",
      });
    });
    for (let i = 0; i < 2; i++) {
      await focus(i);
      const p = pages[i];
      await p
        .getByRole("button", { name: "Sala dos amigos", exact: true })
        .click();
      await p
        .locator('.room3d canvas[data-ready="true"]')
        .waitFor({ timeout: 30000 });
      await p.getByRole("button", { name: "Sinuca", exact: true }).click();
      await p
        .getByRole("button", { name: "Entrar na partida", exact: true })
        .click({ timeout: 20000 });
      if (EIGHT && i === 0) {
        await p.getByRole("button", { name: "Bola 8", exact: true }).click();
        await p.waitForFunction(() => (window as any).pool?.mode === "eight");
      }
    }
    await a.waitForFunction(
      (phase) => (window as any).pool?.phase === phase,
      EIGHT ? "placing" : "aiming",
    );
    if (EIGHT) await a.screenshot({ path: join(root, "eight-break-hud.png") });
    for (let n = 0; n < (EIGHT ? 45 : 40); n++) {
      let state = await a.evaluate(() => (window as any).pool as PoolState);
      if (state.phase === "finished") break;
      const index = await a.evaluate(
        (id) =>
          (window as any).room.participants.find((p: any) => p.id === id)
            ?.profile.name === "Ana"
            ? 0
            : 1,
        state.players[state.turn],
      );
      const p = pages[index];
      await focus(index);
      await p.waitForTimeout(1300);
      if (state.phase === "placing") {
        const point = placement(state),
          screen = await project(p, point.x, point.z);
        await p.mouse.click(screen.x, screen.y);
        await p.waitForFunction(() => (window as any).pool?.phase === "aiming");
        state = await p.evaluate(() => (window as any).pool);
      }
      const input = chooseShot(state);
      if (EIGHT && onEight(state)) {
        await p
          .getByRole("button", {
            name: "Anunciar " + POCKET_NAMES[input.call ?? 0],
            exact: true,
          })
          .click();
        await p.waitForFunction(
          (pocket) => (window as any).pool?.called === pocket,
          input.call ?? 0,
        );
        state = await p.evaluate(() => (window as any).pool);
        await p.screenshot({ path: join(root, `call-${n}.png`) });
      }
      await p
        .getByLabel("Força da tacada")
        .fill(String(Math.round(input.power * 100)));
      // First aim by pointing at the actual cloth; then use the fine keyboard
      // adjustment for a repeatable full-match physics regression.
      if (n === 0) {
        const cue = state.balls[0],
          screen = await project(
            p,
            cue.x + Math.sin(input.angle) * 0.5,
            cue.z - Math.cos(input.angle) * 0.5,
          );
        await p.mouse.move(screen.x, screen.y);
        await p.mouse.down();
        await p.mouse.up();
        await p.waitForTimeout(250);
      }
      await p
        .getByLabel("Direção da tacada")
        .fill(
          (Math.round(((input.angle * 180) / Math.PI) * 100) / 100).toString(),
        );
      await p
        .getByRole("button", { name: "Dar tacada", exact: true })
        .waitFor();
      const angleBefore = await p.getByLabel("Direção da tacada").inputValue();
      await p.getByRole("button", { name: "Dar tacada", exact: true }).hover();
      assert.equal(
        await p.getByLabel("Direção da tacada").inputValue(),
        angleBefore,
        "crossing the cloth to HUD must preserve the chosen direction",
      );
      if (n === 1) {
        await p
          .getByRole("button", { name: "Dar tacada", exact: true })
          .waitFor({ state: "visible" });
        await p.waitForFunction(
          () =>
            !(
              document.querySelector(
                ".pool-hud button.primary",
              ) as HTMLButtonElement
            )?.disabled,
        );
        await p.locator(".room3d canvas").focus();
        await p.keyboard.press("Space");
      } else
        await p
          .getByRole("button", { name: "Dar tacada", exact: true })
          .click({ timeout: 20000 });
      // The preparing phase lasts ~0.65 s of simulation; poll by time (not
      // requestAnimationFrame, throttled in busy/background windows) and
      // accept the new shot sequence even if that short phase was skipped.
      await p.waitForFunction(
        (sequence) => {
          const pool = (window as any).pool;
          return (
            pool?.phase === "preparing" ||
            (pool?.shot && pool.shot.sequence !== sequence)
          );
        },
        state.shot?.sequence ?? -1,
        { polling: 50 },
      );
      await p.waitForTimeout(450);
      await p.screenshot({ path: join(root, `preparation-${n}.png`) });
      await p.waitForFunction(
        () =>
          ["aiming", "placing", "finished"].includes(
            (window as any).pool?.phase,
          ),
        {},
        { timeout: 30000 },
      );
      // The live aim keeps streaming without a new revision, so sample both
      // clients together until they converge; the whole state must be equal.
      const sample = () =>
        Promise.all(
          [p, pages[1 - index]].map((page) =>
            page.evaluate(() => (window as any).pool as PoolState),
          ),
        );
      let [result, other] = await sample();
      for (
        let tries = 0;
        tries < 40 && JSON.stringify(result) !== JSON.stringify(other);
        tries++
      ) {
        await p.waitForTimeout(100);
        [result, other] = await sample();
      }
      assert.deepEqual(other, result);
      shots.push({ input, result });
      console.log("Shot", n + 1, result.phase, result.scores);
    }
    const result = await a.evaluate(() => (window as any).pool as PoolState);
    if (EIGHT) {
      assert.equal(result.mode, "eight");
      assert.equal(result.phase, "finished");
    } else {
      assert.equal(result.phase, "finished");
      assert.equal(
        result.scores.reduce((x, y) => x + y, 0),
        7,
      );
    }
    assert.deepEqual(errors, []);
    for (let i = 0; i < 2; i++) {
      await focus(i);
      await pages[i].screenshot({ path: join(root, `final-${i}.png`) });
    }
    await writeFile(
      join(root, "results.json"),
      JSON.stringify(
        {
          mode: EIGHT ? "eight" : "rotation",
          finished: result.phase === "finished",
          errors,
          shots,
          winner: result.winner,
          scores: result.scores,
          checks: [
            "two real Electron clients",
            "complete seven-ball match",
            "physical mouse aim",
            "keyboard fine aim",
            "windup before impulse",
            "legal ball-in-hand placement by clicking cloth",
            "identical authoritative snapshots after every shot",
            "winning result",
          ],
        },
        null,
        2,
      ),
    );
    console.log("Complete in-app pool match passed", root);
  } catch (e) {
    await writeFile(
      join(root, "failure-state.json"),
      JSON.stringify(
        await Promise.all(
          pages.map((p) =>
            p.evaluate(() => {
              let fiber = document.querySelector(".room3d") as any;
              fiber =
                fiber?.[
                  Object.keys(fiber).find((k) => k.startsWith("__reactFiber"))!
                ];
              for (let n = 0; fiber && n < 20; n++, fiber = fiber.return) {
                for (let h = fiber.memoizedState; h; h = h.next) {
                  const s = h.memoizedState?.current;
                  if (s?.pose && s?.models) {
                    const avatar = s.models.get(s.self)?.avatar;
                    return {
                      pose: s.pose,
                      route: s.route,
                      target: s.stanceTarget,
                      angle: s.poolAngle,
                      stroke: s.stroke({
                        ...s.data.pool,
                        shot: undefined,
                        aim: {
                          actor: s.self,
                          angle: s.poolAngle,
                          power: s.poolPower,
                        },
                      }),
                      errors: avatar?.handErrors,
                      aligned: avatar?.poolAligned,
                      pool: s.data.pool,
                      draw: s.drawPool,
                    };
                  }
                }
              }
              return null;
            }),
          ),
        ),
        null,
        2,
      ),
    );
    for (let i = 0; i < pages.length; i++)
      await pages[i]
        .screenshot({ path: join(root, `failure-${i}.png`) })
        .catch(() => {});
    throw e;
  } finally {
    for (const app of apps) await app.close().catch(() => {});
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
