// « J'ai envie de… » : comprend quelques mots, propose les vraies recettes correspondantes.
// Tout se passe sur l'appareil, sans IA. Principes :
// - l'envie est servie telle quelle ; plus léger ou moins cher seulement si c'est demandé ;
// - une recette infaisable avec le matériel n'est jamais proposée ;
// - un mot non reconnu est dit, pas deviné.
import { RECIPES, agrees } from '../data/recipes.js';
import { fit } from '../data/gear.js';
import { ING, parts, resolve } from '../data/ingredients.js';
import { recipeNut } from './intake.js';
import { traits, inCat } from './library.js';
import { pantryMatch } from './pantry.js';
import { ASIAN } from '../data/cuisines.js';
import { priceOf } from './shopping.js';
import { seeded } from './dates.js';

const plain = (s) => ` ${String(s || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9€]+/g, ' ').trim()} `;
const ids = (...l) => (r) => l.includes(r.id);
const tag = (...l) => (r) => r.tags.some((t) => l.includes(t));
const kind = (...l) => (r) => l.some((k) => r.kind.includes(k));
const uses = (...l) => (r) => parts(r).some((p) => l.includes(p.id));
const from = (...l) => (r) => l.includes(r.cuisine);
const cat = (k) => (r) => inCat(r).includes(k);
export { pantryMatch };
const PASTA = ['pates', 'pates-completes', 'petites-pates'];

