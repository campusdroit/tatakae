// Coach central : UNE décision par jour, à partir de tout ce qui est noté, reprise par l'accueil, le sport,
// la nutrition, la course, le planning et le Coach. Fonctions pures : mêmes données, même réponse.
//
// RÈGLES, À NE PAS ASSOUPLIR :
//  · une phase du cycle ne réduit JAMAIS une séance à elle seule : seuls les ressentis notés, la charge,
//    une douleur ou une coupure le font. En forme pendant les règles, on ne change rien ;
//  · douleur inhabituelle : jamais d'intensité, et un avis médical si elle est forte ;
//  · la faim n'est jamais une faute : rien à compenser le lendemain, aucun repas à sauter, aucun repère baissé ;
//  · un déficit ne change jamais ici ; `margin` ne fait qu'autoriser davantage, au plus jusqu'au maintien ;
//  · tout reste une proposition : la personne garde ou reprend le programme prévu.
import { addDays, diffDays } from './dates.js';
import { PHASES, tracks, modeOf } from './cycle.js';
import { has, hungerOf, proof, sure, symScore } from './learn.js';

// D'où vient chaque raison, montré à l'écran
export const SOURCE = { today: 'Noté aujourd’hui', load: 'Tes séances récentes', you: 'Observé chez toi', cycle: 'Estimation du cycle', care: 'Prudence', general: 'Repère général' };
const why = (k, t) => ({ k, t });

// ---------- État du jour ----------
export function readState({ day, sleep = null, profile = {} }) {
  const c = day?.checkin || {}; const pain = c.pain?.level || 0; const sym = tracks(profile) ? c.sym || {} : c.sym?.ventre && c.body?.ventre ? { ventre: 1 } : {}; const hunger = hungerOf(day); // un symptôme de cycle noté avant un changement de profil ne compte plus
  const known = ['energy', 'fatigue', 'soreness', 'sleepQuality', 'mood', 'stress'].filter((k) => c[k] != null).length + (sleep != null) + (hunger != null) + (c.pain != null);
  const l = []; const add = (n, t) => l.push({ n, t });
  // Énergie et fatigue disent souvent la même chose : on garde la plus forte des deux, sans les additionner
  const tired = Math.max(c.energy === 1 ? 2 : c.energy === 2 ? 1 : 0, c.fatigue === 5 ? 2 : c.fatigue === 4 ? 1 : 0); if (tired) add(tired, tired > 1 ? 'une grosse fatigue' : 'de la fatigue');
  const short = sleep == null ? 0 : sleep < 5 ? 2 : sleep < 6 ? 1 : 0; const bad = Math.max(short, c.sleepQuality === 1 ? 1 : 0); if (bad) add(bad, short ? `une nuit de ${String(sleep).replace('.', ',')} h` : 'une mauvaise nuit');
  if (c.soreness >= 4) add(c.soreness === 5 ? 2 : 1, 'des courbatures marquées');
  const cramps = sym.crampes || 0; const where = ['hormonal', 'none'].includes(modeOf(profile)) ? 'des douleurs dans le bas du ventre' : 'des douleurs de règles'; if (cramps >= 2) add(cramps === 3 ? 3 : 2, cramps === 3 ? `${where}, fortes` : where);
  const other = ['tete', 'nausee', 'digestion', 'abondant'].filter((k) => sym[k]); if (other.length) add(1, 'des symptômes qui pèsent');
  if (c.stress === 5) add(1, 'un stress élevé');
  const strain = l.reduce((s, x) => s + x.n, 0);
  const good = !strain && !pain && !c.sick && ((c.energy || 0) >= 4 || ((c.energy || 0) >= 3 && (c.fatigue || 9) <= 2));
  return { known, strain, list: l, good, pain, zone: c.pain?.zone || null, sick: !!c.sick, hunger, tired, energy: c.energy ?? null, fatigue: c.fatigue ?? null, soreness: c.soreness ?? null, sleep, goal: profile.sleepGoalHours || null, sym, symptoms: symScore(day), crave: c.crave || null };
}

