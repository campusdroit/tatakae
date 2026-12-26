// Mes besoins énergétiques : questions, estimation expliquée, objectif, point d'étape.
// Les calculs et les règles de prudence sont dans js/core/energy.js ; ici, seulement l'affichage.
import { state, saveProfile, saveNutri, addMeasurement, needsNow, numbersOn } from '../core/state.js';
import { today, shortDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc, toast, openSheet, fmtNum, switchInput } from '../core/ui.js';
import { splitBar } from '../core/charts.js';
import { GOALS, PACES, ACTIVITY, FLAGS, FEELS, WINDOW, readFeel, softer, weightTrend, review } from '../core/energy.js';
import { pauseNote } from './pause.js';
import { app } from '../app.js';

let editing = false;
const n0 = (n) => Math.round(n).toLocaleString('fr-FR');
const n50 = (n) => (Math.round(n / 50) * 50).toLocaleString('fr-FR');
const val = (id) => { const n = Number(String(document.getElementById(id)?.value ?? '').trim().replace(',', '.')); return document.getElementById(id)?.value.trim() && Number.isFinite(n) ? n : null; };
const picked = (name) => document.querySelector(`[name="${name}"]:checked`)?.value;
const radios = (name, rows, cur) => `<div class="opts" role="radiogroup">${rows.map(([v, l, s]) => `<label class="opt"><input type="radio" name="${name}" value="${esc(v)}" ${String(v) === String(cur) ? 'checked' : ''} data-c="nForm"><span><b>${l}</b>${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}</div>`;
const SUPPORT = `<p class="note" style="margin-top:var(--sp-4)">${icon('heart')}<span>Si manger devient source d’angoisse, tu n’as pas à gérer ça sans aide. Un médecin peut t’orienter. En France, la ligne <b>Anorexie Boulimie Info Écoute</b> répond au <a href="tel:+33969325900">09 69 325 900</a> (vérifie ses horaires avant d’appeler).</span></p>`;

function formView(need) {
  const p = state.profile; const n = state.nutri; const f = (id, l, v, unit, hint = '') => `<div class="field"><label for="${id}">${l} (${unit})</label><input id="${id}" class="input" inputmode="decimal" autocomplete="off" value="${v == null ? '' : String(v).replace('.', ',')}">${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
  const auto = n.sport?.mode !== 'manual'; const goal = n.goal || 'keep';
  return page(banner({ tone: 'peach', back: 'nutrition', title: 'Mes besoins', sub: 'Quelques questions pour estimer ce que ton corps dépense. Tout reste sur cet appareil.' }), `<div class="split"><div>
    ${sec('Toi', `<div class="input-row">${f('n-age', 'Âge', p.age, 'ans')}${f('n-h', 'Taille', p.heightCm, 'cm')}</div>${f('n-kg', 'Poids actuel', need.kg, 'kg', need.kgDate ? `Dernière valeur : ${esc(shortDate(need.kgDate).replace(/\.$/, ''))}. Une approximation suffit.` : 'Une approximation suffit.')}
      <div class="label" style="margin:var(--sp-1) 0 var(--sp-2)">Sexe utilisé dans la formule</div>${radios('n-sex', [['femme', 'Femme'], ['homme', 'Homme'], ['', 'Je préfère ne pas dire']], p.sex || '')}
      <p class="hint" style="margin-top:var(--sp-2)">Il sert uniquement au calcul : à taille et poids égaux, la masse musculaire moyenne diffère, donc la dépense au repos aussi. Sans réponse, je prends le milieu et une fourchette plus large.</p>`)}
    ${sec('Tes journées, hors sport', radios('n-act', ACTIVITY.map((a) => [a.v, a.l, a.s]), n.activity || 1.4))}
    ${sec('Tes entraînements', `${radios('n-sm', [['auto', 'D’après mes séances notées', `Moyenne des ${WINDOW} derniers jours, mise à jour toute seule`], ['manual', 'Je l’indique moi-même', 'Si tu ne notes pas tes séances ici']], auto ? 'auto' : 'manual')}
      <div style="margin-top:var(--sp-4)"><p class="hint" style="margin-bottom:var(--sp-3)">Une semaine habituelle. Avec le premier choix, ces chiffres servent tant qu’il n’y a pas assez de séances notées.</p><div class="input-row">${f('n-sn', 'Séances', n.sport?.n ?? p.sessionsPerWeek ?? 2, 'par semaine')}${f('n-smin', 'Durée', n.sport?.min ?? 40, 'min')}</div>
      <div class="label" style="margin-bottom:var(--sp-2)">Intensité</div>${radios('n-int', [[1, 'Douce', 'Je peux parler sans effort'], [2, 'Modérée', 'Je peux parler, le souffle un peu court'], [3, 'Soutenue', 'Quelques mots seulement']], n.sport?.intensity || 2)}</div>`)}</div><div>
    ${sec('Ton objectif', `${radios('n-goal', Object.entries(GOALS).map(([k, g]) => [k, g.label, g.sub]), goal)}
      ${Object.entries(PACES).map(([k, ps]) => `<div data-pace="${k}" ${goal === k ? '' : 'hidden'} style="margin-top:var(--sp-4)"><div class="label" style="margin-bottom:var(--sp-2)">Rythme</div>${radios(`n-pace-${k}`, ps.map(([v, l]) => [v, l, `Environ ${v} % ${k === 'loss' ? 'sous' : 'au-dessus de'} ta dépense`]), n.goal === k && n.pace ? n.pace : k === 'loss' ? 10 : 5)}${k === 'loss' ? '<p class="hint" style="margin-top:var(--sp-2)">Je ne propose pas plus. Un déficit plus fort fatigue, fait perdre du muscle et tient rarement dans la durée.</p>' : ''}</div>`).join('')}`)}
    ${sec('À savoir avant de calculer', `<p class="muted">Coche ce qui te concerne : l’app s’adapte, et s’arrête de chiffrer quand un professionnel est mieux placé.</p><div class="opts">${FLAGS.map(([k, l]) => `<label class="opt"><input type="checkbox" name="n-flag" value="${k}" ${(n.flags || []).includes(k) ? 'checked' : ''}><span><b>${l}</b></span></label>`).join('')}</div>`)}
    <section class="sec"><button class="btn block" data-a="nSave">Voir mon estimation</button>${editing ? '<button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="nCancel">Annuler</button>' : ''}</section></div></div>`);
}

