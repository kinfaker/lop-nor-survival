import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

async function read(path) {
  return readFile(new URL(`../${path}`, import.meta.url), "utf8");
}

const [html, css, js] = await Promise.all([
  read("index.html"),
  read("styles.css"),
  read("game.js"),
]);

assert.match(html, /穿越罗布泊/, "home page should include the game title");
assert.match(html, /help-dialog/, "help dialog should be present");
assert.match(html, /aria-live/, "state changes should be announced with aria-live");
assert.match(html, /styles\.css/, "index.html should load styles.css");
assert.match(html, /game\.js/, "index.html should load game.js");

const eventIds = [...js.matchAll(/id:\s*"event-/g)];
assert.ok(eventIds.length >= 30, `expected at least 30 random events, found ${eventIds.length}`);

const endingIds = [...js.matchAll(/id:\s*"ending-/g)];
assert.ok(endingIds.length >= 8, `expected at least 8 endings, found ${endingIds.length}`);

for (const required of [
  "lostRisk",
  "heatInjuryRisk",
  "saltCrustRisk",
  "mirageRisk",
  "localStorage",
  "重新开始",
  "本作不是现实求生指南",
]) {
  assert.match(js + html, new RegExp(required), `expected ${required} to be implemented`);
}

assert.match(css, /@media\s*\(max-width/, "mobile layout rules should be present");
