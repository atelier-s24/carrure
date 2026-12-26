// Tous les calculs de l'appli. Aucune donnée ne sort du téléphone.
let S = null;
const NEUF = () => ({v:1, debut:null, p:null, poids:[], mens:[], sante:{}, manger:{}, seances:[], progs:[], exos:{}, bilans:[], sem:{}, dettes:[], pauses:[], hab:{}, defis:[], objs:[], favs:[], xp:0, journal:[], course:{}, sauve:null});
const CLE = "carrure-1";
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); return true; } catch (e) { return false; } };
const ouvrir = () => { try { S = Object.assign(NEUF(), JSON.parse(localStorage.getItem(CLE) || "{}")); } catch (e) { S = NEUF(); } };

const borne = (x, a, b) => Math.min(b, Math.max(a, x));
const arr = (x, n = 0) => { const k = 10 ** n; return Math.round(x * k) / k; };
const moy = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
const somme = l => l.reduce((a, b) => a + b, 0);
const nb = (x, n = 0) => x == null || isNaN(x) ? "–" : Number(x).toLocaleString("fr-FR", {minimumFractionDigits:n, maximumFractionDigits:n});
const p2 = n => String(n).padStart(2, "0");
const jour = (d = new Date()) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
const enDate = s => new Date(s + "T12:00:00");
const plus = (s, n) => { const d = enDate(s); d.setDate(d.getDate() + n); return jour(d); };
const ecart = (a, b) => Math.round((enDate(b) - enDate(a)) / 864e5);
const lundi = (s = jour()) => plus(s, -((enDate(s).getDay() + 6) % 7));
const dateFr = (s, o = {day:"numeric", month:"long"}) => enDate(s).toLocaleDateString("fr-FR", o);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const EX = id => EXOS[id] || S.exos[id] || ["Exercice supprimé", "x", "", "", "", "reps", 8, 12, 90, 1, ""];
const mus = t => t ? t.split(" ") : [];

/* ---------- Corps ---------- */
const age = () => new Date().getFullYear() - S.p.annee;
const mineur = () => age() < 18;
const poidsTri = () => S.poids.slice().sort((a, b) => a.d < b.d ? -1 : 1);
// Tendance : moyenne lissée, pour ignorer l'eau et le sel d'un jour à l'autre
function tendance() {
  const l = poidsTri(); let t = null, av = null;
  return l.map(x => { if (t == null) t = x.kg; else { const a = 1 - Math.pow(0.9, Math.max(1, ecart(av, x.d))); t += a * (x.kg - t); } av = x.d; return {d:x.d, kg:x.kg, t:arr(t, 2)}; });
}
const poidsActuel = () => { const t = tendance(); return t.length ? t[t.length - 1].t : null; };
const dernierPoids = () => { const l = poidsTri(); return l.length ? l[l.length - 1] : null; };
// Pente en kg par jour (droite des moindres carrés)
function pente(jours = 28) {
  const l = poidsTri().filter(x => ecart(x.d, jour()) <= jours);
  if (l.length < 4 || ecart(l[0].d, l[l.length - 1].d) < 10) return null;
  const xs = l.map(x => ecart(l[0].d, x.d)), mx = moy(xs), my = moy(l.map(x => x.kg));
  return somme(xs.map((x, i) => (x - mx) * (l[i].kg - my))) / somme(xs.map(x => (x - mx) ** 2));
}
const imc = (kg = poidsActuel()) => kg / (S.p.taille / 100) ** 2;
const mensAct = k => { const l = S.mens.filter(m => m[k]).sort((a, b) => a.d < b.d ? -1 : 1); return l.length ? l[l.length - 1][k] : null; };
function grasMetre(m) {
  const h = S.p.taille, L = Math.log10; let v = null;
  if (S.p.sexe === "h" && m.taille && m.cou && m.taille > m.cou) v = 495 / (1.0324 - 0.19077 * L(m.taille - m.cou) + 0.15456 * L(h)) - 450;
  if (S.p.sexe === "f" && m.taille && m.cou && m.hanches && m.taille + m.hanches > m.cou) v = 495 / (1.29579 - 0.35004 * L(m.taille + m.hanches - m.cou) + 0.221 * L(h)) - 450;
  return v == null || !isFinite(v) ? null : borne(arr(v, 1), 3, 60);
}
// Meilleure estimation du taux de gras : mètre ruban, sinon analyse photo, sinon formule d'après l'IMC
function gras() {
  const m = S.mens.slice().sort((a, b) => a.d < b.d ? 1 : -1).find(x => grasMetre(x) != null);
  if (m) return {v:grasMetre(m), marge:4, src:"mètre ruban", d:m.d};
  const b = S.bilans.slice().reverse().find(x => x.gras && x.gras.min);
  if (b) return {v:(b.gras.min + b.gras.max) / 2, marge:Math.max(3, (b.gras.max - b.gras.min) / 2), src:"analyse photo", d:b.d};
  if (!poidsActuel()) return null;
  return {v:borne(arr(1.2 * imc() + 0.23 * age() - 10.8 * (S.p.sexe === "h" ? 1 : 0) - 5.4, 1), 5, 55), marge:6, src:"formule IMC et âge", d:null};
}
function zoneGras(v) { const f = S.p.sexe === "f" ? 8 : 0; return v < 8 + f ? "très bas" : v < 14 + f ? "sec" : v < 20 + f ? "dans la moyenne" : v < 25 + f ? "un peu élevé" : "élevé"; }
function maigre() { const g = gras(), kg = poidsActuel(); if (!g) return null; const m = kg * (1 - g.v / 100); const ffmi = m / (S.p.taille / 100) ** 2 + 6.1 * (1.8 - S.p.taille / 100); return {kg:arr(m, 1), ffmi:arr(ffmi, 1), gras:arr(kg - m, 1)}; }
// Silhouette : rapports mesurés, jamais une étiquette « ectomorphe » qui déciderait à ta place
function morpho() {
  const r = [], ph = dernieresMesuresPhoto(); let nom = null, detail = "";
  const poignet = mensAct("poignet"), h = S.p.taille;
  if (poignet) { const q = h / poignet, f = S.p.sexe === "f" ? 0.6 : 0; r.push(["Ossature", q > 10.4 + f ? "fine" : q < 9.6 + f ? "large" : "moyenne", "taille ÷ poignet = " + nb(q, 1)]); }
  const ep = mensAct("epaules"), ta = mensAct("taille"), ha = mensAct("hanches");
  let v = ep && ta ? ep / ta : null, src = "mètre ruban";
  if (!v && ph && ph.epTaille) { v = ph.epTaille / 1.15; src = "photo"; }
  if (v) { nom = v >= 1.5 ? "V marqué" : v >= 1.35 ? "V léger" : v >= 1.2 ? "plutôt droit" : "centré sur la taille"; detail = "épaules ÷ taille = " + nb(src === "photo" ? v * 1.15 : v, 2) + " (" + src + ")"; r.push(["Silhouette", nom, detail]); }
  if (ta) { const q = ta / h; r.push(["Tour de taille", q < 0.4 ? "bas" : q < 0.5 ? "bon" : q < 0.6 ? "à réduire" : "trop élevé", "taille ÷ hauteur = " + nb(q, 2) + ", repère santé sous 0,50"]); }
  if (ta && ha) r.push(["Taille et hanches", nb(ta / ha, 2), "rapport taille ÷ hanches"]);
  const m = maigre(); if (m && S.p.sexe === "h") r.push(["Masse musculaire", m.ffmi < 18.5 ? "à construire" : m.ffmi < 20.5 ? "normale" : m.ffmi < 22.5 ? "bien développée" : "très développée", "indice de masse maigre " + nb(m.ffmi, 1)]);
  if (m && S.p.sexe === "f") r.push(["Masse musculaire", m.ffmi < 14.5 ? "à construire" : m.ffmi < 16.5 ? "normale" : m.ffmi < 18.5 ? "bien développée" : "très développée", "indice de masse maigre " + nb(m.ffmi, 1)]);
  return r;
}
const dernieresMesuresPhoto = () => { const l = (S.photos || []).filter(x => x.m && x.m.epTaille).sort((a, b) => a.d < b.d ? 1 : -1); return l.length ? l[0].m : null; };