// [libellé, mots reconnus, recettes concernées, plat précis (true) ou humeur (false)]
const TASTES = [
  ['cookies', /\b(cookies?|biscuits?)\b/, ids('cookies-chocolat', 'cookie-mug'), true],
  ['chocolat chaud', /\bchocolats? chauds?\b/, ids('chocolat-chaud'), true],
  ['brownie', /\bbrownies?\b/, ids('brownie'), true],
  ['fondant', /\b(fondants?|coulants?|moelleux|mi cuits?)\b/, ids('fondants-coulants', 'gateau-chocolat', 'brownie', 'cookie-mug'), true],
  ['gâteau', /\b(gateaux?|cakes?|patisseries?|anniversaire|banana bread)\b/, ids('gateau-chocolat', 'brownie', 'fondants-coulants', 'banana-bread', 'mug-cake'), true],
  ['crêpes', /\bcrepes?\b/, ids('crepes'), true],
  ['pancakes', /\bpancakes?\b/, ids('pancakes-banane', 'pancakes-proteines'), true],
  ['tiramisu', /\btiramisus?\b/, ids('tiramisu'), true],
  ['cheesecake', /\bcheese ?cakes?\b/, ids('cheesecake-skyr'), true],
  ['smoothie', /\bsmoothies?\b/, ids('smoothie-skyr'), true],
  ['muffins', /\bmuffins?\b/, ids('muffins-banane-choco', 'muffins-oeufs'), true],
  ['crème dessert', /\bcremes? (dessert|au chocolat)\b/, ids('creme-dessert-choco'), true],
  ['pain perdu', /\bpain perdu\b/, ids('pain-perdu'), true],
  ['riz au lait', /\briz au lait\b/, ids('riz-au-lait'), true],
  ['crumble', /\bcrumbles?\b/, ids('crumble-poele', 'crumble-fruits'), true],
  ['mousse', /\bmousses?\b/, ids('mousse-chocolat', 'mousse-cacao', 'mousse-yaourt-choco'), true],
  ['salade César', /\bcesar\b/, ids('salade-cesar', 'wrap-cesar'), true],
  ['kebab', /\b(kebabs?|kebap|doner|durum)\b/, ids('salade-kebab', 'wrap-kebab'), true],
  ['Big Mac', /\bbig ?macs?\b/, ids('burger-bigmac', 'salade-bigmac'), true],
  ['salade', /\bsalades? (composees?|repas)\b|\bsalades?\b(?! (verte|de fruits))/, cat('salades'), true],
  ['burger', /\b(burgers?|hamburgers?|cheeseburgers?|fast food)\b/, ids('burger-maison', 'burger-pd', 'burger-poulet', 'burger-bigmac'), true],
  ['pizza', /\bpizzas?\b/, ids('pizza-maison', 'pizza-tortilla'), true],
  ['croque', /\b(croques?|croque (monsieur|madame)|toasts?|sandwich(es|s)?|paninis?)\b/, ids('croque-monsieur', 'sandwich-poulet-mozza', 'wrap-dinde', 'tartines-oeufs', 'toast-avocat-oeuf'), true],
  ['carbonara', /\bcarbonara\b/, ids('pates-carbonara'), true],
  ['bolognaise', /\b(bolognaise|bolo|bolognese)\b/, ids('pates-bolognaise'), true],
  ['macaroni au fromage', /\b(mac and cheese|mac n cheese|mac cheese|macaronis?)\b/, ids('mac-cheese'), true],
  ['gnocchis', /\bgnocchis?\b/, ids('gnocchis-poeles', 'gnocchis-pd'), true],
  ['quiche', /\b(quiches?|tartes? salees?)\b/, ids('quiche-legumes', 'quiche-lardons'), true],
  ['lasagnes', /\blasagnes?\b/, ids('lasagnes-maison', 'lasagnes-epinards-ricotta'), true],
  ['parmentier', /\b(parmentiers?|hachis)\b/, ids('hachis-parmentier', 'parmentier-lentilles', 'parmentier-poisson', 'parmentier-pd'), true],
  ['couscous', /\b(couscous|semoule)\b/, ids('couscous-legumes'), true],
  ['omelette', /\bomelettes?\b/, ids('omelette-legumes-fromage', 'tortilla-espagnole'), true],
  ['poisson pané', /\bpoissons? panee?s?\b/, ids('poisson-pane'), true],
  ['poisson', /\bpoissons?\b/, uses('thon', 'maquereaux', 'sardines', 'poisson-blanc', 'saumon-cru'), true],
  ['ramen', /\bramens?\b/, ids('ramen-miso', 'ramen-poulet', 'tantanmen'), true],
  ['gyozas', /\b(gyozas?|raviolis? japonais)\b/, ids('gyozas-maison', 'gyozas-poulet'), true],
  ['mandu', /\b(mandus?|raviolis? coreens?)\b/, ids('mandu'), true],
  ['raviolis', /\b(raviolis?|jiaozi|dim sums?)\b/, ids('raviolis-chinois', 'mandu', 'gyozas-maison', 'gyozas-poulet'), true],
  ['pad thaï', /\bpad thai\b/, ids('pad-thai'), true],
  ['bo bun', /\bbo ?buns?\b/, ids('bo-bun'), true],
  ['pho', /\bpho\b/, ids('soupe-pho'), true],
  ['rouleaux de printemps', /\brouleaux? (de )?printemps\b/, ids('rouleaux-printemps'), true],
  ['poke', /\bpokes?\b/, ids('poke-saumon'), true],
  ['aigre-doux', /\baigres? doux\b/, ids('poulet-aigre-doux'), true],
  ['riz cantonais', /\b(riz )?cantonais\b/, ids('riz-cantonais'), true],
  ['kung pao', /\bkung pao\b/, ids('kung-pao'), true],
  ['onigiri', /\bonigiris?\b/, ids('onigiri-thon', 'onigiri-saumon'), true],
  ['bibimbap', /\bbibimbaps?\b/, ids('bibimbap', 'bibimbap-boeuf'), true],
  ['poulet frit', /\b((korean )?fried chicken|karaage|dakgangjeong|yangnyeom)\b/, ids('poulet-frit-coreen', 'karaage', 'dakgangjeong', 'poulet-soja-ail'), true],
  ['katsu', /\b(chicken katsu|katsu|tonkatsu)\b/, ids('katsu-poulet', 'korokke-pd'), true],
  ['teriyaki', /\bteriyaki\b/, ids('donburi-teriyaki', 'saumon-teriyaki'), true],
  ['plat coréen', /\b(bulgogi|japchae|tteokbokki|kimbap|jjajangmyeon|dakgalbi|jjimdak)\b/, (r) => ['bulgogi', 'japchae', 'tteokbokki', 'kimbap', 'jjajangmyeon', 'dakgalbi', 'jjimdak'].includes(r.id), true],
  ['cuisine coréenne', /\b(coreen(ne)?s?|coree|korean)\b/, from('coree'), true],
  ['patate douce', /\b(patates? douces?|sweet potato)\b/, uses('patate-douce-crue'), true],
  ['okonomiyaki', /\bokonomiyakis?\b/, ids('okonomiyaki'), true],
  ['donburi', /\b(donburis?|oyakodon|tamagodon|gyudon)\b/, ids('oyakodon', 'tamagodon', 'donburi-teriyaki', 'gyudon'), true],
  ['curry japonais', /\bcurrys? japonais\b/, ids('curry-japonais', 'curry-japonais-poulet', 'udon-curry'), true],
  ['cuisine japonaise', /\b(japonaise?s?|japon)\b/, from('japon'), true],
  ['cuisine chinoise', /\b(chinoise?s?|chine)\b/, from('chine'), true],
  ['cuisine thaïlandaise', /\b(thaie?s?|thailandaise?s?|thailande)\b/, from('thailande'), true],
  ['cuisine vietnamienne', /\b(vietnamienne?s?|vietnam)\b/, from('vietnam'), true],
  ['cuisine asiatique', /\b(asiatiques?|asie|wok)\b/, from(...ASIAN), true],
  ['cuisine méditerranéenne', /\b(mediterraneenne?s?|grecque?s?|italienne?s?|espagnole?s?)\b/, cat('mediterranee'), true],
  ['nouilles', /\b(nouilles?|udons?|yakisoba|noodles?)\b/, (r) => traits(r).noodle, true],
  ['croquettes', /\bcroquettes?\b/, ids('croquettes-pdt'), true],
  ['pâtes', /\b(pates?|spaghettis?|penne|tagliatelles?|coquillettes?)\b/, uses(...PASTA), true],
  ['frites et potatoes', /\b(frites?|potatoes|patates? rotie?s?)\b/, ids('potatoes-lardons', 'pd-loaded', 'burger-pd'), true],
  ['poulet croustillant', /\b(nuggets?|poulet (frit|pane|croustillant)|tenders?|panee?s?)\b/, ids('poulet-croustillant', 'salade-poulet-croustillant', 'wrap-crispy', 'burger-poulet', 'katsu-poulet', 'karaage', 'poulet-frit-coreen', 'dakgangjeong', 'poulet-soja-ail'), true],
  ['tex-mex', /\b(tacos?|quesadillas?|fajitas?|burritos?|mexicaine?|tex mex|wraps?|chili)\b/, ids('tacos-poulet', 'quesadillas', 'wrap-boeuf-cheddar', 'salade-tacos', 'wrap-dinde', 'wrap-chaud-poulet', 'wrap-crispy', 'wrap-cesar', 'wrap-kebab', 'wrap-thon-oeuf', 'tacos-pd', 'pd-boeuf-epice'), true],
  ['curry', /\b(curry|currys|indiene?|dhal|dahl|epicee?)\b/, ids('curry-pois-chiches', 'dhal-lentilles', 'curry-rouge-coco', 'curry-japonais', 'curry-japonais-poulet', 'udon-curry', 'curry-pd-coco', 'poulet-curry-coco', 'curry-rouge-poulet', 'curry-vert'), true],
  ['soupe', /\b(soupes?|veloutes?|potages?|minestrone)\b/, ids('veloute-carotte', 'minestrone', 'ramen-miso', 'ramen-poulet', 'soupe-miso-complete', 'tantanmen', 'kimchi-jjigae', 'veloute-pd-crevettes', 'soupe-pho'), true],
  ['risotto', /\brisottos?\b/, ids('risotto-champignons'), true],
  ['gratin', /\b(gratins?|gratinee?s?)\b/, ids('gratin-pates', 'mac-cheese', 'potatoes-lardons', 'gratin-courgettes-pdt', 'gratin-thon-pdt', 'gratin-pdt-jambon', 'pdt-farcies', 'haricots-blancs-gratines', 'gratin-pd-poulet', 'pd-farcies-poulet', 'moussaka-pd', 'gratin-pdt-poulet', 'lasagnes-maison', 'hachis-parmentier'), true],
  ['chocolat', /\b(chocolats?|chocolatee?s?|choco|cacao)\b/, uses('chocolat', 'cacao'), true],
  ['fromage', /\b(fromages?|fromagere?s?|cheesy|cheddar)\b/, uses('cheddar', 'emmental', 'mozzarella', 'parmesan', 'ricotta', 'feta'), true],
  ['viande', /\bviandes?\b/, (r) => uses(...MEATS)(r), true],
  ['dessert', /\b(desserts?|sucree?s?|douceurs?)\b/, kind('dessert'), false],
  ['goûter', /\b(gouters?|gouter|collations?|encas|snacks?|grignoter)\b/, kind('snack', 'dessert'), false],
  ['petit-déjeuner', /\b(petits? dej(euner)?s?|brunchs?)\b/, kind('breakfast'), false],
  ['salé', /\b(salee?s?|diners?|dejeuners?|repas)\b/, kind('meal'), false],
  ['réconfortant', /\b(reconfort\w*|doudou|cocooning|rechauff\w*|cremeux|cremeuse|consol\w*|gourmande?s?|plaisir)\b/, tag('réconfort', 'plaisir'), false],
  ['frais', /\b(frais|fraiche|froide?)\b/, tag('sans cuisson', 'se mange froid'), false],
];
const BEEF = ['steak-hache', 'steak-hache-5', 'boeuf-rumsteck']; const PORK = ['lardons', 'jambon', 'porc-filet']; const BIRD = ['dinde', 'dinde-hachee', 'poulet', 'poulet-cuit', 'poulet-cuisse', 'blanc-dinde'];
const MEATS = [...BEEF, ...PORK, ...BIRD];
const FAMILY = {
  viande: MEATS, porc: PORK, boeuf: BEEF, volaille: BIRD, poisson: ['thon', 'maquereaux', 'sardines', 'poisson-blanc', 'saumon-cru', 'dashi', 'worcestershire', 'kimchi', 'nuoc-mam', 'sauce-huitre', 'pate-curry', 'pate-curry-verte'],
  fromage: ['mascarpone', 'feta', 'cheddar', 'emmental', 'mozzarella', 'parmesan', 'ricotta', 'fromage-frais', 'cottage'], chocolat: ['chocolat', 'cacao'], pate: [...PASTA, 'lasagnes'], riz: ['riz', 'riz-arborio'], oeuf: ['oeuf'],
  lait: ['skyr', 'mascarpone', 'pesto', 'petit-beurre', 'lait', 'creme', 'creme-7', 'feta', 'yaourt-grec', 'beurre', 'fromage-blanc', 'cheddar', 'emmental', 'mozzarella', 'parmesan', 'ricotta', 'fromage-frais', 'cottage', 'yaourt', 'chocolat'],
  gluten: ['pita', 'granola', 'boudoirs', 'petit-beurre', 'sauce-huitre', 'pain-graines', 'worcestershire', 'farine', 'pain', 'pain-complet', 'pain-burger', 'tortilla', 'chapelure', 'panko', 'tteok', 'pate-haricot-noir', 'gnocchis', 'avoine', 'semoule', 'lasagnes', 'pate-brisee', 'nouilles', 'udon', 'curry-japonais', 'gochujang', 'miso', 'sauce-soja', ...PASTA],
};
FAMILY.lactose = FAMILY.lait; FAMILY.beuf = FAMILY.boeuf;
const FILL = new Set(('j ai je envie envies d de du des un une le la les l au aux a et ou en avec sans pas mais que qui quoi quelque chose truc trucs veux voudrais voudrai aimerais manger mange mangerais faire cuisiner cuisine recette recettes plat plats bon bonne bons bonnes petit petite gros grosse grand tres trop vraiment bien ce cette cet soir midi matin aujourd hui demain maintenant pour moi nous on mon ma mes personne personnes min mn minute minutes h heure heures euro euros € budget moins plus rapide rapidement vite express flemme cher pas chere economique leger legere legers light healthy sain saine nouveau nouvelle nouveaux nouvelles decouvrir decouverte tester essayer changer change different differente surprise idee idees maison fait faite facile simple quand meme deux trois quatre cinq six invites amis placard placards frigo reste restes chaud chaude s il te plait stp').split(' '));
const NUM = { deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6 };
const one = (w) => w.replace(/[sx]$/, '');

