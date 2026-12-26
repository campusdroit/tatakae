// Feuille « Remplacer » : partagée par la bibliothèque, l'éditeur, la séance guidée et la séance en cours.
import { empty } from '../art/blank.js';
import { icon } from '../core/icons.js';
import { esc, openSheet } from '../core/ui.js';
import { animateFigures, exo } from '../art/figure.js';
import { EX, ZONES } from '../data/exercises.js';
import { DIFF } from '../data/library.js';
import { BODY } from '../data/injuries.js';
import { alternatives, FILTERS, REASONS, muscles, gearText } from '../core/training.js';

const TIER = { equiv: ['Équivalent', 'sage'], proche: ['Proche', 'sun'] };

export function altCard(x, action = 'choose', label = 'Choisir') {
  const e = x.e; const [t, c] = TIER[x.tier];
  return `<article class="alt"><button class="fg ${ZONES[e.zone].color}" data-a="peek" data-id="${e.id}" aria-label="Voir ${esc(e.name)} en action">${exo(e.id)}</button>
    <div class="grow"><h3>${esc(e.name)}</h3>
      <p class="tags"><span class="tag ${c}">${t}</span><span class="tag">${esc(gearText(e))}</span><span class="tag">${DIFF[e.lvl]}</span></p>
      <dl><dt>En commun</dt><dd>${esc(muscles(x.common))}</dd>
      ${x.lost.length ? `<dt>Moins ciblé</dt><dd>${esc(muscles(x.lost))}</dd>` : ''}
      ${x.plus.length ? `<dt>En plus</dt><dd>${esc(muscles(x.plus))}</dd>` : ''}
      <dt>Différences</dt><dd>${esc(x.diff.join(' '))} ${x.effort}.</dd></dl>
      ${action ? `<button class="btn secondary small" data-a="${action}" data-id="${e.id}">${label}</button>` : ''}</div></article>`;
}

export function peek(id) {
  const e = EX[id];
  openSheet({ title: esc(e.name), body: `${exo(id, { live: true, cls: 'sheet-fig' })}<ol class="steps">${e.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>${e.err.length ? `<h3 class="mini-h">Erreurs fréquentes</h3><ul class="dots">${e.err.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}${e.easier ? `<p><b>Plus facile.</b> ${esc(e.easier)}</p>` : ''}${e.warn ? `<p class="note coral"><span>${esc(e.warn)}</span></p>` : ''}` });
  animateFigures();
}

// onPick(newId, { reason, zone }) ; onDrop : retirer si rien ne convient ; onAll : transformer toute la séance
export function openReplace({ id, place = null, skip = [], init = null, sore = [], onPick, onDrop, onAll }) {
  const e = EX[id]; let reason = init?.reason || null; let filter = 'tout'; let zone = init?.zone || null;
  const chip = (a, v, l, on) => `<button class="chip" data-a="${a}" data-v="${v}" aria-pressed="${on}">${l}</button>`;
  const body = () => {
    const r = alternatives(id, { place: filter === 'tout' ? place : null, filter, reason, zone, skip, sore });
    return `<p class="muted">À la place de <b>${esc(e.name)}</b>${e.prim.length ? `, pour travailler ${esc(muscles(e.prim).toLowerCase())}` : ''}.</p>
      <h3 class="mini-h">Pourquoi ?</h3><div class="chips">${Object.entries(REASONS).map(([k, l]) => chip('reason', k, l, reason === k)).join('')}</div>
      ${reason === 'douleur' ? `<h3 class="mini-h">Où ?</h3><div class="chips">${BODY.map((b) => chip('zone', b.id, b.label, zone === b.id)).join('')}</div>
        <p class="note coral" style="margin-top:var(--sp-3)"><span>Si la douleur est vive ou inhabituelle, arrête la séance et demande un avis médical.</span></p>` : ''}
      <h3 class="mini-h">Avec quoi ?</h3><div class="chips">${Object.entries(FILTERS).map(([k, f]) => chip('filter', k, f.label, filter === k)).join('')}</div>
      <div style="margin-top:var(--sp-3)">${reason === 'douleur' && !zone ? empty('Indique la zone gênée pour voir des exercices qui ne la sollicitent pas.', { art: 'loupe', row: true }) : `
        ${r.unknown ? empty('Cet exercice a été ajouté à la main : je ne peux pas calculer d’équivalent fiable.', { art: 'loupe', row: true }) : r.none ? '<p class="note"><span><b>Aucun équivalent fiable</b> avec ces critères. Mieux vaut passer cet exercice que le remplacer par un mouvement qui ne travaille pas les mêmes muscles.</span></p>' : `${r.noEquiv ? '<p class="note" style="margin:var(--sp-2) 0 var(--sp-1)"><span>Pas d’équivalent exact ici : ces mouvements sont proches, mais différents.</span></p>' : ''}${r.list.slice(0, 8).map((x) => altCard(x)).join('')}`}
        ${r.excluded.length ? `<p class="hint" style="margin-top:var(--sp-3)">${r.excluded.length > 1 ? `${r.excluded.length} exercices écartés` : '1 exercice écarté'} : ${esc([...new Set(r.excluded.map((x) => x.why))].join(' ; ').toLowerCase())}.</p>` : ''}`}
      </div>
      <div class="stack-sm" style="margin-top:var(--sp-4)">${onAll ? `<button class="btn secondary block" data-a="all">${icon('refresh')} Adapter toute la séance</button>` : ''}${onDrop ? '<button class="btn secondary block" data-a="drop">Passer cet exercice</button>' : ''}</div>`;
  };
  const s = openSheet({
    title: 'Remplacer', wide: true, body,
    actions: {
      reason: (el) => { reason = reason === el.dataset.v ? null : el.dataset.v; if (reason === 'maison' && FILTERS[filter].place === 'salle') filter = 'tout'; s.update(body); },
      zone: (el) => { zone = el.dataset.v; s.update(body); },
      filter: (el) => { filter = el.dataset.v; s.update(body); },
      peek: (el) => peek(el.dataset.id),
      choose: async (el) => { s.close(); await onPick(el.dataset.id, { reason, zone }); },
      drop: async () => { s.close(); await onDrop({ reason, zone }); },
      all: () => { s.close(); onAll(reason, zone); },
    },
  });
}