/* ---------- Métabolisme ---------- */
const PAS_DEF = {assis:4000, debout:7500, physique:12000};
function pasMoyens() { const l = []; for (let i = 1; i <= 14; i++) { const x = S.sante[plus(jour(), -i)]; if (x && x.pas > 500) l.push(x.pas); } return l.length >= 3 ? {v:moy(l), reel:true} : {v:PAS_DEF[S.p.act], reel:false}; }
const nPlan = () => (S.p.nSalle || 0) + (S.p.nStreet || 0);
function bmr() {
  const kg = poidsActuel(), g = gras();
  if (g && g.src === "mètre ruban") return {v:Math.round(370 + 21.6 * kg * (1 - g.v / 100)), f:"Katch-McArdle (avec ton taux de gras)"};
  return {v:Math.round(10 * kg + 6.25 * S.p.taille - 5 * age() + (S.p.sexe === "h" ? 5 : -161)), f:"Mifflin-St Jeor"};
}
const kcalJour = d => somme((S.manger[d] || []).map(x => x.k));
const protJour = d => somme((S.manger[d] || []).map(x => x.p));
function depense() {
  const kg = poidsActuel(), b = bmr(), pas = pasMoyens();
  const recentes = S.seances.filter(s => ecart(s.d, jour()) < 28);
  const parSem = S.debut && ecart(S.debut, jour()) >= 14 ? recentes.length / Math.min(4, ecart(S.debut, jour()) / 7) : nPlan();
  const base = Math.round(b.v * 1.2), marche = Math.round(pas.v * 0.00038 * kg), sport = Math.round(parSem * 4 * kg / 7);
  const theo = base + marche + sport;
  let v = theo, mode = "formule", conf = 0;
  const pt = pente(28), jours = [];
  for (let i = 1; i <= 28; i++) { const k = kcalJour(plus(jour(), -i)); if (k > theo * 0.55) jours.push(k); }
  if (pt != null && jours.length >= 12) {
    const obs = moy(jours) - pt * 7700; conf = borne(jours.length / 24, 0, 1) * 0.8;
    if (obs > theo * 0.65 && obs < theo * 1.45) { v = Math.round(theo * (1 - conf) + obs * conf); mode = "tes vraies données"; }
  }
  return {v, theo, base, marche, sport, bmr:b.v, formule:b.f, pas:Math.round(pas.v), pasReel:pas.reel, mode, conf, joursNotes:jours.length};
}
const MAXI = () => { const n = S.p.niveau; return {perte:1, masse:[0.5, 0.35, 0.2][n], cPerte:0.7, cMasse:[0.4, 0.25, 0.12][n]}; };
const plancher = () => Math.max(bmr().v, S.p.sexe === "h" ? 1500 : 1200);
// Rythme possible, en % du poids par semaine, compte tenu des limites de sécurité
function rythmeReel(sens, voulu) {
  const kg = poidsActuel(), d = depense().v, brut = voulu / 100 * kg * 7700 / 7;
  const delta = sens < 0 ? Math.min(brut, d * 0.25, Math.max(0, d - plancher())) : Math.min(brut, d * 0.15);
  return {delta, pct:delta * 7 / 7700 / kg * 100};
}
function semainesPour(kg0, kg1, pct) { if (!pct) return Infinity; const r = 1 + (kg1 < kg0 ? -1 : 1) * pct / 100; return Math.log(kg1 / kg0) / Math.log(r); }
function avisPoids(cible, date) {
  const kg = poidsActuel(), M = MAXI(), sens = cible < kg ? -1 : 1, diff = Math.abs(cible - kg), ic = imc(cible);
  if (S.p.suivi || mineur()) return {n:"non", titre:"Pas d'objectif de poids", txt:mineur() ? "Avant 18 ans, le corps grandit encore. L'appli reste sur la force, la technique et l'assiette. Pour un objectif de poids, vois ton médecin." : "Tu es suivi pour ta santé : l'objectif de poids se décide avec ton médecin. L'appli garde ton poids stable."};
  if (ic < 18.5) return {n:"non", titre:"Non", txt:"À " + nb(cible, 1) + " kg, tu serais sous le poids santé pour " + S.p.taille + " cm. Minimum : " + nb(Math.ceil(18.5 * (S.p.taille / 100) ** 2 * 2) / 2, 1) + " kg."};
  if (diff < 0.5) return {n:"oui", titre:"Déjà atteint", txt:"Tu y es. Garde ce poids et vise un objectif de force."};
  const cons = rythmeReel(sens, sens < 0 ? M.cPerte : M.cMasse), maxi = rythmeReel(sens, sens < 0 ? M.perte : M.masse);
  const sCons = Math.ceil(semainesPour(kg, cible, cons.pct)), sMin = Math.ceil(semainesPour(kg, cible, maxi.pct)), dCons = isFinite(sCons) ? plus(jour(), sCons * 7) : null;
  if (!dCons) return {n:"non", titre:"Pas réalisable ainsi", txt:"Il faudrait manger sous ton minimum de sécurité. Marche plus avant de baisser l'assiette."};
  const muscle = sens > 0 ? " Une partie sera du gras et de l'eau : c'est normal." : " Garde tes séances et tes protéines, sinon tu perds aussi du muscle.";
  if (!date) return {n:"oui", titre:"Réalisable", txt:"Au rythme conseillé, compte environ " + sCons + " semaines." + muscle, date:dCons, semaines:sCons, pct:cons.pct};
  const dispo = ecart(jour(), date) / 7, besoin = Math.abs(Math.log(cible / kg) / Math.max(dispo, 0.1)) * 100, q = {date:dCons, semaines:sCons, besoin, dispo};
  if (dispo < 1) return {...q, n:"non", titre:"Date trop proche", txt:"Choisis une date plus lointaine. Date réaliste : " + dateFr(dCons, {day:"numeric", month:"long", year:"numeric"}) + "."};
  const phrase = "Il faudrait " + (sens < 0 ? "perdre " : "prendre ") + nb(diff / dispo, 2) + " kg par semaine. ";
  if (besoin <= cons.pct * 1.08) return {...q, n:"oui", titre:"Réalisable", txt:phrase + "C'est dans le bon rythme." + muscle, pct:Math.max(besoin, 0.15)};
  if (besoin <= maxi.pct * 1.05) return {...q, n:"dur", titre:"Ambitieux", txt:phrase + "Possible, mais il faudra presque zéro écart. Date confortable : " + dateFr(dCons, {day:"numeric", month:"long", year:"numeric"}) + ".", pct:besoin};
  return {...q, n:"non", titre:"Pas réalisable à cette date", txt:phrase + (sens < 0 ? "Trop vite : tu perdrais du muscle et tu reprendrais." : "Trop vite : le surplus partirait en gras.") + (sMin < sCons ? " Au plus tôt : " + sMin + " semaines." : "") + " Date conseillée : " + dateFr(dCons, {day:"numeric", month:"long", year:"numeric"}) + ".", pct:cons.pct};
}
// Objectifs du jour : calories, protéines, lipides, glucides
function cible() {
  const kg = poidsActuel(), D = depense(), but = S.p.suivi || mineur() ? "maintien" : S.p.but; let k = D.v, r = 0, note = "";
  if (but === "perte" || but === "masse") {
    const sens = but === "perte" ? -1 : 1, M = MAXI(); let v = sens < 0 ? M.cPerte : M.cMasse;
    if (S.p.cible && (S.p.cible - kg) * sens > 0.4) { if (S.p.date) { const a = avisPoids(S.p.cible, S.p.date); if (a.pct) v = borne(a.pct, 0.15, sens < 0 ? M.perte : M.masse); } }
    else if (S.p.cible) { v = 0; note = "Objectif atteint : l'appli te met en maintien. Choisis la suite dans Profil."; }
    const x = rythmeReel(sens, v); k += sens * x.delta; r = sens * x.pct;
    if (sens < 0 && k <= plancher() + 5) note = "Tu es au minimum de sécurité : l'appli ne descend pas plus bas.";
  }
  if (but === "recomp") { k = Math.max(plancher(), k * 0.93); r = -0.1; }
  // Sans repas notés : on corrige avec la balance
  let corr = 0; const pt = pente(28), nEnt = somme(Array.from({length:28}, (_, i) => S.manger[plus(jour(), -i)] ? 1 : 0));
  if (r && pt != null && nEnt < 8 && S.debut && ecart(S.debut, jour()) >= 21) { corr = borne(Math.round((r / 100 * kg / 7 - pt) * 7700 / 10) * 10, -200, 200); k = Math.max(plancher(), k + corr); }
  const kref = imc() > 28 ? 25 * (S.p.taille / 100) ** 2 : kg;
  const p = Math.round(kref * (but === "perte" || but === "recomp" ? 2 : but === "masse" ? 1.8 : 1.6)); k = Math.round(k / 10) * 10;
  const l = Math.round(Math.max(kref * 0.8, k * 0.25 / 9)), g = Math.max(50, Math.round((k - p * 4 - l * 9) / 4));
  return {k, p, l, g, rythme:r, but, note, corr, depense:D.v};
}