const WHY = {
  minor: ['Pas de chiffres avant 18 ans', 'Ton corps est encore en construction, et ces formules sont faites pour les adultes. Mange à ta faim, varié. Si ton poids te préoccupe, parles-en à un médecin ou à l’infirmière scolaire.'],
  pregnant: ['Pas de chiffres en ce moment', 'Pendant une grossesse ou un allaitement, les besoins changent et un déficit n’est pas adapté. La sage-femme ou le médecin qui te suit saura te répondre.'],
  ed: ['On laisse les chiffres de côté', 'Compter peut entretenir une relation difficile avec l’alimentation. L’app n’affiche donc ni calories ni objectif. Les menus, les recettes et le sport restent là.'],
};
const NOTES = {
  paused: 'Ton objectif de perte est en pause : le repère correspond au maintien.',
  condition: 'Avec une maladie ou un traitement, je reste sur le maintien. Un objectif de poids et les quantités de protéines se décident avec ton médecin ou un diététicien.',
  lowbmi: 'Au vu de ta taille et de ton poids, perdre du poids n’est pas conseillé. Le repère proposé est le maintien. Si perdre te semble important, parles-en à un médecin.',
  older: 'À partir de 70 ans, perdre du poids peut coûter du muscle. Je propose le maintien ; un médecin peut en discuter avec toi.',
  underweight: 'Ton poids semble bas pour ta taille. Ce n’est pas un diagnostic, mais un avis médical est utile.',
  floor: 'Le bas de la fourchette est limité pour ne pas descendre trop bas, quel que soit le rythme choisi.',
  nomargin: 'Ta dépense estimée laisse trop peu de marge pour un déficit raisonnable. Manger moins ne serait pas une bonne idée : bouger un peu plus et garder du muscle le sont davantage.',
};
const explain = (t, b) => `<details class="fold"><summary>${t}${icon('right', 'chev')}</summary><div>${b}</div></details>`;

