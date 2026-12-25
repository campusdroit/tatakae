// Coach local : comprend quelques intentions simples et répond à partir de TES
// données, sans IA et sans réseau. Les réponses restent prudentes et bienveillantes.
import { esc } from '../core/ui.js';
import { R } from '../data/recipes.js';
import { WK } from '../data/workouts.js';

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const has = (q, words) => words.some((w) => q.includes(w));
const fmt1 = (n) => (n == null ? '—' : n.toLocaleString('fr-FR', { maximumFractionDigits: 1 }));

export const QUICK_QUESTIONS = [
  'Mon bilan de la semaine',
  'Je n’ai pas la motivation',
  'Reprendre après une pause',
  'Une idée de repas rapide',
  'Faire mes courses avec 20 €',
  'J’ai seulement 10 minutes',
  'J’ai mal quelque part',
  'Je manque d’énergie',
  'Comment avoir un ventre plus tonique ?',
];

function weekly(c) {
  const w = c.week;
  const parts = [];
  parts.push(`<p>Voici ta semaine jusqu’ici :</p><ul>
    <li><b>${w.sessions}</b> séance(s) ou activité(s) sur ${w.goals.sessions} visée(s)</li>
    <li><b>${w.checkins}</b> check-in(s) sur ${w.goals.checkins}</li>
    <li><b>${w.waterDays}</b> jour(s) avec l’objectif d’eau atteint, sur ${w.goals.waterDays}</li></ul>`);
  if (c.avg14.energy != null) parts.push(`<p>Sur 14 jours, ton énergie moyenne est de <b>${fmt1(c.avg14.energy)}/5</b>${c.avg14.sleep != null ? ` et tu dors en moyenne <b>${fmt1(c.avg14.sleep)} h</b>` : ''}.</p>`);
  const done = Object.values(w.done).filter(Boolean).length;
  parts.push(`<p>${done === 3 ? 'Tes trois objectifs de la semaine sont atteints.' : done ? 'Tu as déjà coché une partie de tes objectifs. Le reste n’est pas une obligation, c’est une possibilité.' : 'La semaine n’est pas finie, et une seule séance courte suffit à la rendre positive.'}</p>`);
  return parts.join('');
}

function motivation(c) {
  const wk = c.plannedToday ? WK[c.plannedToday] : WK.A;
  return `<p>C’est complètement normal de ne pas avoir envie. La motivation arrive souvent <b>après</b> avoir commencé, pas avant.</p>
    <p>Une proposition sans pression :</p>
    <ul><li>Mets juste ta tenue et déroule ton tapis.</li>
    <li>Lance la <b>séance minimale</b> « ${esc(wk.name)} » (5 à 10 min).</li>
    <li>Si au bout de 3 minutes tu veux arrêter, tu arrêtes. Ça comptera quand même.</li></ul>
    <p><a href="#/seance/${wk.id}/mini">Lancer la séance minimale</a></p>`;
}

function comeback(c) {
  return `<p>Bon retour. ${c.daysAway != null && c.daysAway > 0 ? `Ça fait ${c.daysAway} jour(s) : ` : ''}rien n’est perdu, tes points et tes progrès sont toujours là.</p>
    <p>Plan de reprise sur une semaine :</p>
    <ul><li><b>Jour 1</b> : séance minimale (5-10 min), au choix.</li>
    <li><b>Jour 3</b> : séance courte, ou 20 min de marche dehors.</li>
    <li><b>Jour 5-6</b> : une séance courte ou complète selon ton énergie.</li></ul>
    <p>Pour cette semaine, pourquoi ne pas baisser ton objectif à 1 séance dans les réglages ? Le réussir fait plus de bien que viser trop haut.</p>`;
}