/* ---------- Séances ---------- */
const estSeance = s => s.type !== "rattrapage";
const seancesSem = (l = lundi()) => S.seances.filter(s => estSeance(s) && s.d >= l && s.d <= plus(l, 6));
function volume(l0, l1) { const v = {}; Object.keys(MUSCLES).forEach(m => v[m] = 0); S.seances.filter(s => s.d >= l0 && s.d <= l1).forEach(s => s.ex.forEach(e => { const x = EX(e.x), n = e.s.length; mus(x[3]).forEach(m => v[m] += n); mus(x[4]).forEach(m => v[m] += n / 2); })); return v; }
function volumeProg(progs) { const v = {}; Object.keys(MUSCLES).forEach(m => v[m] = 0); progs.forEach(p => p.ex.forEach(e => { const x = EX(e.x); mus(x[3]).forEach(m => v[m] += e.n); mus(x[4]).forEach(m => v[m] += e.n / 2); })); return v; }
const PETITS = ["avbras", "lombaires", "eparr", "mollets"];
const focus = () => { const b = S.bilans[S.bilans.length - 1], l = (S.p.focus || []).slice(); if (b) (b.priorites || []).forEach(m => { if (MUSCLES[m] && !l.includes(m)) l.push(m); }); return l.slice(0, 3); };
const ciblesSeries = m => { const b = m === "lombaires" ? 4 : PETITS.includes(m) ? 6 : [8, 12, 14][S.p.niveau]; return Math.round(b * (focus().includes(m) ? 1.35 : 1)); };
// Croise les séries faites et l'œil de l'analyse photo
function etatMuscles() {
  const n = S.debut ? borne(ecart(S.debut, jour()) / 7, 1, 4) : 1, v = volume(plus(jour(), -27), jour()), b = S.bilans[S.bilans.length - 1], rien = !S.seances.length;
  return Object.keys(MUSCLES).map(m => {
    const s = v[m] / n, c = ciblesSeries(m), q = s / c, note = b && b.muscles && b.muscles[m] ? b.muscles[m].note : null; let e, txt;
    if (rien && note == null) { e = "inconnu"; txt = "Pas encore de données."; }
    else if (rien) { e = note <= 2 ? "retard" : note >= 4 ? "fort" : "ok"; txt = b.muscles[m].com || ""; }
    else if (note != null && note <= 2) { e = "retard"; txt = q < 0.7 ? "En retard sur la photo et pas assez travaillé : ajoute " + Math.max(2, Math.ceil(c - s)) + " séries par semaine." : "En retard sur la photo alors que tu le travailles : vérifie la technique, l'effort et la nourriture."; }
    else if (q < 0.5) { e = "retard"; txt = "Trop peu de séries : " + nb(s, 1) + " par semaine pour " + c + " visées."; }
    else if (q < 0.85) { e = "peu"; txt = "Un peu court : " + nb(s, 1) + " séries pour " + c + " visées."; }
    else if (s > 24) { e = "trop"; txt = nb(s, 1) + " séries par semaine : beaucoup. Si tu stagnes, baisse d'un quart."; }
    else { e = note >= 4 ? "fort" : "ok"; txt = nb(s, 1) + " séries par semaine : bon volume."; }
    return {m, s, c, q, note, e, txt};
  });
}
const ETATS = {fort:["Point fort", "vert"], ok:["Bien", "vert2"], peu:["Un peu court", "jaune"], retard:["À rattraper", "rouge"], trop:["Trop", "bleu"], inconnu:["Pas de données", "gris"]};
function avisSeances(n = nPlan()) {
  const c = S.p.niveau === 0 ? 3 : 4, but = S.p.but;
  if (n === 0) return {n:"non", titre:"Zéro séance", txt:"Mets au moins 2 séances. À 0, l'appli ne peut rien construire."};
  if (n === 1) return {n:"dur", titre:"Juste assez pour entretenir", txt:"Chaque muscle est vu une fois. Passe à 2, puis " + c + " pour vraiment progresser."};
  if (n === 2) return {n:"oui", titre:"Suffisant pour démarrer", txt:"Deux séances corps entier : ça marche, surtout au début. " + (but === "masse" ? "Pour la prise de masse, vise " + c + "." : "Ajoute de la marche les autres jours.")};
  if (n <= 4) return {n:"oui", titre:"Réaliste et efficace", txt:"Chaque muscle est travaillé 2 fois environ, avec assez de repos."};
  if (n === 5) return S.p.niveau === 0 ? {n:"dur", titre:"Beaucoup pour un débutant", txt:"Faisable, mais 3 séances tenues toute l'année battent 5 séances tenues un mois."} : {n:"oui", titre:"Solide", txt:"Bon volume, si tu dors 7 h ou plus."};
  return {n:"dur", titre:n > 6 ? "Trop" : "Très exigeant", txt:"Garde au moins un jour de repos complet. " + (S.p.niveau === 2 ? "À surveiller : sommeil et articulations." : "Reviens à " + c + " séances : tu progresseras autant avec moins de risques.")};
}
function genererProgramme() {
  const ns = S.p.nSalle || 0, nr = S.p.nStreet || 0, n = borne(ns + nr, 1, 6), cles = DECOUPE[n], lieux = Array(n).fill(null); let s = Math.min(ns, n), r = n - s; const niv = S.p.niveau;
  cles.forEach((k, i) => { if (k[0] === "J" && s) { lieux[i] = "s"; s--; } }); // les jambes vont en salle si possible : on y charge plus
  cles.forEach((k, i) => { if (!lieux[i]) { const salle = s > 0 && (s >= r || !r); lieux[i] = salle ? "s" : "r"; salle ? s-- : r--; } });
  const vu = {}, F = focus(), series = n <= 2 ? 4 : 3, out = cles.map((k, i) => {
    const [nom, sch] = MODELES[k], ex = [];
    sch.forEach(c => { const l = CHOIX[lieux[i]][c][niv], q = lieux[i] + c; let j = vu[q] || 0, x = l[j % l.length]; vu[q] = j + 1; if (ex.some(e => e.x === x)) x = l.find(y => !ex.some(e => e.x === y)); if (x) ex.push({x, n:c.startsWith("iso") || c === "abdos" ? 3 : series}); });
    return {id:"auto-" + i, auto:true, lieu:lieux[i], nom, ex};
  });
  const cote = p => p.nom.startsWith("Bas") ? "bas" : p.nom.startsWith("Corps") ? "tout" : "haut", va = (p, m) => cote(p) === "tout" || ["abdos", "lombaires"].includes(m) || (["quadri", "ischio", "fessiers", "mollets"].includes(m) ? cote(p) === "bas" : cote(p) === "haut");
  const renfort = (m, reste, max, plus) => out.slice().sort((a, b) => a.ex.length - b.ex.length).forEach(p => { if (!reste || !va(p, m)) return; const x = CHOIX[p.lieu][RENFORT[m]][niv].find(y => !p.ex.some(e => e.x === y)); if (x && p.ex.length < max) { plus ? p.ex.splice(Math.min(2, p.ex.length), 0, {x, n:3, plus:m}) : p.ex.push({x, n:3}); reste--; } else { const e = p.ex.find(y => mus(EX(y.x)[3]).includes(m)); if (e && e.n < 5) { e.n++; reste--; } } });
  F.forEach(m => renfort(m, 2, 7, true));
  // Aucun muscle oublié : on complète ceux qui reçoivent moins de 60 % des séries visées
  for (let k = 0; k < 8; k++) { const v = volumeProg(out), m = Object.keys(MUSCLES).filter(m => v[m] < ciblesSeries(m) * 0.6).sort((a, b) => v[a] / ciblesSeries(a) - v[b] / ciblesSeries(b)); if (!m.length) break; const av = JSON.stringify(out); for (const x of m) { renfort(x, 1, n <= 2 ? 7 : 6, false); if (JSON.stringify(out) !== av) break; } if (JSON.stringify(out) === av) break; }
  const noms = {}; out.forEach(p => { noms[p.nom] = (noms[p.nom] || 0) + 1; if (noms[p.nom] > 1) p.nom += " " + noms[p.nom]; });
  S.progs = S.progs.filter(p => !p.auto).concat(out); return out;
}
// Séance à faire maintenant : la suivante dans l'ordre, dans le lieu demandé si précisé
function prochaineSeance(lieu) {
  const l = S.progs.filter(p => !p.cache && (!lieu || p.lieu === lieu)); if (!l.length) return null;
  const der = {}; S.seances.forEach(s => { if (s.prog && (!der[s.prog] || der[s.prog] < s.t)) der[s.prog] = s.t; });
  const sem = seancesSem(), fs = sem.filter(s => s.lieu === "s").length, fr = sem.filter(s => s.lieu === "r").length;
  return l.slice().sort((a, b) => { if (!lieu) { const ra = a.lieu === "s" ? fs >= S.p.nSalle : fr >= S.p.nStreet, rb = b.lieu === "s" ? fs >= S.p.nSalle : fr >= S.p.nStreet; if (ra !== rb) return ra ? 1 : -1; } return (der[a.id] || 0) - (der[b.id] || 0); })[0];
}
const histo = x => S.seances.filter(s => s.ex.some(e => e.x === x && e.s.length)).sort((a, b) => a.t - b.t).map(s => ({d:s.d, t:s.t, s:somme1(s.ex.filter(e => e.x === x).map(e => e.s))}));
const somme1 = l => [].concat(...l);
const unRM = ([r, k]) => k * (1 + Math.min(r, 15) / 30);
const perf = (x, serie) => EX(x)[5] === "kg" ? unRM(serie) : serie[0];
const meilleure = (x, h = histo(x)) => h.length ? Math.max(...somme1(h.map(y => y.s)).map(z => perf(x, z))) : null;
// Surcharge progressive : que faire la prochaine fois ?
function conseilExo(x) {
  const X = EX(x), h = histo(x), u = X[5], [mi, ma] = [X[6], X[7]];
  if (!h.length) return {txt:u === "kg" ? "Première fois : prends un poids que tu pourrais soulever 2 fois de plus que " + ma + "." : "Première fois : arrête-toi quand il t'en reste 2 en réserve.", r:mi, k:null};
  const d = h[h.length - 1].s, k = Math.max(...d.map(z => z[1] || 0)), rs = d.map(z => z[0]), tout = rs.every(r => r >= ma), bas = moy(rs) < mi;
  if (u === "kg") {
    if (tout) { const pas = k < 15 ? 1 : k < 60 ? 2.5 : mus(X[3]).some(m => ["quadri", "fessiers", "ischio"].includes(m)) ? 5 : 2.5; return {txt:"Toutes tes séries à " + ma + " : monte à " + nb(k + pas, 1) + " kg.", r:mi, k:k + pas, monte:true}; }
    if (bas) return {txt:"Trop lourd la dernière fois : reste à " + nb(k, 1) + " kg ou baisse d'un cran, et vise " + mi + " reps propres.", r:mi, k};
    return {txt:"Garde " + nb(k, 1) + " kg et ajoute 1 rep à une série.", r:Math.min(ma, Math.min(...rs) + 1), k};
  }
  if (tout) { const c = CHEMINS.find(c => c.e.some(e => e[0] === x)), i = c ? c.e.findIndex(e => e[0] === x) : -1, sv = c && c.e[i + 1]; return {txt:sv ? "Tu maîtrises : passe à « " + EX(sv[0])[0] + " »." : "Tu maîtrises : ralentis la descente à 3 secondes ou ajoute du poids.", r:ma, k:null, monte:true}; }
  return {txt:"Dernière fois : " + rs.join(", ") + (u === "sec" ? " s" : "") + ". Vise 1 de plus sur une série.", r:Math.min(ma, Math.min(...rs) + 1), k:null};
}
function etapeChemin(c) { let i = 0; for (const [x, o] of c.e) { const h = histo(x), ok = h.some(y => y.s.filter(z => z[0] >= o).length >= (EX(x)[5] === "kg" ? 1 : 3)) || (S.valides || []).includes(x); if (!ok) break; i++; } return i; }

