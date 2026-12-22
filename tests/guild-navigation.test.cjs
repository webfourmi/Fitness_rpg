"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const html = read("index.html");
const nav = html.match(/<nav\s+id="mobilePrimaryNav"[\s\S]*?<\/nav>/)[0];
const more = html.match(/<div class="mobile-more-grid">[\s\S]*?<\/div>/)[0];
const values = (source, attr) => Array.from(source.matchAll(new RegExp(attr + '="([^"]+)"', "g")), m => m[1]);

test("Guilde • barre, menu Plus et commandes PWA conservés", () => {
  assert.deepEqual(values(nav, "data-mobile-destination"), ["training", "exercises", "programs", "planning"]);
  assert.match(nav, /aria-controls="mobileMorePanel"/);
  assert.deepEqual(values(more, "data-mobile-destination").sort(),
    ["backup", "badges", "camp", "coach", "familiars", "goal", "hero-menu", "journal", "music", "progression", "statistics", "weight"]);
  assert.deepEqual(values(more, "data-pwa-action").sort(), ["check-update", "show-install"]);
  const buttons = (nav + more).match(/<button\b[\s\S]*?<\/button>/g);
  assert.equal(buttons.length, 19);
  for (const button of buttons) {
    assert.match(button, /<svg [^>]*aria-hidden="true"/);
    assert.match(button, /<(small|span)>[^<]+<\/\1>/);
  }
});

test("Guilde • identifiants uniques et accès au profil et aux deux modes", () => {
  const ids = values(html, "\\bid");
  assert.equal(ids.length, new Set(ids).size);
  assert.ok(values(html, "data-mobile-destination").includes("sport-settings"));
  const render = read("app-render.js");
  for (const mode of ["standard", "personalized"]) assert.ok(render.includes('action("' + mode + '"'));
  assert.match(html, /id="planningToday"[\s\S]*id="planningOptional"[\s\S]*id="planningDayTabs"/);
});