export function understand(text) {
  const full = plain(text); const no = []; let rest = full;
  // « sans fromage ni œufs » : on écarte, on ne cherche pas
  rest = rest.replace(/ (?:sans|pas de|pas d|ni) ((?:de |d |du |la |le |les )?)([a-z]+)(?=((?: (?:ni|ou|et) (?:de |d )?[a-z]+)?) )/g, (all, art, w) => {
    const list = FAMILY[one(w)] || [resolve(w)].filter(Boolean); if (!list.length) return all;
    no.push({ said: w, ids: list }); return ' ';
  });
  const time = rest.match(/\b(\d{1,3}) (?:min|mn|minutes?)\b/); const hour = /\b(1 h|1 heure|une heure)\b/.test(rest);
  const euro = rest.match(/\b(\d{1,3})(?: ?(?:€|euros?))/); const ppl = rest.match(/ pour (\d{1,2}|deux|trois|quatre|cinq|six)\b(?! (?:€|euro|min|mn))/) || rest.match(/\b(\d{1,2}|deux|trois|quatre|cinq|six) personnes?\b/);
  const out = {
    text: String(text || '').trim(), dishes: [], moods: [], foods: [], no, unknown: [],
    time: time ? Number(time[1]) : hour ? 60 : /\b(vite|rapide\w*|express|flemme)\b/.test(rest) ? 15 : null,
    budget: euro ? Number(euro[1]) : null, people: ppl ? Math.min(12, NUM[ppl[1]] || Number(ppl[1])) || null : null,
    cheap: /\b(pas cher\w*|economique|petit budget)\b/.test(rest), light: /\b(leger\w*|light|healthy|sain|saine)\b/.test(rest),
    fresh: /\b(decouv\w+|nouve\w+|tester|essayer|different\w*|surprise|changer|change)\b/.test(rest),
  };
  let left = rest;
  for (const [label, rx, test, dish] of TASTES) {
    if (!rx.test(left)) continue;
    (dish ? out.dishes : out.moods).push({ label, test }); left = left.replace(new RegExp(rx.source, 'g'), ' ');
  }
  // Ingrédients : de l'expression la plus longue au mot seul
  const w = left.trim().split(/\s+/).filter(Boolean);
  for (let i = 0; i < w.length; i++) {
    let hit = null; let n = Math.min(3, w.length - i);
    for (; n; n--) { const t = w.slice(i, i + n); if (n === 1 && FILL.has(t[0])) break; const id = !FILL.has(t[0]) && resolve(t.join(' ')); const list = (n === 1 && FAMILY[one(t[0])]) || (id && [id]); if (list) { hit = { label: list.length === 1 ? ING[list[0]].n.toLowerCase() : t.join(' '), test: uses(...list) }; break; } }
    if (hit) { out.foods.push(hit); i += n - 1; } else if (!FILL.has(w[i]) && !/^\d+$/.test(w[i])) out.unknown.push(w[i]);
  }
  return out;
}

