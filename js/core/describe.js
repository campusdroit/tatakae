// « J'ai mangé du riz avec du poulet et un peu de mozzarella » → liste d'ingrédients À VÉRIFIER.
// Reconnaissance de mots, sur l'appareil, sans IA ni réseau. Rien n'est ajouté sans validation.
// Une quantité devinée porte `est: true` ; une quantité absente reste vide.
import { search, correct, stateOf, officialName } from './foodbase.js';
import { FOOD } from '../data/foods.js';

const NUM = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10, demi: 0.5, 'demi-': 0.5, 'une demi': 0.5, 'la moitie d': 0.5, quelques: 3 };
const LEAD = /^(?:(?:alors|et|puis|ensuite|bon|voila)\s+)*(?:ce (?:matin|midi|soir)|hier(?: soir| midi| matin)?|aujourd['’ ]hui|au (?:petit[- ]dejeuner|dejeuner|diner|gouter)|pour (?:le |la )?(?:petit[- ]dejeuner|dejeuner|diner|gouter|collation))?[\s,:]*(?:j['’ ]?ai (?:aussi |juste )?(?:mange|pris|bu|cuisine|fait|prepare|grignote)|on a mange|je (?:mange|prends|bois)|il y avait|mange|repas)?[\s,:]*/;
const flat = (s) => String(s).toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").replace(/½/g, '1/2').replace(/¼/g, '1/4');
// Mesures courantes : grammes approximatifs, sauf g, kg, ml, cl, l qui sont exacts
const MEASURES = [[/^(?:kg|kilos?|kilogrammes?)$/, 1000, 'g'], [/^(?:g|gr|grammes?)$/, 1, 'g'], [/^(?:ml|millilitres?)$/, 1, 'ml'], [/^(?:cl|centilitres?)$/, 10, 'ml'], [/^(?:l|litres?)$/, 1000, 'ml']];
const SPOONS = { soupe: 15, cafe: 5 };
const VAGUE = [[/^(?:un (?:tout )?petit peu|un peu|une pointe|un soupcon|une pincee|un filet)$/, 0.4], [/^(?:beaucoup|plein|une grosse (?:portion|assiette|part))$/, 1.4]];
const UNIT_WORDS = 'kg|kilos?|kilogrammes?|grammes?|gr|g|millilitres?|ml|centilitres?|cl|litres?|l|(?:cuilleres?|cuilleree?s?|cuil|c\\.?) ?(?:a |à )?(?:\\.? ?)(?:soupe|cafe|s|c)|cas|cac|poignees?|poings?|bols?|assiettes?|verres?|tranches?|parts?|portions?|tasses?|canettes?|pots?|morceaux?|carres?|noisettes?';
const RE = new RegExp(`^(\\d+(?:[.,]\\d+)?(?: ?/ ?\\d+)?|(?:une demi|la moitie d|quelques|une|un|deux|trois|quatre|cinq|six|sept|huit|dix|demi)(?![a-z]))[ '-]*(?:(?:petite?s?|grande?s?|gros(?:se)?s?|belles?|beaux?) )?(?:(${UNIT_WORDS})(?![a-z]))?\\s*(?:de la |de l'|du |des |de |d')?(.*)$`);
const value = (t) => { if (NUM[t] != null) return NUM[t]; const [a, b] = t.replace(',', '.').split('/').map(Number); return b ? a / b : a; };
const spoon = (u) => { const m = u.match(/^(?:cuil\w*|c\.?) ?(?:a )?\.? ?(soupe|cafe|s|c)$/) || (u === 'cas' ? [0, 'soupe'] : u === 'cac' ? [0, 'cafe'] : null); return m ? SPOONS[{ s: 'soupe', c: 'cafe' }[m[1]] || m[1]] : null; };

function chunks(text) {
  let t = flat(text).replace(/[^\S\n]+/g, ' ').trim().replace(LEAD, '');
  t = t.replace(/(\d),(\d)/g, '$1.$2').replace(/\bc\. ?a ?(s|c)\b\.?/g, (m, x) => (x === 's' ? 'cas' : 'cac'));
  return t.split(/[,;\n+]|\.(?=\s|$)|\bet demie?\b|\s(?:et|avec|puis|plus|ainsi que|accompagnee?s? d[eu']s?|sur)\s/).map((x) => x.replace(LEAD, '').trim().replace(/^(?:et|avec|puis)\s+/, '')).filter((x) => /[a-z]{2}/.test(x));
}
// Portion habituelle d'un aliment de l'app ; les aliments de la table n'en ont pas
const portionOf = (food, word) => { const l = FOOD[food?.id]?.portions || []; if (!l.length) return null; return (word && l.find(([n]) => flat(n).includes(word.replace(/s$/, ''))))?.[1] || (word ? null : l[0][1] * (/^demi/i.test(l[0][0]) ? 2 : 1)); };

export function amount(chunk) {
  for (const [re, k] of VAGUE) { const m = chunk.match(new RegExp(`${re.source.replace(/\$$/, '')}\\s+(?:de la |de l'|du |des |de |d')?(.+)$`)); if (m) return { vague: k, rest: m[1] }; }
  const m = chunk.match(RE); if (m && m[3]) return { n: value(m[1].replace(/ /g, NUM[m[1]] != null ? ' ' : '')), unit: m[2] || null, rest: m[3] };
  const tail = chunk.match(/^(.+?)[ :(]+(\d+(?:\.\d+)?) ?(kg|g|gr|grammes?|ml|cl|l)\)?$/); if (tail) return { n: Number(tail[2]), unit: tail[3], rest: tail[1] };
  return { rest: chunk.replace(/^(?:de la |de l'|du |des |de |d'|le |la |les |l')/, '') };
}
// Une ligne par ingrédient reconnu : { text, options: [aliments], q, u, est, fixed }
export function describe(text, { custom = [], limit = 20 } = {}) {
  return chunks(text).slice(0, limit).map((c) => {
    const a = amount(c); const rest = a.rest.replace(/^(?:petite?s?|grande?s?|bon(?:ne)?s?) /, '').replace(/[()]/g, ' ').trim();
    let hits = search(rest, { custom, recipes: false, limit: 6 }); let fixed = null;
    if (!hits.length) { fixed = correct(rest, custom); if (fixed) hits = search(fixed, { custom, recipes: false, limit: 6 }); }
    const options = hits.map((h) => h.food).filter(Boolean); const food = options[0]; let q = null; let u = 'g'; let est = false;
    const metric = a.unit && MEASURES.find(([re]) => re.test(a.unit));
    if (metric) { q = a.n * metric[1]; u = metric[2]; } else if (a.unit && spoon(a.unit)) { q = a.n * spoon(a.unit); u = food?.ml ? 'ml' : 'g'; est = true; }
    else if (food) { const p = portionOf(food, a.unit); const k = a.vague ?? a.n; if (p && k != null) { q = Math.round(p * k); est = true; } }
    const states = new Set(options.map((f) => stateOf(officialName(f))));
    // « riz » sans préciser : le poids cru et le poids cuit n'ont pas les mêmes valeurs, la personne tranche
    return { text: rest, options, q, u, est, ask: states.has('cru') && states.has('cuit') && !/\b(cru|cuit)e?s?\b/.test(c), fixed: options.length ? fixed : null };
  });
}