function trendNote(need) {
  if (!state.settings.trackWeight) return '';
  const t = weightTrend(need.ms, today()); if (!t) return '';
  const pace = `${t.week > 0 ? '+' : '−'}${fmtNum(Math.abs(t.week), 1)} kg par semaine en moyenne`;
  if (t.fast) return `<p class="note">${icon('info')}<span>Ton poids baisse vite (${pace}). ${need.goal === 'loss' ? 'Mieux vaut manger un peu plus : une perte lente préserve ton énergie et tes muscles.' : 'Si ce n’est pas voulu, parles-en à un médecin.'}</span></p>${need.goal === 'loss' ? `<button class="btn secondary" style="margin-top:var(--sp-3)" data-a="nSoft">Adoucir le rythme</button>` : ''}`;
  if (need.goal === 'loss' && t.week > -0.1) return `<p class="note sage"><span>Ton poids est plutôt stable ces dernières semaines. C’est courant : eau, cycle, muscle, sel, ou notes incomplètes. Ton repère ne change pas, et il n’y a pas lieu de manger moins.</span></p>`;
  return `<p class="note sage"><span>Tendance sur six semaines : ${Math.abs(t.week) < 0.1 ? 'stable' : pace}.</span></p>`;
}

function reviewBlock(need) {
  if (need.held) return sec('Point d’étape', '<p class="muted">En pause, lui aussi. Il reviendra à la reprise.</p>');
  const n = state.nutri; const r = review(n, today()); const last = (n.feel || []).at(-1); const read = last && readFeel(n.feel, need.goal);
  return sec('Point d’étape', `${r.long ? `<p class="note" style="margin-bottom:var(--sp-3)"><span>Cela fait au moins trois mois que tu vises une perte. Quelques semaines au maintien peuvent faire du bien. C’est une proposition, pas une obligation.</span></p><button class="btn secondary" style="margin-bottom:var(--sp-4)" data-a="nPause">Passer au maintien</button>` : ''}
    ${trendNote(need)}
    ${read && read.level !== 'fine' ? `<p class="note" style="margin-top:var(--sp-3)"><span>${read.level === 'soften' ? 'Ton dernier ressenti indique que le rythme est peut-être trop exigeant.' : 'Ton dernier ressenti mérite de l’attention : mange à ta faim et accorde-toi du repos.'}${read.pro ? ' Parles-en à un médecin ou à un diététicien.' : ''}</span></p>${read.level === 'soften' && last.date > (n.softAt || '') ? '<button class="btn secondary" style="margin-top:var(--sp-3)" data-a="nSoft">Adoucir le rythme</button>' : ''}` : ''}
    <p class="muted" style="margin-top:var(--sp-3)">${r.due ? 'Quatre semaines ont passé : c’est un bon moment pour regarder comment tu te sens.' : r.next ? `Prochain point conseillé vers le ${esc(shortDate(r.next).replace(/\.$/, ''))}. Tu peux le faire avant.` : ''}</p>
    <button class="btn ${r.due ? '' : 'secondary'} block" style="margin-top:var(--sp-3)" data-a="nReview">Faire le point</button>`);
}