/* ---------- Discipline : semaines, dettes, points ---------- */
const enPause = (l) => S.pauses.some(p => p.de <= plus(l, 6) && (p.a || "9999") >= l);
const pauseActive = () => S.pauses.find(p => p.de <= jour() && (!p.a || p.a >= jour()));
const dettes = () => S.dettes.filter(d => !d.fait);
const enRetard = () => dettes().some(d => d.limite < jour());
function gagner(n, pourquoi) { const g = enRetard() && n > 0 ? Math.round(n / 2) : n; S.xp = Math.max(0, S.xp + g); S.journal.unshift({d:jour(), n:g, t:pourquoi}); S.journal = S.journal.slice(0, 60); return g; }
const RANGS = [[0, "Barre à vide", "gris"], [300, "Disque de 5 kg", "blanc"], [900, "Disque de 10 kg", "vert"], [2000, "Disque de 15 kg", "jaune"], [4000, "Disque de 20 kg", "bleu"], [7500, "Disque de 25 kg", "rouge"], [13000, "Barre chargée", "jaune"]];
function rang() { let i = 0; RANGS.forEach((r, j) => { if (S.xp >= r[0]) i = j; }); const sv = RANGS[i + 1]; return {i, nom:RANGS[i][1], c:RANGS[i][2], reste:sv ? sv[0] - S.xp : 0, part:sv ? (S.xp - RANGS[i][0]) / (sv[0] - RANGS[i][0]) : 1, suivant:sv ? sv[1] : null}; }
// Chaque semaine finie est comptée ; ce qui manque devient une dette, 2 au maximum
function cloturer() {
  if (!S.debut || !S.p) return; const cette = lundi(); let l = lundi(S.debut); if (S.debut > plus(l, 1)) l = plus(l, 7);
  for (; l < cette; l = plus(l, 7)) { if (S.sem[l]) continue; const fait = seancesSem(l).length, plan = nPlan(), pause = enPause(l); S.sem[l] = {plan, fait, pause};
    const manque = plan - fait; if (pause || manque <= 0) { if (!pause && plan) gagner(60, "Semaine complète"); continue; }
    if (l === plus(cette, -7)) for (let i = 0; i < manque && dettes().length < 2; i++) S.dettes.push({id:uid(), sem:l, limite:plus(cette, 6), lieu:S.p.nSalle >= S.p.nStreet ? "s" : "r", fait:null}); }
}
function serieSemaines() { let n = 0; for (let l = plus(lundi(), -7); S.sem[l]; l = plus(l, -7)) { const s = S.sem[l]; if (s.pause) continue; const d = S.dettes.filter(x => x.sem === l); if (s.fait >= s.plan || (d.length && d.every(x => x.fait))) n++; else break; } return n + (nPlan() && seancesSem().length >= nPlan() ? 1 : 0); }
// Séance de rattrapage : 20 minutes, dosée selon le niveau
function rattrapage(lieu) { const n = S.p.niveau; return {id:"rattrapage", lieu, nom:"Rattrapage", type:"rattrapage", ex:(lieu === "s" ? [["goblet", "presse", "squat"][n], "chestp", "rowp", "gainage"] : [["pompinc", "pomp", "pompdec"][n], ["austr", "austr", "trac"][n], "squatpdc", "gainage"]).map(x => ({x, n:3}))}; }

