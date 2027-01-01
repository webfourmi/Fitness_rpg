const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const window = { FitnessRpgState: { getSportProfile: () => ({}) } };
const document = { readyState: "loading", addEventListener() {}, querySelector: () => null };
const context = vm.createContext({ window, document, console });
const load = file => vm.runInContext(read(file), context, { filename: file });
for (const file of ["app-config.js", "app-data.js", "app-dragon-exercises.js", "app-dragon-program.js",
  "app-program-forge-exercises.js", "app-program-forge.js", "app-program-champion-arenes.js",
  "app-phenix-exercises.js", "app-program-phenix.js", "app-exercise-adaptation.js", "app-render.js", "app-exercises.js"]) load(file);
const data = window.FitnessRpgData;
const exercises = window.FitnessRpgExercises;
const original = JSON.stringify(data);
const originalCards = data.exercises.map(exercise => exercises.exerciseCardHtml(exercise));
load("app-exercise-guide.js");
const guide = window.FitnessRpgExerciseGuide;

test("156 fiches uniques, structurées, avec position, mouvement, respiration, sécurité et comptage", () => {
  assert.equal(data.exercises.length, 156);
  assert.equal(new Set(data.exercises.map(e => e.id)).size, 156);
  for (const e of data.exercises) {
    const g = guide.getGuide(e);
    assert.ok(g, e.id);
    for (const field of ["position", "breath", "avoid", "count"]) assert.ok(g[field]?.trim(), e.id + ":" + field);
    assert.ok(g.steps.length >= 1 && g.steps.every(s => s.trim()), e.id);
  }
  assert.equal(guide.getGuide({id:"__proto__"}), null);
  assert.equal(JSON.stringify(data), original);
});

test("aucune image, référence, cible ou action de validation n'est changée sur les 156 cartes", () => {
  for (const [i,e] of data.exercises.entries()) {
    const before = originalCards[i];
    const after = exercises.exerciseCardHtml(e);
    const extract = (s, regex) => s.match(regex)?.[0];
    assert.equal(extract(after, /<img[^>]+>/), extract(before, /<img[^>]+>/), e.id);
    assert.equal(extract(after, /<input class="exercise-amount-input"[^>]+>/), extract(before, /<input class="exercise-amount-input"[^>]+>/));
    assert.equal(extract(after, /<button class="primary-btn validate-exercise-btn"[^>]+>/), extract(before, /<button class="primary-btn validate-exercise-btn"[^>]+>/));
    assert.match(after, /Comment faire \?/);
  }
});

test("séance personnalisée et standard transmettent la cible réelle ainsi que la consigne spécifique", () => {
  const cue = "Répartis la dose en deux parts égales, une par côté.";
  const item = { exerciseId: "phenix_bulgarian_squat", amount: 16, unit: "répétitions", cue };
  const html = exercises.programExerciseCardHtml(item, 0);
  assert.match(html, /<strong>16<\/strong>/);
  assert.match(html, /data-guide-target="16 répétitions"/);
  assert.match(html, /data-guide-unit="répétitions"/);
  assert.ok(html.includes(cue));
  let shown;
  const previous = window.FitnessRpgRender.showModal;
  window.FitnessRpgRender.showModal = options => { shown = options; };
  try {
    exercises.openExerciseDetails(item.exerciseId, { target: "16 répétitions", unit:item.unit, cue });
    assert.equal(shown.sections[0].text, "16 répétitions");
    assert.equal(shown.sections[1].text, cue);
    assert.ok(shown.sections.some(s => s.title === "Position de départ"));
    assert.ok(shown.sections.some(s => s.title === "Variantes"));
    assert.ok(!shown.sections.some(s => s.title === "Objectif proposé dans la bibliothèque"));
    exercises.openExerciseDetails("dead_bug_simplified");
    assert.ok(shown.sections.find(s => s.title === "Comment faire ?").steps.length >= 2);
    assert.ok(shown.sections.find(s => s.title === "Objectif proposé dans la bibliothèque"));
    exercises.openExerciseDetails("mountain_climber_slow",{target:"12 répétitions",unit:"répétitions"});
    assert.match(shown.sections.find(s=>s.title==="Comment compter ?").text,/répétition/);
    exercises.openExerciseDetails("dragon_knee_clap",{target:"30 sec",unit:"sec"});
    assert.match(shown.sections.find(s=>s.title==="Comment compter ?").text,/durée/);
  } finally { window.FitnessRpgRender.showModal = previous; }
});

test("dialogue structuré : numérotation des étapes et échappement des données", () => {
  const render = window.FitnessRpgRender;
  const nodes = { "#rpgModalIcon": {}, "#rpgModalTitle": {}, "#rpgModalMessage": {}, "#rpgModalActions": {}, "#rpgModalOkButton": { focus(){} } };
  const old = render.ensureModal;
  render.ensureModal = () => ({ querySelector: selector => nodes[selector], classList:{remove(){}}, setAttribute(){} });
  try {
    render.showModal({sections:[{title:"Départ",text:"<script>alert(1)</script>"},{title:"Mouvement",steps:["A","B"]},{title:"Original",text:"X",collapsed:true}]});
    const html = nodes["#rpgModalMessage"].innerHTML;
    assert.ok(html.includes("&lt;script&gt;"));
    assert.ok(!html.includes("<script>"));
    assert.match(html, /<ol><li>A<\/li><li>B<\/li><\/ol>/);
    assert.match(html, /<details>/);
    render.showModal({message:["Ancien dialogue"]});
    assert.equal(nodes["#rpgModalMessage"].innerHTML, "<p>Ancien dialogue</p>");
  } finally { render.ensureModal = old; }
});

test("guide chargé par la PWA et pré-caché hors ligne", () => {
  const version = JSON.parse(read("version.json")).version;
  assert.ok(read("index.html").includes(`app-exercise-guide.js?v=${version}`));
  assert.ok(read("service-worker.js").includes(`app-exercise-guide.js?v=${version}`));
});