export async function needsView() {
  const need = await needsNow(); const n = state.nutri;
  if (editing || need.status === 'todo' || need.status === 'missing') return formView(need);
  const edit = `<button class="link" data-a="nEdit">Modifier</button>`;
  if (need.status === 'none') {
    const [t, b] = WHY[need.why];
    return page(banner({ tone: 'peach', back: 'nutrition', title: 'Mes besoins' }), `<div class="narrow">${sec(t, `<p class="muted">${b}</p>${need.why === 'ed' ? SUPPORT : ''}<a class="btn secondary block" style="margin-top:var(--sp-4)" href="#/nutrition/portions">Reconnaître les portions</a>`, { link: edit })}</div>`);
  }
  const { e, target: t } = need; const on = numbersOn(); const same = need.goal === need.wanted;
  const limits = sec('Les limites de ce calcul', `<p class="muted">C’est une estimation pédagogique, pas une prescription. Deux personnes identiques sur le papier peuvent dépenser 10 % de plus ou de moins. L’app ne remplace ni un médecin ni un diététicien.</p><p class="hint">Formule de Mifflin-St Jeor pour le repos, puis un coefficient d’activité et l’effort moyen de tes entraînements.</p>`);
  const toggle = `<div class="row between"><div class="grow"><b>Afficher les calories</b><div class="hint">Tu peux les masquer partout, sans rien perdre.</div></div>${switchInput('nShow', on, 'Afficher les calories')}</div>`;
  if (!on) return page(banner({ tone: 'peach', back: 'nutrition', title: 'Mes besoins' }), `<div class="split"><div>${sec('Chiffres masqués', `<p class="muted">Ton objectif reste enregistré : ${GOALS[need.goal].label.toLowerCase()}. Les repères visuels et ta faim suffisent très bien.</p>${need.notes.includes('paused') ? `<p class="hint">${NOTES.paused}</p>` : ''}${toggle}${(n.feel || []).at(-1)?.food === 2 ? SUPPORT : ''}`, { link: edit })}</div><div>${reviewBlock(need)}</div></div>`);
  const under = need.goal === 'loss' ? 'Un peu sous ta dépense' : need.goal === 'gain' ? 'Un peu au-dessus de ta dépense' : need.goal === 'recomp' ? 'Proche de ta dépense, avec plus de protéines' : 'À hauteur de ta dépense';
  return page(banner({ tone: 'peach', back: 'nutrition', title: 'Mes besoins', sub: 'Des ordres de grandeur pour t’orienter, jamais une note à atteindre.' }), `${pauseNote(['besoins'], 'Ces repères sont là pour information, rien à suivre en ce moment.')}<div class="split"><div>
    ${sec(same ? GOALS[need.goal].label : `${GOALS[need.goal].label} pour l’instant`, `<div class="need"><b class="num">${n0(t.lo)} à ${n0(t.hi)}</b><span>kcal par jour, en moyenne</span></div><p class="muted">${under}. Vise l’ensemble de la semaine : une journée au-dessus ou en dessous ne change rien.</p>
      ${need.notes.map((k) => `<p class="note" style="margin-top:var(--sp-3)"><span>${NOTES[k]}</span></p>`).join('')}
      ${n.paused ? '<button class="btn secondary" style="margin-top:var(--sp-3)" data-a="nResume">Reprendre mon objectif</button>' : ''}`, { link: edit })}
    ${sec('Ce que tu dépenses', `<p style="margin-bottom:var(--sp-4)">Entre <b class="num">${n0(e.lo)}</b> et <b class="num">${n0(e.hi)} kcal</b> par jour. C’est aussi ton niveau de maintien.</p>${splitBar([
      { v: e.bmr, c: 'var(--coral)', l: 'Au repos', s: 'Respirer, penser, se réchauffer', t: `env. ${n50(e.bmr)}` },
      { v: e.daily, c: 'var(--butter)', l: 'Tes journées', s: 'Marcher, digérer, rester debout', t: `env. ${n50(e.daily)}` },
      { v: e.sport, c: 'var(--sage)', l: 'Tes entraînements', s: need.sport.auto ? `Moyenne de ${need.sport.count} séances notées sur ${WINDOW} jours` : 'D’après la semaine habituelle indiquée', t: e.sport < 25 ? 'moins de 50' : `env. ${n50(e.sport)}` }], ' kcal')}
      <p class="hint" style="margin-top:var(--sp-3)">Le sport est déjà compté dans ton repère : rien à « brûler » ni à ajouter après une séance.</p>`)}
    ${sec('Comprendre', `<div>${explain('Trois chiffres à ne pas confondre', '<p><b>Le métabolisme de base</b>, c’est ce que ton corps dépense au repos complet, juste pour vivre.</p><p><b>La dépense quotidienne</b> ajoute tes mouvements, la digestion et le sport.</p><p><b>Les calories consommées</b>, c’est ce que tu manges. À peu près égales à la dépense, elles maintiennent ton poids.</p>')}
      ${explain('Pourquoi un déficit fait perdre du poids', '<p>Quand tu manges un peu moins que ta dépense, ton corps puise le reste dans ses réserves. Pas besoin que ce soit chaque jour : c’est la moyenne sur plusieurs semaines qui compte.</p>')}
      ${explain('Pourquoi un déficit modéré', '<p>Manger beaucoup trop peu fatigue, augmente la faim, abîme la récupération et fait perdre du muscle. Un petit déficit se supporte, donc il dure.</p><p>Ton repère ne baissera jamais tout seul, même si ton poids stagne.</p>')}
      ${explain('Pourquoi le poids ne dit pas tout', '<p>Tu peux gagner du muscle et perdre du gras à poids égal. Tes vêtements, ta force, ton souffle, ton énergie et ton sommeil racontent aussi tes progrès.</p>')}</div>`)}</div>
  <div>${reviewBlock(need)}
    ${sec('Repères pour l’assiette', `${[['Protéines', t.prot, 'Pour les muscles et la satiété'], ['Glucides', t.carb, 'L’énergie, surtout les jours de sport'], ['Lipides', t.fat, 'Indispensables aux hormones'], ['Fibres', t.fib, 'Légumes, fruits, légumineuses, céréales complètes']].filter((x) => x[1]).map(([l, r, s]) => `<div class="line"><span class="grow"><span class="nm">${l}</span><br><span class="subtle">${s}</span></span><b class="num">${r[0]} à ${r[1]} g</b></div>`).join('')}<p class="hint" style="margin-top:var(--sp-3)">Par jour, à peu près. Commence par les fruits, les légumes et une source de protéines à chaque repas : le reste suit souvent.</p>`)}
    ${sec('Au quotidien', `<div class="list"><a class="list-item" href="#/nutrition/journal"><span class="thumb sky">${icon('list')}</span><span class="grow"><span class="nm">Mon suivi alimentaire</span><br><span class="subtle">Facultatif</span></span>${icon('right', 'chev')}</a><a class="list-item" href="#/nutrition/portions"><span class="thumb sun">${icon('bowl')}</span><span class="grow"><span class="nm">Reconnaître les portions</span></span>${icon('right', 'chev')}</a><a class="list-item" href="#/progres/tendances"><span class="thumb sage">${icon('progress')}</span><span class="grow"><span class="nm">Mes tendances</span><br><span class="subtle">Énergie, force, sommeil, vêtements…</span></span>${icon('right', 'chev')}</a></div><div style="margin-top:var(--sp-4)">${toggle}</div>`)}
    ${limits}</div></div>`);
}