/* ---------- Habitudes et rappels ---------- */
const HAB = {fruit:["Fruits", 2, "fruit"], legume:["Légumes", 3, "portion"], eau:["Eau", 8, "verre"], mobilite:["Étirements 5 min", 1, ""]};
const habJour = (d = jour()) => S.hab[d] || (S.hab[d] = {});
const cibleEau = () => borne(Math.round((poidsActuel() || 70) * 0.03 / 0.25), 6, 12);
const cibleHab = k => k === "eau" ? cibleEau() : HAB[k][1];
const ciblePas = () => { const b = pasMoyens(); return Math.min(10000, Math.round((b.reel ? b.v + 1000 : S.p.act === "physique" ? 10000 : 7500) / 500) * 500); };
function rappels(h = new Date().getHours()) {
  const H = habJour(), c = cible(), k = kcalJour(jour()), p = protJour(jour()), l = [], jeune = S.p.jeune, mange = !jeune || h >= 19 || h < 5, r = (c, t, a, b) => { if (c) l.push({t, a, b}); };
  const fs = seancesSem().length, rest = 7 - ((new Date().getDay() + 6) % 7), der = dernierPoids(), sa = S.sante[jour()] || {};
  r(dettes().length, "Tu dois encore " + (dettes().length > 1 ? "2 rattrapages" : "1 rattrapage") + ". 20 minutes et c'est réglé.", "dette", "Rattraper");
  r(nPlan() - fs >= rest && nPlan() > fs && !pauseActive(), "Il reste " + rest + " jour" + (rest > 1 ? "s" : "") + " et " + (nPlan() - fs) + " séance" + (nPlan() - fs > 1 ? "s" : "") + " : c'est aujourd'hui que ça se joue.", "seance", "Y aller");
  r(h < 11 && (!der || ecart(der.d, jour()) >= 3), "Pèse-toi ce matin, après les toilettes et avant de manger.", "poids", "Noter");
  r(mange && !(H.fruit > 0) && h >= 9, "Mange un fruit, tu n'en as pas encore mangé aujourd'hui.", "fruit", "C'est fait");
  r(mange && (H.eau || 0) < cibleEau() * borne((h - 7) / 14, 0, 1) - 1, "Bois un grand verre d'eau maintenant.", "eau", "C'est bu");
  r(mange && h >= 16 && p > 0 && p < c.p * 0.6, "Il te manque " + Math.round(c.p - p) + " g de protéines. Choisis un repas riche ce soir.", "recettes", "Choisir");
  r(h >= 12 && h < 22 && !defiJour().fait, defiJour().t + " : maintenant, là où tu es.", "defi", "C'est fait");
  r(mange && h >= 13 && !(H.legume > 0), "Mets des légumes dans ton prochain repas.", "legume", "C'est fait");
  r(sa.pas != null && h >= 17 && sa.pas < ciblePas() * 0.7, "Marche 15 minutes : il te manque " + nb(ciblePas() - sa.pas) + " pas.", null, null);
  r(h >= 20 && !H.mobilite, "Étire-toi 5 minutes devant ta série.", "mobilite", "C'est fait");
  r(h >= 22, "Pose le téléphone. Dormir 7 h ou plus aide à garder le muscle.", null, null);
  return l;
}
const graine = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
function defiJour(d = jour()) { const H = habJour(d), l = MINIS[S.p.niveau], x = l[graine(d) % l.length]; return {t:x, fait:!!H.defi}; }
function scoreJour(d) {
  const l = S.manger[d], c = cible(), H = S.hab[d] || {}, k = kcalJour(d), p = protJour(d); let s = 0;
  if (l && l.length) { s += 25 * borne(p / c.p, 0, 1); const e = Math.abs(k - c.k) / c.k; s += e < 0.1 ? 20 : e < 0.2 ? 10 : 0; }
  s += 8 * borne((H.fruit || 0) / 2, 0, 1) + 9 * borne((H.legume || 0) / 3, 0, 1) + 8 * borne((H.eau || 0) / cibleEau(), 0, 1) + (H.mobilite ? 5 : 0) + (H.defi ? 10 : 0);
  const a = S.seances.some(x => x.d === d), sem = S.seances.filter(x => x.d >= lundi(d) && x.d <= d).length; s += a || sem >= nPlan() * (((enDate(d).getDay() + 6) % 7) + 1) / 7 - 0.5 ? 15 : 0; return Math.round(s);
}

