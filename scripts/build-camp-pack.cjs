"use strict";
const fs = require("node:fs");
const path = require("node:path");
const {createHash} = require("node:crypto");
const root = path.join(__dirname, "..");
const hash = data => createHash("sha256").update(data).digest("hex");

function build() {
  const files = ["assets/equipements/dragon_scales_arm.webp", "assets/equipements/tenue-dragon.webp"];
  for (const dir of ["camp","heros-campement","badges","familiers"]) {
    for (const name of fs.readdirSync(path.join(root,"assets",dir), {recursive:true})) {
      if (name.endsWith(".webp")) files.push("assets/"+dir+"/"+name.split(path.sep).join("/"));
    }
  }
  const lines = files.sort().map(file => {
    const data = fs.readFileSync(path.join(root,file));
    if (data.toString("ascii",8,12)!=="WEBP") throw Error(file);
    return "    "+JSON.stringify(file)+": "+JSON.stringify([data.length,hash(data)]);
  }).join(",\n");
  return `// Généré par node scripts/build-camp-pack.cjs. Octets et SHA-256.
globalThis.FitnessRpgCampManifest = {
  cache: "fitness-rpg-camp-${hash(lines).slice(0,20)}",
  files: {
${lines}
  }
};
`;
}
module.exports = build;
if (require.main===module) fs.writeFileSync(path.join(root,"app-camp-manifest.js"),build());