function reviewSheet(goal) {
  const v = {}; const L = ['Non', 'Un peu', 'Souvent']; let done = null;
  const body = () => {
    if (done) return `<p>${{ fine: 'Rien d’alarmant dans tes réponses. Continue comme ça, ton repère ne change pas.', soften: 'Ton corps demande peut-être un peu plus de carburant. Tu peux adoucir le rythme : tes progrès n’en seront pas perdus.', care: 'Mange à ta faim, dors, et allège une séance si besoin. Ton repère n’est pas une limite.', stop: 'Merci de l’avoir noté. J’ai mis l’objectif en pause et masqué les calories. Tu peux revenir en arrière quand tu veux.' }[done.level]}</p>
      ${done.pro && done.level !== 'stop' ? '<p class="note" style="margin-top:var(--sp-3)"><span>Comme cela dure ou touche à ton rapport à l’alimentation, prends l’avis d’un médecin ou d’un diététicien.</span></p>' : ''}${done.level === 'stop' ? SUPPORT : ''}
      ${done.level === 'soften' ? '<button class="btn block" style="margin-top:var(--sp-4)" data-a="soft">Adoucir le rythme</button><button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="end">Garder le rythme actuel</button>' : '<button class="btn block" style="margin-top:var(--sp-4)" data-a="end">Fermer</button>'}`;
    return `<p class="muted">Ces deux dernières semaines, as-tu remarqué :</p>${FEELS.map(([k, l]) => `<div class="fd-feel"><b>${l}</b><div class="segmented">${L.map((x, i) => `<button data-a="v" data-k="${k}" data-v="${i}" aria-pressed="${v[k] === i}">${x}</button>`).join('')}</div></div>`).join('')}
      <div class="fd-feel"><b>Dans tes vêtements, tu te sens</b><div class="chips wrap">${[['up', 'Plus à l’aise'], ['same', 'Pareil'], ['down', 'Moins à l’aise']].map(([k, l]) => `<button class="chip" data-a="c" data-v="${k}" aria-pressed="${v.clothes === k}">${l}</button>`).join('')}</div></div><button class="btn block" data-a="ok">Enregistrer</button>`;
  };
  const sheet = openSheet({ title: 'Faire le point', body, onClose: () => app.refresh(), actions: {
    v: (el) => { v[el.dataset.k] = Number(el.dataset.v); sheet.update(body); }, c: (el) => { v.clothes = v.clothes === el.dataset.v ? null : el.dataset.v; sheet.update(body); },
    ok: async () => {
      if (FEELS.some(([k]) => v[k] == null)) { toast('Réponds aux quatre premières questions', 'info'); return; }
      const feel = [...(state.nutri.feel || []).filter((x) => x.date !== today()), { date: today(), ...v }]; const r = readFeel(feel, goal);
      await saveNutri({ feel, reviewAt: today(), ...(r.level === 'stop' ? { paused: true, show: false } : {}) }); done = r; sheet.update(body);
    },
    soft: async () => { await soften(); sheet.close(); }, end: () => sheet.close(),
  } });
}
async function soften() { const s = softer(state.nutri); await saveNutri({ ...s, softAt: today(), phaseAt: today() }); toast(s.paused ? 'Tu passes au maintien' : 'Rythme adouci'); }

