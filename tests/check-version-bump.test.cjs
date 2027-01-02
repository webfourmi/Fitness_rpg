'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync, spawnSync} = require('node:child_process');
const script = path.join(__dirname,'../scripts/check-version-bump.cjs');

test('version guard excludes only root .gitignore maintenance, still enforces runtime release bumps', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'fitness-version-'));
  try {
    const git = (...args) => execFileSync('git',args,{cwd:tmp,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
    const write = (file,contents) => fs.writeFileSync(path.join(tmp,file),contents);
    git('init','-q');git('config','user.name','Test');git('config','user.email','test@example.invalid');
    fs.mkdirSync(path.join(tmp,'scripts'));fs.copyFileSync(script,path.join(tmp,'scripts/check-version-bump.cjs'));
    write('app-config.js','assetVersion: "1.0.0"\n');write('app.js','// app\n');write('.gitignore','node_modules/\n');
    git('add','.');git('commit','-qm','base');const base=git('rev-parse','HEAD');
    const commit = (name) => {git('add','.');git('commit','-qm',name);};
    const check = () => spawnSync(process.execPath,['scripts/check-version-bump.cjs',base],{cwd:tmp,encoding:'utf8'});
    write('.gitignore','node_modules/\n.env\n');commit('ignore maintenance');assert.equal(check().status,0);
    write('app.js','// application update\n');commit('app change');assert.equal(check().status,1);
    write('app-config.js','assetVersion: "1.0.1"\n');commit('version increment');assert.equal(check().status,0);
  } finally {fs.rmSync(tmp,{recursive:true,force:true});}
});
