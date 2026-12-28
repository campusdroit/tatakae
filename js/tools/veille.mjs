// Outil de la veille recettes (Armin, dans le cloud, avec Node). L'app ne le charge jamais.
//   node js/tools/veille.mjs etat [AAAA-MM-JJ]       où on en est, ce qui est permis, produits et motifs connus
//   node js/tools/veille.mjs verifier lot.json       contrôle un lot sans rien écrire
//   node js/tools/veille.mjs publier lot.json        contrôle, puis écrit veille/recettes.json (aucun envoi)
// Format du lot et règles : js/core/found.js (publish, shape, check).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as F from '../core/found.js';
import { ARTS } from '../art/plates.js';
import { ING } from '../data/ingredients.js';
import { RECIPES } from '../data/recipes.js';

const file = fileURLToPath(new URL('../../veille/recettes.json', import.meta.url));
const feed = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : F.emptyFeed();
const [cmd, arg] = process.argv.slice(2); const out = (x) => console.log(typeof x === 'string' ? x : JSON.stringify(x));
if (cmd === 'etat') {
  const date = arg || new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  out({ date, passage: F.turn(feed, date), dernier: F.lastRun(feed)?.date || null, enAttente: feed.recipes.map((r) => [r.id, r.name]), liensIncomplets: feed.links.filter((l) => l.status === 'missing').map((l) => [l.id, l.url, l.need]), recherchesRecentes: feed.runs.slice(-6).flatMap((r) => r.queries), videosVues: Object.keys(feed.seen).slice(-150), catalogue: RECIPES.length });
  out(`Produits connus : ${Object.values(ING).map((d) => d.n).join(', ')}`); out(`Motifs (art.i) : ${ARTS.motifs.join(', ')}. Contenants (art.v) : ${ARTS.vessels.join(', ')}`);
} else if (cmd === 'verifier' || cmd === 'publier') {
  const lot = JSON.parse(readFileSync(arg, 'utf8')); const round = (n) => Object.fromEntries(['kcal', 'prot', 'carb', 'fat', 'fib'].map((k) => [k, Math.round(n[k])]));
  for (const r of lot.recipes || []) { const c = F.check(r, feed.recipes); out({ id: r.id, parPortion: c.nut ? round(c.nut) : null, erreurs: c.errors, attention: c.warnings }); }
  const res = F.publish(feed, lot); if (res.errors.length) { out({ REFUSE: res.errors }); process.exit(1); }
  if (cmd === 'publier') { mkdirSync(new URL('../../veille/', import.meta.url), { recursive: true }); writeFileSync(file, `${JSON.stringify(res.feed, null, 1)}\n`); out('ECRIT : veille/recettes.json'); } else out('CORRECT, rien écrit');
} else { out('Commandes : etat, verifier, publier'); process.exit(1); }
