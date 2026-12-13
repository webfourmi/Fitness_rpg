"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const build = require("../scripts/build-camp-pack.cjs");
const file = name => fs.readFileSync(path.resolve(__dirname,"..",name));
const context = {location:{href:"https://example.test/Fitness_rpg/service-worker.js"},URL,crypto};
for (const name of ["app-camp-manifest.js","app-camp-pack.js"]) vm.runInNewContext(file(name).toString(),context);
const pack = context.FitnessRpgCampPack;

test("le manifeste du camp correspond aux WebP déployés et à leurs empreintes",() => {
  assert.equal(file("app-camp-manifest.js").toString(),build());
  assert.match(pack.cache,/^fitness-rpg-camp-[0-9a-f]{20}$/);
  assert.equal(pack.paths.filter(k => k.startsWith("assets/camp/statues/")).length,80);
  assert.equal(pack.bytes,pack.paths.reduce((total,k) => total + file(k).length,0));
  for (const key of pack.paths) assert.equal(pack.find("https://example.test/Fitness_rpg/"+key),key);
  assert.equal(pack.find("https://example.test/assets/camp/camp.webp"),undefined);
});

test("une copie corrompue à taille identique, tronquée, HTML ou hors manifeste est refusée",async () => {
  const name = "assets/camp/camp.webp", data = file(name);
  const image = bytes => new Response(bytes,{headers:{"Content-Type":"image/webp"}});
  assert.equal(await pack.valid(name,image(data)),true);
  assert.equal(await pack.valid(name,new Response(data)),false);
  assert.equal(await pack.valid(name,image(data.subarray(1))),false);
  assert.equal(await pack.valid("autre",image(data)),false);
  data[42] ^= 1;
  assert.equal(await pack.valid(name,image(data)),false);
});

test("le socle contient chaque script et chaque feuille de style de la page",() => {
  const worker = file("service-worker.js").toString();
  const core = worker.split("const CORE_ASSETS = [")[1].split("];")[0];
  const html = file("index.html").toString();
  for (const [,url] of html.matchAll(/(?:src|href)="((?:\.\/)?[^"]+\.(?:js|css)\?v=[^"]+)"/g)) {
    assert.ok(core.includes('"./'+url.replace(/^\.\//,"")+'"'),url);
    assert.ok(file(url.split("?")[0]).length);
  }
  assert.ok(!core.includes("assets/camp/"));
});