// Un gâteau ou un dessert se fait en entier ; un plat s'ajuste au nombre de personnes
export const portionsFor = (r, people) => (r.solo === false || !r.kind.includes('meal') ? r.servings * Math.ceil(people / r.servings) : people);

// opts : { profile, cx, people, time, budget, have, known }
export function search(u, { profile, cx, people = 1, time = null, budget = null, have = false, known = new Set() }) {
  const wants = [...u.dishes, ...u.foods]; const seek = wants.length || u.moods.length; const limit = time || u.time; const cap = budget ?? u.budget; const n = u.people || people;
  // Sans plat précis, les recettes plaisir d'abord : on ne remplace pas un dessert par sa version légère
  const treat = (r) => (u.light ? 0 : (r.tags.includes('plaisir') ? 2 : 0) + (u.moods.some((m) => m.label === 'réconfortant') && r.tags.includes('réconfort') ? 2 : 0));
  const turn = seeded(`envie-${cx.today}`); // l'ordre des découvertes change chaque jour
  const words = plain(u.text).trim().split(' ').filter((x) => x.length > 3 && !FILL.has(x)); const blocked = []; const all = [];
  for (const r of RECIPES) {
    if (!agrees(r, profile) || u.no.some((g) => uses(...g.ids)(r))) continue;
    if (u.moods.length && !u.moods.every((m) => m.test(r))) continue;
    const hits = wants.filter((x) => x.test(r)).length; if (wants.length && !hits) continue;
    if (!seek && !u.light && !u.fresh && !u.cheap && !u.time && !have && !r.tags.includes('plaisir')) continue;
    const f = fit(r, profile.kitchen); if (!f.ok) { if (wants.length && hits === wants.length) blocked.push(r); continue; }
    // La variante la plus rapide si le temps est compté, sinon la première
    const can = limit ? f.can.filter((v) => (v.time || r.time) <= limit) : f.can; if (!can.length) continue;
    const p = portionsFor(r, n); const m = pantryMatch(r, cx.pantry, p); let cost = 0; let unknown = 0;
    for (const x of m.missing) { const pr = priceOf(x.key, cx.store, cx); if (pr) cost += (pr.per * x.q * p) / r.servings; else unknown++; }
    if (cap != null && cost > cap) continue;
    const name = plain(r.name); const kcal = recipeNut(r.id).kcal;
    all.push({ r, v: can[0], time: can[0].time || r.time, p, ...m, cost, unknown, kcal, isNew: !known.has(r.id), score: hits * 10 + words.filter((x) => name.includes(one(x))).length * 3 + (wants.length ? 0 : treat(r)), mix: turn() });
  }
  const full = wants.length ? all.filter((x) => wants.every((w) => w.test(x.r))) : all;
  let list = full.length ? full : all; const near = wants.length > 1 && !full.length && all.length > 0;
  if (u.fresh && list.some((x) => x.isNew)) list = list.filter((x) => x.isNew);
  if (have) list = list.filter((x) => x.missing.length <= 2);
  const stocked = Object.keys(cx.pantry).length > 0;
  list.sort((a, b) => (have ? a.missing.length - b.missing.length : 0) || b.score - a.score || (u.light ? a.kcal - b.kcal : 0) || (u.cheap ? (a.unknown - b.unknown) || a.cost - b.cost : 0) || (stocked ? a.missing.length - b.missing.length : 0) || (u.fresh ? a.mix - b.mix : 0) || a.time - b.time);
  return { list, near, blocked, stocked };
}