/* ---------- Analyse : ce que disent les chiffres ---------- */
function analyses() {
  const l = [], a = (n, titre, txt, act, lab) => l.push({n, titre, txt, act, lab}), kg = poidsActuel(), c = cible(), pt = pente(28), but = c.but, D = depense();
  if (pt != null) {
    const s = pt * 7, pc = s / kg * 100, M = MAXI(), dit = (s > 0 ? "+" : "") + nb(s, 2) + " kg par semaine";
    if (but === "perte") pc > -0.15 ? a("dur", "Ton poids ne descend pas", dit + " sur 4 semaines. Soit tu manges plus que noté, soit tu bouges moins. Note tout pendant 7 jours et ajoute 2 000 pas.", "manger", "Noter mes repas") : pc < -1.1 ? a("non", "Tu perds trop vite", dit + ". Tu risques de perdre du muscle. Remonte à " + nb(c.k) + " kcal et garde tes séances.") : a("oui", "Perte au bon rythme", dit + ". Ne change rien.");
    if (but === "masse") pc < 0.08 ? a("dur", "Ton poids ne monte pas", dit + ". Ajoute une collation de 300 kcal par jour.", "recettes", "Voir les collations") : pc > M.masse * 1.5 ? a("non", "Tu prends trop vite", dit + ". Le surplus part surtout en gras : enlève environ 200 kcal.") : a("oui", "Prise au bon rythme", dit + ". Continue.");
  } else a("info", "Pas assez de pesées", "Il en faut au moins 4 sur 10 jours pour lire ta tendance.", "poids", "Me peser");
  const an = S.seances.filter(s => ecart(s.d, jour()) < 28), av = S.seances.filter(s => { const e = ecart(s.d, jour()); return e >= 28 && e < 56; }), ser = x => somme(x.map(s => somme(s.ex.map(e => e.s.length))));
  if (av.length >= 2) { const r = ser(an) / ser(av); r > 1.1 ? a("oui", "Tu bosses plus qu'avant", "+" + nb((r - 1) * 100) + " % de séries en 4 semaines (" + ser(an) + " contre " + ser(av) + ").") : r < 0.85 ? a("dur", "Tu bosses moins qu'avant", nb((r - 1) * 100) + " % de séries en 4 semaines (" + ser(an) + " contre " + ser(av) + "). Remets une séance dans ta semaine.", "seance", "Choisir une séance") : a("oui", "Tu bosses autant qu'avant", ser(an) + " séries en 4 semaines, contre " + ser(av) + ". Pour progresser, ajoute du poids ou une rep."); }
  if (S.seances.length >= 3) { const e = etatMuscles(), r = e.filter(x => x.e === "retard").sort((x, y) => x.q - y.q).slice(0, 3); if (r.length) a("dur", "Muscles à rattraper", r.map((x, i) => i ? MUSCLES[x.m].toLowerCase() : MUSCLES[x.m]).join(", ") + ". " + r[0].txt, "programme", "Adapter mon programme"); }
  const js = Array.from({length:14}, (_, i) => plus(jour(), -i - 1)), notes = js.filter(d => kcalJour(d) > 800), so = js.map(d => (S.sante[d] || {}).som).filter(Boolean);
  if (notes.length >= 4) { const m = moy(notes.map(protJour)); m < c.p * 0.8 ? a("dur", "Pas assez de protéines", nb(m) + " g par jour en moyenne pour " + c.p + " g visés.", "recettes", "Repas riches en protéines") : a("oui", "Protéines au rendez-vous", nb(m) + " g par jour en moyenne pour " + c.p + " g visés."); }
  if (so.length >= 4) { const m = moy(so); m < 7 ? a("dur", "Tu dors trop peu", nb(m, 1) + " h en moyenne. Couche-toi 30 minutes plus tôt cette semaine : tu récupères mieux.") : a("oui", "Sommeil correct", nb(m, 1) + " h en moyenne."); }
  const stag = [...new Set(somme1(S.seances.slice(-12).map(s => s.ex.map(e => e.x))))].filter(x => { const h = histo(x); if (h.length < 4) return false; const v = h.slice(-4).map(y => Math.max(...y.s.map(z => perf(x, z)))); return Math.max(v[2], v[3]) <= Math.max(v[0], v[1]); });
  if (stag.length) a("dur", "Tu stagnes sur " + EX(stag[0])[0].toLowerCase(), "Rien de mieux depuis 4 séances. Baisse de 10 % une semaine, puis remonte, ou change de variante.");
  const d0 = S.mens.slice().sort((x, y) => x.d < y.d ? -1 : 1), t = d0.filter(m => m.taille); if (t.length >= 2) { const e = t[t.length - 1].taille - t[0].taille, w = tendance(), pk = w.length ? w[w.length - 1].t - w[0].t : 0; if (e <= -1) a("oui", "Ta taille a fondu", nb(e, 1) + " cm depuis le " + dateFr(t[0].d) + (pk > -0.5 ? ", sans perdre de poids : tu as sans doute pris du muscle." : ".")); else if (e >= 2 && but === "masse") a("dur", "Ta taille monte vite", "+" + nb(e, 1) + " cm : une partie de la prise est du gras. Réduis le surplus."); }
  return l;
}
// Objectif de performance : est-ce faisable à la date voulue ?
function avisPerf(x, val, date) {
  const m = meilleure(x), sem = Math.max(0.1, ecart(jour(), date) / 7), u = EX(x)[5]; if (m == null) return {n:"info", titre:"À mesurer d'abord", txt:"Fais une séance avec cet exercice, l'appli saura ensuite répondre."};
  if (m >= val) return {n:"oui", titre:"Déjà atteint", txt:"Ton meilleur : " + nb(m, u === "kg" ? 1 : 0) + " " + MESURE[u] + "."};
  const h = histo(x); let v = u === "kg" ? m * [0.012, 0.005, 0.0025][S.p.niveau] : [0.7, 0.4, 0.2][S.p.niveau] * (u === "sec" ? 3 : 1), src = "rythme moyen supposé pour ton niveau";
  if (h.length >= 5 && ecart(h[0].d, h[h.length - 1].d) >= 21) { const xs = h.map(y => ecart(h[0].d, y.d) / 7), ys = h.map(y => Math.max(...y.s.map(z => perf(x, z)))), mx = moy(xs), my = moy(ys), p = somme(xs.map((q, i) => (q - mx) * (ys[i] - my))) / somme(xs.map(q => (q - mx) ** 2)); v = Math.max(v * 0.25, p * 0.8); src = "ton propre rythme"; }
  const b = (val - m) / v, q = b / sem, txt = "Il manque " + nb(val - m, u === "kg" ? 1 : 0) + " " + MESURE[u] + ". D'après " + src + ", compte environ " + Math.ceil(b) + " semaines"; return q <= 1 ? {n:"oui", titre:"Réalisable", txt:txt + "."} : q <= 1.5 ? {n:"dur", titre:"Ambitieux", txt:txt + ", tu en as " + Math.floor(sem) + "."} : {n:"non", titre:"Pas réalisable à cette date", txt:txt + ". Date conseillée : " + dateFr(plus(jour(), Math.ceil(b) * 7), {day:"numeric", month:"long", year:"numeric"}) + "."};
}
