// Exécuter avec Node depuis la racine. Génère la matrice sur stdout sans écrire de sauvegarde.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const window = { addEventListener() {} };
const context = vm.createContext({ window, document: { addEventListener() {} }, console, structuredClone });
for (const name of ['config','data','dragon-exercises','dragon-program','program-forge-exercises',
  'program-forge','program-champion-arenes','state','camp','programs','progress','render']) {
  vm.runInContext(fs.readFileSync('app-'+name+'.js','utf8'), context);
}
const {FitnessRpgData:data, FitnessRpgCamp:camp, FitnessRpgPrograms:programs} = window;
const keys = new Set();
const rows = [];
for (const programId of Object.keys(data.programDetails)) {
  const end = camp.programTrophyHtml(programId).match(/<strong>([^<]+)/)?.[1];
  for (const boss of programs.getProgramBosses(programId)) {
    const weekNumber = +(boss.week || boss.weekNumber || 1);
    const key = JSON.stringify(['boss',programId,weekNumber]);
    assert(!keys.has(key),key);
    keys.add(key);
    const week = programs.getProgramWeek(programId,weekNumber);
    assert.equal(week.week,weekNumber);
    const badge = data.badges.find(b=>b.id===boss.badgeId);
    const image = badge && window.FitnessRpgRender.getBadgeImagePath(badge);
    const trophy = camp.getTrophyForVictory({type:'program-boss',programId,weekNumber,badgeId:boss.badgeId});
    const award = trophy && trophy.name!==end ? trophy.name : '—';
    const choices = programId==='tour-mage' && weekNumber===4 ? 'Diadème / finition / œuf' : 'À définir';
    rows.push([programId,weekNumber,boss.title,week.days.filter(d=>!d.optional).length,
      boss.badgeId||'—', !boss.badgeId ? 'Sans badge' : image && fs.existsSync(image) ? image.split('/').pop() : 'À vérifier',award,end||'—', choices]);
  }
}
assert(keys.has('["boss","tour-mage",4]'));
const legacy = { startedOn:'2026-01-01', gold:120, claims:{}, owned:['weight-traveler'],
  equipped:{broche:'weight-traveler'}, months:{},protectedThrough:null,restedSinceWorkout:false,lastFreeze:null };
assert(camp.hasValidSave(legacy));
assert(!camp.hasValidSave({...legacy,equipped:{feet:'weight-traveler'}}));
assert(!camp.hasValidSave({...legacy,owned:['unknown']}));
console.log('# Campement • Matrice des droits V7.2.0\n');
console.log(rows.length+' boss. La clé de victoire associe boss, programme et semaine. Les essentielles sont comptées dans les jours configurés. La colonne fin désigne le trophée de campagne, jamais un paiement par semaine. Les ceintures du Dragon restent des gains additionnels. Visuel indique la présence du fichier du badge, sans préjuger de son rendu. Les offres hors pilote restent à définir.\n');
console.log('| Programme | Sem. | Boss | Essentielles | Badge | Visuel | Gain du boss | Fin | Offre pilote |\n|---|---|---|---|---|---|---|---|---|');
for(const row of rows) console.log('| '+row.join(' | ')+' |');