export const energyActions = {
  nEdit() { editing = true; app.refresh(); window.scrollTo(0, 0); }, nCancel() { editing = false; app.refresh(); },
  async nSave() {
    const age = val('n-age'); const h = val('n-h'); const kg = val('n-kg'); const n = state.nutri; const flags = [...document.querySelectorAll('[name="n-flag"]:checked')].map((x) => x.value); const stop = flags.includes('ed') || flags.includes('pregnant');
    if (!stop && (!age || age < 10 || age > 110)) { toast('Vérifie ton âge', 'info'); return; }
    if (!stop && age >= 18 && (!h || h < 120 || h > 230)) { toast('Vérifie ta taille, en centimètres', 'info'); return; }
    if (!stop && age >= 18 && (!kg || kg < 30 || kg > 300)) { toast('Vérifie ton poids, en kilos', 'info'); return; }
    const need = await needsNow(); const goal = picked('n-goal') || 'keep'; const pace = Number(picked(`n-pace-${goal}`)) || null; const changed = goal !== n.goal || pace !== (n.pace ?? null);
    await saveProfile({ sex: picked('n-sex') || '', ...(age ? { age } : {}), ...(h ? { heightCm: h } : {}) });
    if (kg && kg >= 30 && kg <= 300 && kg !== need.kg) { const same = need.ms.find((m) => m.date === today()); await addMeasurement({ ...(same || {}), date: today(), weight: Math.round(kg * 10) / 10 }); }
    await saveNutri({ goal, pace, activity: Number(picked('n-act')) || 1.4, flags, sport: { mode: picked('n-sm') || 'auto', n: Math.min(14, Math.max(0, val('n-sn') || 0)), min: Math.min(240, Math.max(0, val('n-smin') || 0)), intensity: Number(picked('n-int')) || 2 }, setAt: n.setAt || today(), ...(changed || !n.phaseAt ? { phaseAt: today(), paused: false } : {}) });
    editing = false; app.refresh(); window.scrollTo(0, 0);
  },
  async nReview() { reviewSheet((await needsNow()).goal); },
  async nSoft() { await soften(); app.refresh(); },
  async nPause() { await saveNutri({ paused: true, phaseAt: today() }); toast('Tu passes au maintien'); app.refresh(); },
  async nResume() { await saveNutri({ paused: false, phaseAt: today() }); app.refresh(); },
};
export const energyChanges = {
  nForm(el) { if (el.name === 'n-goal') document.querySelectorAll('[data-pace]').forEach((x) => { x.hidden = x.dataset.pace !== el.value; }); },
  async nShow(el) { await saveNutri({ show: el.checked }); app.refresh(); },
};