const join = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l.at(-1)}`);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- Entraînement ----------
// action : keep | lighter | swap (remplacer par plus doux) | postpone | rest | free (rien de prévu) | done | paused
export function training({ planned = [], state: s, load, st, trends = [], free = null, off = false, missed = 0 }) {
  const reasons = []; const left = planned.filter((p) => !p.done); const hard = left.some((p) => p.hard); const names = join(s.list.map((x) => x.t));
  if (s.list.length) reasons.push(why('today', `Tu as noté ${names}.`));
  const out = (action, title, text, x = {}) => ({ action, title, text, reasons: reasons.slice(0, 4), format: 'full', k: 1, ...x });
  // 1. Prudence, avant tout le reste
  if (s.pain >= 3) { reasons.unshift(why('care', 'Une douleur forte et inhabituelle n’est pas une courbature.')); return out('rest', 'Pas de sport aujourd’hui', 'Laisse cette douleur se calmer. Si elle dure, s’aggrave ou te gêne au repos, demande un avis médical avant de reprendre.', { medical: true }); }
  if (s.sick) { reasons.unshift(why('care', 'Tu as noté être malade.')); return out('rest', 'Repos aujourd’hui', 'Ton corps est déjà occupé. La séance t’attendra, sans rattrapage.'); }
  if (s.pain === 2) reasons.unshift(why('care', 'Une douleur inhabituelle et gênante : pas d’intensité dessus.'));
  if (s.pain === 1) reasons.unshift(why('care', 'Une gêne inhabituelle, à surveiller.'));
  // 2. Ce que disent les séances récentes. Une coupure se reprend en douceur, sans rien rattraper.
  let strain = s.strain + (s.pain === 2 ? 4 : s.pain === 1 ? 2 : 0); const back = load.gap != null && (load.gap >= 10 || (load.gap >= 7 && missed >= 2));
  if (load.hardDays && hard) { strain += load.hardDays > 1 ? 2 : 1; reasons.push(why('load', load.hardDays > 1 ? `${load.hardDays} jours intenses de suite.` : 'Hier était déjà une journée intense.')); }
  if (load.up) { strain += 1; reasons.push(why('load', 'Tu as fait nettement plus que d’habitude ces sept derniers jours.')); }
  if (load.pain >= 2 && !s.pain) { strain += 2; reasons.push(why('care', 'Une douleur gênante a été signalée dans une séance récente.')); }
  if (back) reasons.push(why('load', `Ta dernière activité date d’il y a ${load.gap} jours.`));
  // 3. Le cycle éclaire, il ne décide pas
  const tiredBefore = has(trends, 'fatigue', st?.pre ? 'avant' : 'menstruelle', 1) || has(trends, 'energy', st?.pre ? 'avant' : 'menstruelle', -1);
  if (strain && tiredBefore && (st?.pre || st?.phase === 'menstruelle')) reasons.push(why('you', `Tu as souvent ${tiredBefore.text}. ${proof(tiredBefore)}`));
  if (s.good && st?.phase === 'menstruelle') reasons.push(why('today', 'Tu te sens en forme : tes règles ne changent rien au programme.'));
  if (off) return out('paused', 'Ton programme est en pause', 'Rien n’est attendu. Bouger reste possible si tu en as envie.');
  if (load.today.length && !left.length) return out('done', 'C’est fait pour aujourd’hui', 'La suite de la journée peut servir à récupérer.');
  if (!left.length) {
    if (strain >= 2) return out('free', 'Jour de repos', 'Il tombe bien. Quelques minutes de marche tranquille ou d’étirements, seulement si tu en as envie.', { swap: 'soft' });
    return out('free', 'Rien de prévu aujourd’hui', load.gap != null && load.gap >= 4 ? 'Une marche ou une séance courte serait une bonne façon de relancer.' : 'Repos, ou une marche si tu as envie de bouger.', { swap: 'walk' });
  }
  if (strain >= 6 || s.strain >= 5) return out('rest', 'Repos conseillé', 'Tout est au rouge en même temps. Récupérer aujourd’hui te servira plus qu’une séance forcée.', { to: free });
  if (s.pain === 2 || strain >= 4 || (hard && strain >= 3)) {
    if (hard && load.hardDays && s.soreness >= 4 && free && s.pain < 2) return out('postpone', 'Déplace cette séance', 'Tes muscles n’ont pas fini de récupérer de la précédente. Un jour de plus, et elle te servira vraiment.', { to: free, swap: 'soft' });
    return out('swap', 'Remplace par plus doux', s.pain === 2 ? 'Évite la zone sensible. Une marche tranquille ou de la mobilité, si cela ne réveille rien.' : 'Une marche tranquille ou de la mobilité garde le mouvement sans ajouter de fatigue.', { swap: 'soft', to: free });
  }
  if (strain >= 2 || back) return out('lighter', back ? 'Reprise en douceur' : 'Même séance, plus légère', back ? 'Reprends avec une version courte. Tu ne repars pas de zéro, et rien n’est à rattraper.' : `${cap(names || 'ces signes')} : garde le mouvement, réduis la durée et reste à l’aise.`, { format: load.gap >= 21 || strain >= 3 ? 'mini' : 'short', k: load.gap >= 21 ? 0.55 : strain >= 3 ? 0.6 : 0.7 });
  const two = left.length > 1 ? ' Deux choses sont prévues : une seule suffit si la journée est chargée.' : '';
  if (!load.total) return out('keep', 'Première séance', 'Commence par une version courte pour découvrir les mouvements.', { format: 'short' });
  if (s.good) { reasons.unshift(why('today', 'Énergie bonne, aucun signe de fatigue noté.')); return out('keep', 'Feu vert', `Suis ta séance comme prévu, en gardant un peu de marge.${two}`, { good: true }); }
  if (strain === 1) return out('keep', 'Séance prévue, à l’écoute', `Commence tranquillement. Si l’échauffement ne te réveille pas, passe à la version courte.${two}`);
  if (!s.known) reasons.push(why('general', 'Tu n’as encore rien noté aujourd’hui : je pars du programme.'));
  return out('keep', 'Séance prévue', `Suis ton programme.${s.known ? '' : ' Dis-moi comment tu te sens si tu veux que je l’adapte.'}${two}`);
}

// ---------- Marche ----------
// La marche s'ajoute ou remplace : douce pour récupérer, active quand tout va bien. Durée proche des habitudes, jamais +10 %.
export function walking({ walks = [], train, load, gentle = false, today, busy = false }) {
  const l = walks.filter((w) => w.minutes && diffDays(w.date, today) <= 42).slice(0, 6); const usual = l.length ? l.reduce((s, w) => s + w.minutes, 0) / l.length : null;
  const soft = gentle || ['rest', 'swap', 'postpone', 'lighter'].includes(train.action) || train.swap === 'soft'; const none = train.action === 'rest' && train.medical;
  const min = none ? 0 : Math.round(Math.min(soft || busy ? 25 : 60, Math.max(10, usual ? usual * (soft ? 0.7 : 1.1) : soft ? 15 : 25)) / 5) * 5;
  const km = l.filter((w) => w.meters > 0); const pace = km.length ? km.reduce((s, w) => s + w.meters, 0) / km.reduce((s, w) => s + w.minutes, 0) : null;
  const base = load.stepsUsual || load.steps; // repère : ta propre moyenne, jamais 10 000 par principe
  return { min, soft, kind: soft ? 'Marche tranquille' : 'Marche active', km: pace && min ? Math.round((pace * min) / 100) / 10 : null, steps: base ? Math.round((base * (soft ? 0.8 : 1)) / 500) * 500 : null };
}

// ---------- Alimentation ----------
export function food({ state: s, load, st, trends = [], daily = [], train, need = null, numbers = false, flags = [], over = false, lean = false }) {
  const tips = []; const want = { fill: false, iron: false, comfort: false, soft: false, quick: s.tired > 0 };
  const beforeHunger = has(trends, 'hunger', 'avant', 1) || has(trends, 'kcal', 'avant', 1); const soon = !!st?.next && st.sure !== 'unsure' && st.phase !== 'menstruelle' && st.today >= addDays(st.next.from, -6);
  const hungry = (s.hunger || 0) >= 4; const low = s.hunger != null && s.hunger <= 1.5; const anticipate = !hungry && soon && !!beforeHunger; const effort = load.today.reduce((m, w) => m + (w.minutes || 0), 0);
  const active = load.up || load.stepsUp; let level = 'normal';
  if (hungry) { level = 'more'; want.fill = true; tips.push({ icon: 'bowl', k: 'today', title: 'Mange à ta faim', text: 'Augmente un peu ta portion au prochain repas (féculents, protéines et légumes), et prends une collation si la faim revient. Rien à compenser demain.' }); }
  else if (anticipate) { level = 'more'; want.fill = true; tips.push({ icon: 'bowl', k: 'you', title: 'Prévois un peu plus', text: `Tu as souvent ${beforeHunger.text}. ${proof(beforeHunger)} Garde une collation et un repas consistant sous la main.` }); }
  if (active) { if (level === 'normal') level = 'more'; want.fill = true; tips.push({ icon: 'bolt', k: 'load', title: 'Ton activité a augmenté', text: `${load.up ? 'Tes séances' : 'Tes pas'} dépassent nettement ton habitude. Ajoute des féculents et des protéines autour de l’effort : ton repère suit aussi, sur quatre semaines.` }); }
  else if (effort >= 45 || train.action === 'done') tips.push({ icon: 'bolt', k: 'load', title: 'Après l’effort', text: 'Un vrai repas avec des protéines et des féculents aide à récupérer. Pas besoin de produit spécial.' });
  if (lean) { want.fill = true; tips.push({ icon: 'bowl', k: 'you', title: 'Des repas qui tiennent mieux', text: 'Tu as noté plusieurs fringales ou repas peu rassasiants ces jours-ci. Ajoute une protéine, des légumes ou des légumineuses, et un vrai féculent : la faim n’est pas un manque de volonté.' }); }
  if (st?.phase === 'menstruelle' || st?.bleeding) { want.iron = true; tips.push({ icon: 'leaf', k: 'general', title: 'Fer et vitamine C', text: 'Lentilles, pois chiches, viande rouge, œufs ou tofu, avec un fruit ou des crudités : la vitamine C aide à absorber le fer des végétaux.' }); }
  if (s.sym.digestion || s.sym.nausee || s.sym.ventre) { want.soft = true; tips.push({ icon: 'love', k: 'today', title: 'Confort digestif', text: 'Des plats simples et tièdes, en plus petites quantités mais plus souvent. L’important est de manger assez sur la journée.' }); }
  if (s.crave && s.crave !== 'non') { want.comfort = true; tips.push({ icon: 'star', k: 'today', title: 'Une envie se mange', text: s.crave === 'sucre' ? 'Un vrai dessert après un repas complet, sans version allégée et sans culpabilité.' : 'Choisis la vraie recette qui te fait envie, elle a sa place dans ta journée.' }); }
  if (s.sleep != null && s.sleep < 6 && !hungry) { const d = daily.find((x) => x.id === 'sleep-hunger'); tips.push({ icon: 'moon', k: d ? 'you' : 'general', title: 'Nuit courte', text: `${d ? 'Chez toi, la faim augmente après une nuit courte.' : 'Manquer de sommeil peut augmenter la faim.'} Des repas réguliers aident plus que la volonté.` }); }
  if (low && !st?.bleeding) tips.push({ icon: 'bowl', k: 'today', title: 'Peu d’appétit', text: 'Garde tes repas, en version simple. Un yaourt, un fruit ou une soupe avec du pain valent mieux que rien.' });
  if (over) tips.push({ icon: 'info', k: 'general', title: 'Hier est passé', text: 'Une journée plus copieuse ne se compense pas : aujourd’hui, mange normalement.' });
  if (!tips.length) tips.push({ icon: 'plate', k: 'general', title: 'Comme d’habitude', text: 'Des repas complets, à ta faim : une protéine, un féculent, des légumes, et un dessert si tu en as envie.' });
  // Marge du jour : au-dessus du repère, jamais au-dessus du raisonnable. En perte de poids, elle va jusqu'au maintien estimé.
  let margin = null;
  if (level === 'more' && numbers && need?.target && !flags.some((f) => ['ed', 'pregnant'].includes(f))) { const room = need.goal === 'loss' || need.goal === 'recomp' ? need.e.total - need.target.hi : need.target.hi * 0.08; margin = Math.round(Math.max(150, Math.min(400, room)) / 50) * 50; }
  return { level, hungry, anticipate, margin, tips: tips.slice(0, 4), want };
}

// Recettes de la bibliothèque les plus adaptées à la journée. `list` : candidates déjà filtrées (goûts, matériel, saison).
export function rank(list, { want, nut, filling = {}, tags = (r) => r.tags || [], ids = () => new Set(), time = (r) => r.time, recent = new Set(), favs = [] }) {
  const IRON = ['lentilles', 'lentilles-corail', 'pois-chiches', 'haricots-rouges', 'haricots-blancs', 'steak-hache', 'tofu', 'oeuf', 'epinards'];
  return list.map((r) => {
    const n = nut(r); const f = filling[r.id]; const why = []; let s = 0; const comfort = tags(r).some((t) => t === 'plaisir' || t === 'réconfort');
    const fill = Math.min(1, n.prot / 35) + Math.min(1, n.fib / 12) + Math.min(1, n.kcal / 750); s += fill * (want.fill ? 2.2 : 1);
    if (f?.good) { s += 2.5; why.push('t’a bien calé les dernières fois'); } if (f?.poor) s -= 3;
    if (want.fill && !f?.good && n.prot >= 25 && n.fib >= 7) why.push('riche en protéines et en fibres'); else if (want.fill && !f?.good && n.prot >= 30) why.push('riche en protéines');
    if (want.iron && IRON.some((i) => ids(r).has(i))) { s += 2; why.push('apporte du fer'); }
    if (want.comfort && comfort) { s += 2; why.push('un plat plaisir'); }
    if (want.soft) { if (n.fib > 12) s -= 2; if (tags(r).some((t) => /soupe|réconfort/.test(t))) { s += 1.5; why.push('doux et réconfortant'); } }
    if (want.quick) { const t = time(r); if (t <= 20) { s += 1.8; why.push(`prêt en ${t} min`); } else if (t > 40) s -= 1.5; }
    if (favs.includes(r.id)) { s += 1; why.push('dans tes favoris'); } if (recent.has(r.id)) s -= 3.5;
    return { r, s, why };
  }).sort((a, b) => b.s - a.s || a.r.id.localeCompare(b.r.id));
}

// ---------- Récupération ----------
export function recovery({ state: s, load, train }) {
  const l = []; const goal = s.goal || 7.5;
  if (s.sleep != null && s.sleep < goal - 0.75) l.push('Couche-toi un peu plus tôt ce soir : c’est le meilleur levier de récupération.');
  if (s.soreness >= 3) l.push('Des courbatures passent en un à trois jours. Bouge doucement, travaille une autre zone.');
  if (s.sym.crampes) l.push('Une bouillotte et une marche tranquille soulagent souvent ce type de douleurs.');
  if (load.hardWeek >= 3) l.push(`${load.hardWeek} séances intenses en sept jours : garde au moins un vrai jour calme.`);
  if (load.up || load.stepsUp) l.push('Tu en fais plus que d’habitude : laisse une à deux semaines à ton corps avant d’ajouter encore.');
  if (s.pain) l.push('Une douleur vive, d’un seul côté ou dans une articulation, n’est pas une courbature. Si elle persiste, consulte.');
  if (!l.length) l.push(train.action === 'keep' ? 'Rien de particulier : bois régulièrement et garde ton heure de coucher.' : 'Profite du calme, la progression se fait aussi pendant le repos.');
  return l.slice(0, 3);
}

// ---------- Décision du jour ----------
export function decide(x) {
  const st = { ...x.st, today: x.today }; const s = readState({ day: x.day, sleep: x.sleep, profile: x.profile }); const base = { state: s, load: x.load, st, trends: x.trends || [], daily: x.daily || [] };
  const train = training({ ...base, planned: x.planned, free: x.free, off: x.off, missed: x.missed }); const nutrition = food({ ...base, train, need: x.need, numbers: x.numbers, flags: x.flags, over: x.over, lean: x.lean });
  const walk = walking({ walks: x.walks, train, load: x.load, gentle: x.gentle, today: x.today, busy: x.planned?.some((p) => !p.done) });
  // Garde-fou : jamais deux conseils contraires. Le sport décide du ton, le reste suit.
  if (train.action === 'rest' || train.action === 'swap') { train.good = false; train.k = Math.min(train.k, 0.6); }
  const medical = [...(x.alerts || []).map((a) => a.text), ...(train.medical ? ['Une douleur inhabituelle forte notée aujourd’hui.'] : [])];
  return { today: x.today, state: s, st, train, food: nutrition, walk, rest: recovery({ ...base, train }), load: x.load, trends: base.trends, daily: base.daily, stage: x.stage || null, medical, phase: st.phase ? PHASES[st.phase] : null, choice: x.day?.coach?.training || null, line: headline(s, train) };
}
export function headline(s, train) {
  if (s.pain >= 2) return 'Une douleur à respecter'; if (s.sick) return 'Priorité au repos'; if (!s.known) return 'Dis-moi comment tu te sens';
  return s.good ? 'Tu es en forme' : s.strain >= 5 ? 'Journée de récupération' : s.strain >= 2 ? 'Journée à alléger' : train.action === 'lighter' ? 'On reprend en douceur' : 'Une journée normale';
}

// ---------- Semaine ----------
// entries : [{ date, items: [{ kind, id, name, minutes, hard, done, place }], off }]. Rien n'est inventé ni déplacé d'office :
// on signale deux jours intenses collés et on propose un jour libre. Une séance passée n'est jamais rattrapée.
export function weekPlan({ entries, today, dec = null, walkMin = 25, gym = false }) {
  const hardOn = (e) => e.items.some((i) => i.hard) || !!e.hardDone; const at = (d) => entries.find((e) => e.date === d); let rest = 0;
  const rows = entries.map((e) => {
    const past = e.date < today; const notes = []; let move = null; const lift = e.items.find((i) => i.kind === 'lift' && !i.done); const prev = at(addDays(e.date, -1));
    if (!past && !e.off && hardOn(e) && prev && hardOn(prev) && lift?.hard) {
      const free = entries.find((f) => f.date > today && !f.items.length && !f.off && !hardOn(at(addDays(f.date, -1)) || { items: [] }) && !hardOn(at(addDays(f.date, 1)) || { items: [] }));
      notes.push('Deux jours intenses de suite.'); if (free) move = { from: e.date, to: free.date, id: lift.id };
    }
    if (lift?.place === 'salle' && !gym && !past) notes.push('Prévue en salle : adapte-la à la maison si besoin.');
    let idea = null; if (!e.items.length && !past) { const near = [prev, at(addDays(e.date, 1))].some((n) => n && hardOn(n)); idea = e.off ? 'En pause' : near || rest % 2 ? 'Repos' : `Repos, ou marche de ${walkMin} min`; rest++; }
    return { ...e, past, notes, move, idea, advice: e.date === today && dec && !['keep', 'free', 'done', 'paused'].includes(dec.train.action) ? dec.train.title : null };
  });
  const min = entries.reduce((s, e) => s + e.items.reduce((m, i) => m + (i.minutes || 0), 0), 0);
  return { rows, minutes: min, hard: entries.filter(hardOn).length, free: entries.filter((e) => !e.items.length).length };
}

// ---------- Progression ----------
// Une balance seule ne dit pas grand-chose : poids, mesures et performances sont lus ensemble.
export function readProgress({ weight = null, waist = null, gains = 0, byCycle = [], st = null, today, lastWeigh = null, goal = null }) {
  const out = []; const kg = (n) => `${Math.abs(Math.round(n * 10) / 10).toLocaleString('fr-FR')} kg`;
  const water = st?.on && lastWeigh && diffDays(lastWeigh, today) <= 7 && (st.pre || st.phase === 'menstruelle' || st.bleeding);
  if (water) out.push({ k: 'cycle', t: 'Ta dernière pesée tombe autour de tes règles. Une hausse passagère vient alors le plus souvent de l’eau, pas de la graisse.' });
  if (byCycle.length >= 2) { const a = byCycle[0]; const b = byCycle.at(-1); const d = b.kg - a.kg; out.push({ k: 'you', t: `Au même moment du cycle, ton poids ${Math.abs(d) < 0.4 ? 'est resté stable' : d < 0 ? `a baissé de ${kg(d)}` : `a augmenté de ${kg(d)}`} sur ${byCycle.length} cycles. C’est la comparaison la plus juste.` }); }
  const flat = weight ? Math.abs(weight.pct) < 0.15 : null;
  if (flat && waist != null && waist <= -1) out.push({ k: 'you', t: `Poids stable, mais ${Math.abs(waist).toLocaleString('fr-FR')} cm de moins à la taille : ta silhouette change même si la balance ne bouge pas.` });
  else if (waist != null && Math.abs(waist) >= 1) out.push({ k: 'you', t: `Tour de taille : ${waist < 0 ? '−' : '+'}${Math.abs(waist).toLocaleString('fr-FR')} cm entre tes deux dernières périodes de mesure.` });
  if (gains) out.push({ k: 'load', t: `${gains} progrès noté${gains > 1 ? 's' : ''} sur les quatre dernières semaines, en charge, en répétitions, en distance ou en allure. Ton corps s’adapte, quoi que dise la balance.` });
  if (weight?.fast && goal !== 'gain') out.push({ k: 'care', t: 'Ton poids baisse vite. Mange un peu plus et adoucis ton rythme : perdre trop vite coûte du muscle et de l’énergie.' });
  if (!out.length) out.push({ k: 'general', t: weight ? 'Rien de marquant. C’est la tendance sur plusieurs semaines qui compte, pas un jour.' : 'Avec quelques pesées ou mesures, je pourrai comparer des périodes entre elles.' });
  return out;
}
export { sure, proof };