function meal(c) {
  const ideas = (c.todayMeals || []).map((m) => R[m]).filter(Boolean);
  return `<p>${ideas.length ? `Au menu aujourd’hui : <b>${ideas.map((r) => esc(r.name)).join('</b> et <b>')}</b>.` : ''} Si tu n’as pas le courage :</p>
    <ul><li>Œufs brouillés, pain, tomate (5 min)</li>
    <li>Pâtes + petits pois surgelés + parmesan (10 min)</li>
    <li>Wrap dinde + fromage blanc aux herbes + salade (3 min)</li>
    <li>Fromage blanc + banane + avoine : oui, c’est un vrai repas</li></ul>
    <p>Manger simple maintenant vaut mieux que manger très tard. <a href="#/nutrition/planb">Voir le plan B</a></p>`;
}

function shortTime(c) {
  const wk = c.plannedToday ? WK[c.plannedToday] : WK.C;
  return `<p>10 minutes, c’est largement suffisant pour que ça compte.</p>
    <p>Je te propose la <b>séance minimale « ${esc(wk.name)} »</b> : échauffement court, un tour de circuit, retour au calme.</p>
    <p><a href="#/seance/${wk.id}/mini">C’est parti</a></p>
    <p class="subtle">Autre option : 10 min de marche rapide dehors, puis note-la dans Sport → Activité.</p>`;
}

function pain() {
  return `<p><b>Arrête l’exercice qui fait mal</b>, sans culpabiliser. Une douleur n’est pas quelque chose à « pousser ».</p>
    <ul><li>Pendant une séance, utilise le bouton <b>Inconfort</b> : l’exercice sera remplacé ou retiré.</li>
    <li>Note la zone dans <a href="#/sport/blessures">Sport, Blessures</a> : les prochaines séances s’adapteront.</li>
    <li>Si la douleur persiste, revient, ou s’accompagne d’un gonflement ou d’une instabilité : <b>parles-en à un médecin ou à un kiné</b> avant de reprendre.</li></ul>
    <p class="subtle">Je ne suis pas un professionnel de santé : je ne peux pas évaluer une blessure.</p>`;
}

function tired(c) {
  return `<p>C’est bon à savoir. ${c.avg14.sleep != null ? `Tu dors en moyenne ${fmt1(c.avg14.sleep)} h ces deux dernières semaines.` : ''}</p>
    <ul><li>Aujourd’hui, une séance <b>minimale</b> ou des étirements suffisent largement — ou du repos, c’est aussi un choix valable.</li>
    <li>Un grand verre d’eau et un repas avec des protéines peuvent aider.</li>
    <li>Ce soir : écran coupé 30 min avant de dormir, si possible.</li></ul>
    <p class="subtle">Si la fatigue dure plusieurs semaines, un avis médical peut être utile.</p>`;
}

function belly() {
  return `<p>Bonne question ! On ne peut pas « cibler » la perte de gras sur une zone précise. Ce qui fonctionne, c’est la combinaison de :</p>
    <ul><li><b>Renforcement régulier</b> (tes séances B « Centre & posture » sculptent la sangle abdominale en profondeur)</li>
    <li><b>Activité globale</b> : séances C, marche, tout ce qui te fait bouger</li>
    <li><b>Alimentation variée</b> avec assez de protéines et de légumes, sans te priver</li>
    <li><b>Sommeil</b> et gestion du stress — ils jouent plus qu’on ne le croit</li></ul>
    <p>Les résultats se voient en semaines et en mois, souvent d’abord sur les mensurations et les photos, avant la balance.</p>`;
}

function water(c) {
  return `<p>Aujourd’hui : <b>${c.waterToday} verre(s)</b> sur ${c.waterGoal}. Astuces : une bouteille toujours visible, un verre à chaque repas, un verre au réveil. Les tisanes comptent aussi.</p>`;
}

function help() {
  return `<p>Je suis ton coach local. Je ne suis pas (encore) une IA, mais je connais tes données et je peux t’aider à :</p>
    <ul><li>faire le bilan de ta semaine</li><li>retrouver la motivation ou reprendre après une pause</li>
    <li>trouver un repas rapide</li><li>adapter ta séance à ton temps ou ton énergie</li><li>réagir à une douleur</li></ul>
    <p>Choisis une question ci-dessous, ou écris avec tes mots.</p>`;
}

