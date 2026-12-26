// Pas et sommeil : coller ce que le raccourci iPhone a copié, vérifier, enregistrer.
import { parseHealth } from '../integrations/health.js';
import { allDays, updateDay } from '../core/state.js';
import { today, addDays, shortDate, longDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { esc, fmtNum, openSheet, toast } from '../core/ui.js';
import { lineChart } from '../core/charts.js';
import { banner, page, sec } from '../core/layout.js';
import { app } from '../app.js';

const hours = (n) => `${fmtNum(n)} h`;
export const stepDays = (days) => days.filter((d) => d.health?.steps != null).sort((a, b) => a.id.localeCompare(b.id));

export async function healthView() {
  const days = await allDays(); const from = addDays(today(), -30);
  const st = stepDays(days).filter((d) => d.id >= from); const sl = days.filter((d) => d.id >= from && d.health?.sleepHours != null).sort((a, b) => a.id.localeCompare(b.id));
  const recipe = (type, name, text, extra) => `<ol class="steps">
    <li>Dans l’app <b>Raccourcis</b>, touche <b>+</b> et appelle le raccourci « ${name} ».</li>
    <li>Cherche « santé » et ajoute <b>Rechercher des échantillons de santé</b>. Type : <b>${type}</b>. Date de début : <b>dans les 7 derniers jours</b>. ${extra}</li>
    <li>Ajoute <b>Répéter avec chaque élément</b>.</li>
    <li>À l’intérieur de la répétition, ajoute <b>Texte</b> et compose : ${text}<br><span class="subtle">Les cases sont l’élément répété : touche-le pour choisir le détail à afficher.</span></li>
    <li>Tout en bas, après la répétition, ajoute <b>Copier dans le presse-papiers</b>, avec <b>Résultats de la répétition</b>.</li></ol>`;
  const v = (x) => `<span class="tag">${x}</span>`;
  return page(banner({ tone: 'plain', back: 'reglages', title: 'Pas et sommeil', sub: 'Depuis l’app Santé de ton iPhone, quand tu le décides.' }), `
    <section class="sec"><button class="btn block" data-a="hePaste">${icon('plus')} Coller mes données</button>
      <p class="hint" style="margin-top:var(--sp-3)">Lance d’abord ton raccourci, puis reviens ici. Rien ne passe par Internet : le raccourci copie, TATAKAE colle.</p></section>
    ${st.length ? sec('Mes pas', lineChart(st.map((d) => ({ x: d.id, y: d.health.steps })), { color: 'var(--coral)', decimals: 0, yMin: 0, label: 'Pas par jour' })) : ''}
    ${sl.length ? sec('Mon sommeil', lineChart(sl.map((d) => ({ x: d.id, y: d.health.sleepHours })), { color: 'var(--dusk)', unit: ' h', label: 'Heures de sommeil' })) : ''}
    ${sec('Créer le raccourci des pas', `<p class="muted">À faire une seule fois, environ cinq minutes. Les intitulés peuvent changer un peu selon ta version d’iOS.</p>${recipe('Pas', 'Mes pas', `pas ${v('Date de début')} = ${v('Valeur')}`, 'Regrouper par : <b>jour</b>.')}
      <p class="note" style="margin-top:var(--sp-3)"><span>La première fois, l’iPhone demande l’accès à Santé : accepte seulement les pas. Compare ensuite un jour avec l’app Santé. Si le total est trop grand, vérifie le regroupement par jour.</span></p>`)}
    ${sec('Et le sommeil, si tu veux', `<details><summary class="link">Voir les étapes</summary><div style="margin-top:var(--sp-3)">${recipe('Sommeil', 'Mon sommeil', `sommeil ${v('Date de fin')} = ${v('Durée')} ${v('Valeur')}`, 'Sans regroupement.')}<p class="hint">Une nuit déjà notée à la main dans Bien-être n’est pas remplacée.</p></div></details>`)}`);
}

function review(text) {
  const { list, skipped } = parseHealth(text);
  if (!list.length) return manual('Je n’ai pas reconnu de pas ni de sommeil. Chaque ligne doit commencer par « pas » ou « sommeil ».', text);
  openSheet({ title: 'C’est bien ça ?', body: `<div class="list">${list.slice(0, 31).map((d) => `<div class="list-item"><span class="grow nm">${esc(d.date === today() ? 'Aujourd’hui' : longDate(d.date))}</span><span class="num">${[d.steps != null && `${fmtNum(d.steps, 0)} pas`, d.sleepHours != null && hours(d.sleepHours)].filter(Boolean).join(', ')}</span></div>`).join('')}</div>
      ${list.length > 31 ? `<p class="hint">Et ${list.length - 31} jours plus anciens.</p>` : ''}${skipped ? `<p class="hint">${skipped} ligne${skipped > 1 ? 's' : ''} non comprise${skipped > 1 ? 's' : ''}, laissée${skipped > 1 ? 's' : ''} de côté.</p>` : ''}
      <button class="btn block" style="margin-top:var(--sp-4)" data-a="heSave">Enregistrer</button>`,
  actions: { async heSave(el) {
    el.disabled = true;
    const oldest = list[list.length - 1].date; // la fenêtre du raccourci peut couper ce jour-là en deux : ne jamais y réduire un total connu
    for (const { date, ...v } of list) await updateDay(date, (x) => {
      const old = x.health || {}; const next = { ...old, ...v };
      if (date === oldest && date !== today()) for (const k of ['steps', 'sleepHours']) if (old[k] > next[k]) next[k] = old[k];
      x.health = next;
    });
    document.querySelector('.sheet:not(.closing) [data-a=__close]')?.click(); toast('Données enregistrées'); app.refresh();
  } } });
}
function manual(msg, text = '') {
  openSheet({ title: 'Coller ici', body: `<p class="muted">${esc(msg)}</p><textarea id="he-t" class="input" rows="6" aria-label="Données copiées" placeholder="pas 25/12/2026 = 8432">${esc(text.slice(0, 2000))}</textarea><button class="btn block" style="margin-top:var(--sp-3)" data-a="heRead">Continuer</button>`,
    actions: { heRead() { const t = document.getElementById('he-t').value; document.querySelector('.sheet:not(.closing) [data-a=__close]')?.click(); review(t); } } });
}
export const healthActions = {
  async hePaste() {
    let t = '';
    try { t = await navigator.clipboard.readText(); } catch (_) { manual('Appuie longtemps dans la case, puis « Coller ».'); return; }
    if (t.trim()) review(t); else manual('Rien n’a été copié pour l’instant. Lance ton raccourci, ou colle le texte ici.');
  },
};

// Accueil : visible seulement quand des pas ont déjà été importés. Pas d'objectif, pas de jugement.
export function stepsCard(days) {
  const all = stepDays(days); if (!all.length) return '';
  const last = all[all.length - 1]; const wk = all.filter((d) => d.id >= addDays(today(), -7) && d.id < today());
  const mean = wk.length ? Math.round(wk.reduce((s, d) => s + d.health.steps, 0) / wk.length) : null;
  return sec('Mes pas', `<div class="facts" style="grid-template-columns:repeat(2,1fr)"><div><b>${fmtNum(last.health.steps, 0)}</b><span>${last.id === today() ? 'aujourd’hui, au dernier import' : `le ${esc(shortDate(last.id))}`}</span></div>${mean != null ? `<div><b>${fmtNum(mean, 0)}</b><span>par jour en moyenne, 7 derniers jours</span></div>` : ''}</div>`, { link: '<a class="link" href="#/reglages/sante">Mettre à jour</a>' });
}