// « J'ai 20 € pour mes courses cette semaine »
function budget(q) {
  const m = q.match(/(\d+(?:[.,]\d+)?) ?(?:€|euros?|balles)/); const n = m && m[1].replace(',', '.');
  return `<p>${n ? `Avec <b>${n.replace('.', ',')} €</b>, je peux te` : 'Je peux te'} composer des menus et la liste de courses qui va avec, en tenant compte de tes placards et de tes repas pris ailleurs.</p>
    <p><a href="#/nutrition/budget${n ? `?montant=${n}` : ''}">Composer mes courses</a></p>
    <p class="subtle">Les prix sont des estimations à partir de relevés réels, pas les prix du jour.</p>`;
}

function outside() {
  return `<p>Aucun souci, ton planning s’adapte. Touche le repas concerné et choisis CROUS, restaurant, commande… Les ingrédients devenus inutiles quittent la liste de courses, tes autres repas ne bougent pas.</p>
    <p><a href="#/nutrition/planning">Ouvrir le planning</a></p>`;
}

// Énergie, portions, déficit : informer, et passer la main dès qu'il est question de souffrance
function foodCare() {
  return `<p>Merci d’en parler. Un repas plus copieux ou une journée compliquée n’appellent ni punition, ni repas sauté, ni sport pour compenser. Au prochain repas, mange normalement.</p>
    <p>Si ces pensées reviennent souvent, ou si tu te fais vomir ou te prives, parles-en à un médecin. En France, <b>Anorexie Boulimie Info Écoute</b> répond au <a href="tel:+33969325900">09 69 325 900</a>.</p>`;
}
function energyTalk() {
  return `<p>Ton corps dépense de l’énergie au repos, dans tes journées et pendant le sport. Un déficit <b>modéré</b>, tenu sur plusieurs semaines, fait puiser le reste dans les réserves. Trop fort, il fatigue et fait perdre du muscle.</p>
    <p><a href="#/nutrition/besoins">Estimer mes besoins</a> · <a href="#/nutrition/portions">Reconnaître les portions</a></p>
    <p class="subtle">Ce sont des estimations, pas un avis médical.</p>`;
}

export function localAnswer(question, c) {
  const q = norm(question);
  if (has(q, ['vomir', 'vomi', 'boulimi', 'anorexi', 'sauter un repas', 'sauter le', 'sauter des repas', 'jeuner', 'trop mange', 'craque', 'compenser', 'culpabilis', 'me priver'])) return foodCare();
  if (has(q, ['calorie', 'deficit', 'portion', 'metabolisme', 'proteine', 'maigrir', 'perdre du poids', 'perdre du gras', 'besoins'])) return energyTalk();
  if (/\d ?(€|euros?)/.test(q) || has(q, ['budget', 'pas cher', 'moins cher', 'economique'])) return budget(q);
  if (has(q, ['crous', 'resto', 'restaurant', 'fast-food', 'fast food', 'dehors', 'exterieur', 'je commande', 'livraison'])) return outside();
  if (has(q, ['genou', 'douleur', 'mal ', 'mal au', 'blessure', 'blesse', 'epaule', 'cheville', 'poignet', 'ligament'])) return pain();
  if (has(q, ['bilan', 'semaine', 'resume', 'progres', 'ou j en suis', 'stat'])) return weekly(c);
  if (has(q, ['reprendre', 'reprise', 'pause', 'arrete', 'abandonne', 'longtemps'])) return comeback(c);
  if (has(q, ['motivation', 'flemme', 'envie', 'procrastin', 'courage pour le sport', 'pas motivee'])) return motivation(c);
  if (has(q, ['repas', 'manger', 'menu', 'recette', 'diner', 'dejeuner', 'faim', 'cuisine', 'courses'])) return meal(c);
  if (has(q, ['minute', 'temps', 'rapide', 'court', 'pressee'])) return shortTime(c);
  if (has(q, ['fatigu', 'epuise', 'sommeil', 'dormi', 'dormir', 'energie'])) return tired(c);
  if (has(q, ['ventre', 'abdo', 'bras', 'silhouette', 'maigrir', 'perdre', 'gras'])) return belly();
  if (has(q, ['eau', 'boire', 'hydrat'])) return water(c);
  return help();
}
