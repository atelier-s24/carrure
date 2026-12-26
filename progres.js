/* Progression : quelle charge, à quel rythme, selon la fatigue. Et le jeu : niveaux, boss, trophées. */

/* ---------- Charges ---------- */
// Plus petit palier réaliste en salle, par type d'exercice
const HALTERES = ["dch", "dmh", "rowh", "goblet", "curl", "curlm", "elevlat"], LESTS = ["tracl", "dipsl"];
function palier(x, k = 0) { const X = EX(x); if (LESTS.includes(x)) return 2.5; if (x === "elevlat" || x === "oiseau") return 1; if (HALTERES.includes(x)) return 2; if (x === "presse") return k >= 100 ? 10 : 5; if (X[2].startsWith("iso") && k < 25) return 1; return 2.5; }
const estJambes = x => mus(EX(x)[3]).some(m => ["quadri", "fessiers", "ischio"].includes(m));
const RYTHME = [0.05, 0.035, 0.025]; // hausse de base selon le niveau, en part de la charge
const MODES = {
  attaque:{n:"Attaque", c:"vert", f:1.5, t:"Tu as récupéré : c'est la semaine pour battre des records."},
  normal:{n:"Progression", c:"vert2", f:1, t:"Monte quand toutes tes séries sont réussies, sinon ajoute une rep."},
  prudence:{n:"Prudence", c:"jaune", f:0, t:"Garde tes charges et enlève une série par exercice. Tu ne perds rien."},
  leger:{n:"Semaine légère", c:"bleu", f:0, t:"Mêmes charges, moitié des séries, 2 reps de moins. La fatigue tombe, la force reste."}
};
const joursSans = x => { const h = histo(x); return h.length ? ecart(h[h.length - 1].d, jour()) : null; };
const derniereSeance = () => S.seances.length ? S.seances.reduce((a, b) => a.t > b.t ? a : b) : null;
// Reprise après une coupure : la force tient 2 à 3 semaines, ensuite on redémarre plus bas et on remonte vite
const reprise = j => j == null || j < 21 ? 1 : j < 35 ? 0.9 : j < 70 ? 0.8 : 0.7;
const arrondi = (k, p) => Math.max(0, arr(Math.round(k / p) * p, 2));

/* Batterie : 100 = frais, 0 = cuit. Chaque point retiré est expliqué. */
function batterie() {
  let b = 78; const r = [], plusR = (v, t) => { b += v; r.push([v, t]); }, S7 = S.seances.filter(s => ecart(s.d, jour()) < 7), S28 = S.seances.filter(s => { const e = ecart(s.d, jour()); return e >= 7 && e < 35; }), ser = l => somme(l.map(s => somme(s.ex.map(e => e.s.length))));
  const der = derniereSeance(), jd = der ? ecart(der.d, jour()) : null;
  if (!der) return {v:80, r:[[0, "Pas encore de séance : cette semaine sert à mesurer ton niveau."]]};
  const ef = S7.filter(s => s.ress).map(s => s.ress); if (ef.length >= 2) { const m = moy(ef); if (m >= 2.6) plusR(-16, "Séances très dures cette semaine"); else if (m <= 1.5) plusR(8, "Séances faciles : tu as de la marge"); }
  const hist = S.debut ? borne((ecart(S.debut, jour()) - 7) / 7, 0, 4) : 0; if (hist >= 2 && S28.length) { const q = ser(S7) / (ser(S28) / hist); if (q > 1.35) plusR(-14, "Bien plus de séries que d'habitude (+" + Math.round((q - 1) * 100) + " %)"); else if (q < 0.6) plusR(10, "Semaine calme derrière toi"); }
  const suite = semainesPleines(); if (suite >= 1 && suite < 3) plusR(-4, "Semaine passée tenue : un peu de fatigue, c'est normal"); else if (suite >= 3) plusR(-Math.min(32, 6 * (suite - 1)), suite + " semaines pleines d'affilée : la fatigue s'accumule");
  const so = []; for (let i = 0; i < 7; i++) { const x = S.sante[plus(jour(), -i)]; if (x && x.som) so.push(x.som); } if (so.length >= 3) { const m = moy(so); if (m < 6) plusR(-20, "Sommeil : " + nb(m, 1) + " h par nuit"); else if (m < 7) plusR(-9, "Sommeil un peu court : " + nb(m, 1) + " h"); else if (m >= 7.5) plusR(7, "Bon sommeil : " + nb(m, 1) + " h"); }
  const fo = S7.map(s => s.forme).filter(Boolean); if (fo.length) { const c = fo.filter(f => f === "cuit" || f === "mal").length, h = fo.filter(f => f === "top").length; if (c) plusR(-10 * Math.min(2, c), "Tu t'es senti cuit " + c + " fois"); else if (h === fo.length) plusR(6, "Tu te sens en forme"); }
  const pt = pente(28); if (!S.p.doux && pt != null && pt * 7 / poidsActuel() * 100 < -0.8) plusR(-8, "Perte de poids rapide : tu récupères moins bien");
  let bas = 0, rec = 0; [...new Set(somme1(S7.map(s => s.ex.map(e => e.x))))].forEach(x => { const v = histo(x).map(y => Math.max(...y.s.map(z => perf(x, z)))); if (v.length < 3) return; const d = v[v.length - 1], a = Math.max(...v.slice(-4, -1)); if (d < a * 0.95) bas++; else if (d > a * 1.001) rec++; }); if (bas >= 2 && bas > rec) plusR(-15, "Tu baisses sur " + bas + " exercices"); else if (rec >= 2) plusR(8, rec + " exercices en progrès");
  if (jd >= 4) plusR(jd >= 7 ? 16 : 10, jd + " jours de repos"); return {v:borne(Math.round(b), 5, 100), r};
}
// Semaines finies et tenues à 75 % au moins, depuis la dernière semaine légère ou creuse
function semainesPleines() { let n = 0; for (let l = plus(lundi(), -7); S.sem[l]; l = plus(l, -7)) { const s = S.sem[l], p = (S.plans || {})[l]; if (s.pause || s.fait < Math.max(1, s.plan * 0.75) || (p && p.mode === "leger")) break; n++; } return n; }
const modeDe = (v, suite = semainesPleines()) => !S.seances.length ? "normal" : v < 30 || (suite >= 6 && v < 60) ? "leger" : v < 50 ? "prudence" : v < 70 ? "normal" : "attaque";
// Le plan est fixé une fois par semaine : la semaine en cours décide de la suivante
function planSemaine() {
  S.plans = S.plans || {}; const l = lundi(); if (S.plans[l]) return S.plans[l]; const b = batterie(), mode = modeDe(b.v); S.plans[l] = {v:b.v, mode, r:b.r}; S.plans[l].boss = choisirBoss(mode); return S.plans[l];
}
const formeJour = () => (S.course && S.course.forme) || null;
function modeActuel(f = formeJour()) { const m = planSemaine().mode; if (f === "mal" || f === "cuit") return m === "leger" ? "leger" : "prudence"; if (f === "top" && m === "normal") return "attaque"; return m; }

// Le conseil pour un exercice : charge, reps, séries et raison
function conseilExo(x, f) {
  const X = EX(x), h = histo(x), u = X[5], mi = X[6], ma = X[7], mode = modeActuel(f), M = MODES[mode], mal = (f || formeJour()) === "mal", fin = (o) => ({k:null, delta:0, mode, ...o});
  if (!h.length) return LESTS.includes(x) ? fin({txt:"Première fois : commence à +2,5 kg, même si ça paraît léger.", r:mi, k:2.5, neuf:true}) : fin({txt:u === "kg" ? "Première fois : prends un poids où tu finis " + mi + " reps en en gardant 2 en réserve. Il sert de point de départ." : "Première fois : arrête-toi quand il t'en reste 2 en réserve.", r:mi, neuf:true});
  const D = h[h.length - 1], j = joursSans(x), d = D.s, rir = D.rir != null ? D.rir : D.ress === 1 ? 3 : D.ress === 3 ? 0 : 1.5, rs0 = d.map(z => z[0]);
  if (u !== "kg") {
    const mieux = Math.max(...rs0), tot = rs0[0] >= ma && moy(rs0) >= ma - 1, un = u === "sec" ? 5 : 1, unite = u === "sec" ? " s" : ""; if (reprise(j) < 1) return fin({txt:j + " jours sans cet exercice : reprends à " + Math.max(1, Math.round(moy(rs0) * reprise(j))) + unite + " par série, ça revient vite.", r:Math.max(1, Math.round(moy(rs0) * reprise(j)))});
    if (mal) return fin({txt:"Si ça fait mal pendant ce mouvement, passe-le. Sinon, moitié moins de reps.", r:Math.max(1, Math.round(moy(rs0) / 2))});
    if (mode === "leger") return fin({txt:"Semaine légère : reste loin de l'échec.", r:Math.max(1, Math.round(moy(rs0)) - 2 * un)}); if (mode === "prudence") return fin({txt:"Refais " + rs0.join(", ") + unite + " proprement, sans chercher plus.", r:Math.round(moy(rs0))});
    if (tot) { const sv = suivant(x); return fin({txt:sv ? "Tu maîtrises : passe à « " + EX(sv)[0] + " »" + (["trac", "chin"].includes(x) ? ", ou aux tractions lestées avec 2,5 kg." : ".") : ["trac", "chin", "dips"].includes(x) ? "Tu maîtrises : ajoute " + (x === "dips" ? "les dips lestés" : "les tractions lestées") + " à ta séance, avec 2,5 kg pour commencer." : "Tu maîtrises : rends-le plus dur. Descente en 3 secondes, pause en bas, ou sac à dos lesté.", r:ma, monte:true, vers:sv}); }
    const aj = mode === "attaque" ? un * (rir >= 3 ? 2 : 1) : un; return fin({txt:"Dernière fois : " + rs0.join(", ") + unite + ". " + (mode === "attaque" ? "Ajoute " + aj + (u === "sec" ? " s" : " rep") + (aj > 1 && u !== "sec" ? "s" : "") + " à chaque série." : "Ajoute " + un + (u === "sec" ? " s" : " rep") + " à une ou deux séries."), r:Math.min(ma, Math.round(moy(rs0)) + aj), delta:aj, monteR:true});
  }
  const k = Math.max(...d.map(z => z[1] || 0)), rs = d.filter(z => z[1] >= k * 0.98).map(z => z[0]), p = palier(x, k), min = Math.min(...rs), val = v => nb(v, v % 1 ? (v * 2 % 1 ? 2 : 1) : 0) + " kg", pc = LESTS.includes(x) ? poidsActuel() : 0, rm = Math.max(...d.map(z => ((z[1] || 0) + pc) * (1 + (Math.min(z[0], 15) + rir) / 30))), repsA = v => borne(Math.floor(30 * (rm / Math.max(v + pc, 1) - 1) - 0.5), mi, ma);
  const q = reprise(j); if (q < 1) { const v = arrondi(k * q, p); return fin({txt:j + " jours sans cet exercice : reprends à " + val(v) + " (−" + Math.round((1 - q) * 100) + " %). Tu remonteras plus vite que la première fois.", r:mi, k:v, delta:arr(v - k, 2)}); }
  if (j >= 10) return fin({txt:j + " jours sans cet exercice : refais " + val(k) + ". La force est encore là, la hausse viendra la fois d'après.", r:Math.max(mi, min - 1), k});
  if (mal) { const v = arrondi(k * 0.8, p); return fin({txt:"Baisse à " + val(v) + ". Si ça fait mal pendant le mouvement, passe-le.", r:mi, k:v, delta:arr(v - k, 2)}); }
  if (mode === "leger") return fin({txt:"Garde " + val(k) + ", mais arrête-toi 2 reps plus tôt.", r:Math.max(1, Math.round(moy(rs)) - 2), k});
  if (moy(rs) < mi - 0.5) { const v = h.length > 1 && moy(h[h.length - 2].s.map(z => z[0])) < mi ? arrondi(k * 0.93, p) : k; return fin({txt:v < k ? "Deux fois trop lourd : descends à " + val(v) + ", fais " + mi + " reps propres, puis remonte." : "Trop lourd la dernière fois : garde " + val(k) + " et vise " + mi + " reps partout.", r:mi, k:v, delta:arr(v - k, 2)}); }
  if (mode === "prudence") return fin({txt:"Garde " + val(k) + " cette semaine et refais " + rs.join(", ") + ".", r:Math.round(moy(rs)), k});
  const plein = rs[0] >= ma && moy(rs) >= ma - 1, facile = rir >= 3 && min >= Math.ceil((mi + ma) / 2);
  if (plein || facile) {
    const reg = cible().but === "perte" ? 0.6 : 1; let dl = Math.round((k + pc * 0.6) * RYTHME[S.p.niveau] * M.f * (facile ? 1.4 : 1) * reg / p) * p; dl = Math.max(p, dl); const max = Math.max(p, Math.floor(Math.min((k + pc) * 0.1, estJambes(x) ? 10 : 5) / p) * p); dl = Math.min(dl, max);
    // Palier trop gros pour une petite charge (plus de 10 %) : on dépasse d'abord les reps
    if (k > 0 && !LESTS.includes(x) && dl > k * 0.1 && min < ma + 2 && !facile) return fin({txt:"Le palier suivant (+" + val(dl) + ") fait " + Math.round(dl / k * 100) + " %. Fais d'abord " + (ma + 2) + " reps partout à " + val(k) + ".", r:ma + 2, k, monteR:true});
    const v = arr(k + dl, 2); return fin({txt:"Ajoute " + val(dl) + " : passe à " + val(v) + " et vise " + repsA(v) + " reps." + (facile && !plein ? " Tu en avais encore 3 en réserve." : ""), r:repsA(v), k:v, delta:arr(dl, 2), monte:true});
  }
  const aj = mode === "attaque" ? 1 : 0; return fin({txt:"Garde " + val(k) + ". " + (aj ? "Ajoute 1 rep à chaque série" : "Ajoute 1 rep à une ou deux séries") + ". Quand tu tiens " + ma + " reps, la charge monte.", r:Math.min(ma, Math.round(moy(rs)) + 1), k, monteR:true});
}
const suivant = x => { const c = CHEMINS.find(c => c.e.some(e => e[0] === x)); if (!c) return null; const i = c.e.findIndex(e => e[0] === x); const apres = c.e.slice(i + 1).map(e => e[0]), deja = apres.some(y => histo(y).length || S.progs.some(p => p.ex.some(e => e.x === y))); return deja ? null : apres[0] || null; };
const seriesPrevues = (n, mode) => mode === "leger" ? Math.max(1, Math.ceil(n / 2)) : mode === "prudence" ? Math.max(2, n - 1) : n;
const cibleTxt = (x, a) => { const u = EX(x)[5]; if (a.neuf) return "à mesurer"; return (u === "kg" ? nb(a.k, a.k % 1 ? 1 : 0) + " kg × " + a.r : a.vers ? "à remplacer" : a.r + (u === "sec" ? " s" : " reps")); };
const deltaTxt = (x, a) => { const u = EX(x)[5]; if (a.neuf) return ""; if (u === "kg") return a.delta > 0 ? "+" + nb(a.delta, a.delta % 1 ? 1 : 0) + " kg" : a.delta < 0 ? nb(a.delta, a.delta % 1 ? 1 : 0) + " kg" : a.monteR ? "+1 rep" : "stable"; return a.monte ? "plus dur" : a.monteR ? "+" + a.delta + (u === "sec" ? " s" : a.delta > 1 ? " reps" : " rep") : "stable"; };

/* ---------- Boss de la semaine ---------- */
const melange = s => { let h = graine(s); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return (h ^ h >>> 15) >>> 0; };
function choisirBoss(mode) {
  if (mode === "leger" || mode === "prudence") return {type:"repos", txt:mode === "leger" ? "Fais tes séances légères sans jamais forcer. C'est ça, le combat de la semaine." : "Fais toutes tes séances sans monter les charges.", pts:80};
  const l = [...new Set(somme1(S.progs.filter(p => !p.cache).map(p => p.ex.map(e => e.x))))].filter(x => !EX(x)[2].startsWith("iso") && histo(x).length >= 2 && reprise(joursSans(x)) === 1); if (!l.length) return null;
  const vus = [1, 2, 3].map(i => ((S.plans[plus(lundi(), -7 * i)] || {}).boss || {}).x), neufs = l.filter(x => !vus.includes(x)), x = (neufs.length ? neufs : l).sort((a, b) => melange(a + lundi()) - melange(b + lundi()))[0], m = meilleure(x), u = EX(x)[5]; if (u !== "kg") return {type:"exo", x, but:m + (u === "sec" ? 5 : 1), pts:100};
  const a = conseilExo(x, null), k = a.k || Math.max(...histo(x).pop().s.map(z => z[1])); let r = 1; while (r < 20 && perf(x, [r, k]) <= m * 1.005) r++; return {type:"exo", x, k, but:r, pts:100};
}
const bossTxt = b => b.type === "repos" ? b.txt : EX(b.x)[0] + " : " + (b.k ? b.but + " reps à " + nb(b.k, b.k % 1 ? 1 : 0) + " kg" : b.but + (EX(b.x)[5] === "sec" ? " s" : " reps")) + (b.k ? "" : " d'affilée") + ".";
const bossBattu = (b, x, z) => b.type === "exo" && b.x === x && (b.k ? z[1] >= b.k && z[0] >= b.but : z[0] >= b.but);

/* ---------- Niveaux ---------- */
const coutNiveau = n => 100 + 25 * n, xpPour = n => { let t = 0; for (let i = 1; i < n; i++) t += coutNiveau(i); return t; };
const TITRES = [[1, "Barre à vide", "gris"], [5, "Disque de 5 kg", "blanc"], [10, "Disque de 10 kg", "vert"], [15, "Disque de 15 kg", "jaune"], [20, "Disque de 20 kg", "bleu"], [30, "Disque de 25 kg", "rouge"], [40, "Barre chargée", "jaune"], [55, "Légende du rack", "rouge"]];
const titreDe = n => TITRES.filter(t => n >= t[0]).pop();
function niveau(xp = S.xp) { let n = 1, r = xp; while (r >= coutNiveau(n)) { r -= coutNiveau(n); n++; } const t = titreDe(n), sv = TITRES.find(x => x[0] > n); return {n, dans:r, cout:coutNiveau(n), part:r / coutNiveau(n), nom:t[1], c:t[2], suivant:sv}; }
const combo = () => 1 + Math.min(5, serieSemaines()) * 0.1;
let MONTEE = null;
function gagner(n, pourquoi) { const av = niveau().n, g = n > 0 ? Math.round(n * (enRetard() ? 0.5 : combo())) : n; S.xp = Math.max(0, S.xp + g); if (n) S.journal.unshift({d:jour(), n:g, t:pourquoi}); S.journal = S.journal.slice(0, 60); const ap = niveau().n; if (ap > av) MONTEE = {de:av, a:ap}; return g; }
// Niveau d'un exercice : +1 à chaque 2,5 % gagnés depuis ta première séance. Tu te mesures à toi, pas aux autres.
function niveauExo(x) { const h = histo(x); if (!h.length) return 0; const d = Math.max(1, ...h[0].s.map(z => perf(x, z))), m = Math.max(d, meilleure(x, h)); return EX(x)[5] === "kg" ? 1 + Math.floor(Math.log(m / d) / Math.log(1.025) + 1e-9) : 1 + Math.floor((m - d) / (EX(x)[5] === "sec" ? 5 : 1)); }
// Niveau d'un muscle : séries faites depuis le début
function niveauxMuscles() { const v = volume("0000", "9999"), o = {}; Object.keys(MUSCLES).forEach(m => { const n = Math.floor(Math.sqrt(v[m] / 3)), a = 3 * n * n, b = 3 * (n + 1) ** 2; o[m] = {n:n + 1, part:(v[m] - a) / (b - a), reste:Math.ceil(b - v[m])}; }); return o; }
function fiche() {
  const V = volume(plus(jour(), -27), jour()), c = somme(Object.keys(MUSCLES).map(ciblesSeries)) * 4, exs = [...new Set(somme1(S.seances.map(s => s.ex.map(e => e.x))))].map(niveauExo).sort((a, b) => b - a).slice(0, 6), jn = Array.from({length:14}, (_, i) => plus(jour(), -i - 1)).filter(d => kcalJour(d) > 800), pas = pasMoyens(), sm = S.debut ? borne(Math.ceil((ecart(S.debut, jour()) + 1) / 7), 1, 8) : 1, sf = S.seances.filter(s => estSeance(s) && ecart(s.d, jour()) < sm * 7).length, pc = v => borne(Math.round(v * 100), 0, 100);
  const l = [["Force", pc(moy(exs) / 15), "progrès sur tes 6 meilleurs exercices"], ["Muscle", pc(somme(Object.values(V)) / c), "séries des 4 dernières semaines"], ["Régularité", pc(sf / (nPlan() * sm)), "séances faites sur prévues, 8 semaines"], ["Endurance", pas.reel ? pc(pas.v / 10000) : null, "pas par jour, avec Santé"], ["Récupération", batterie().v, "batterie du moment"]];
  if (!S.p.doux) l.push(["Assiette", jn.length ? pc(moy(jn.map(d => Math.min(1, protJour(d) / cible().p))) * jn.length / 14) : null, "protéines atteintes, 14 jours"]); return l;
}
/* ---------- Trophées ---------- */
const nbRec = () => S.journal.filter(j => /^Record/.test(j.t)).length, sean = () => S.seances.filter(estSeance).length;
const TROPHEES = [
  ["s1", "Première charge", "Finir 1 séance", () => sean() >= 1], ["s10", "Dix de tenues", "Finir 10 séances", () => sean() >= 10], ["s25", "Pilier du rack", "Finir 25 séances", () => sean() >= 25], ["s50", "Demi-siècle", "Finir 50 séances", () => sean() >= 50], ["s100", "Centurion", "Finir 100 séances", () => sean() >= 100], ["s200", "Machine", "Finir 200 séances", () => sean() >= 200],
  ["w4", "Un mois plein", "4 semaines tenues de suite", () => serieSemaines() >= 4], ["w8", "Deux mois pleins", "8 semaines tenues de suite", () => serieSemaines() >= 8], ["w16", "Inarrêtable", "16 semaines tenues de suite", () => serieSemaines() >= 16],
  ["b1", "Premier boss", "Battre 1 boss", () => (S.boss || 0) >= 1], ["b5", "Chasseur de boss", "Battre 5 boss", () => (S.boss || 0) >= 5], ["b15", "Terreur des boss", "Battre 15 boss", () => (S.boss || 0) >= 15],
  ["r1", "Record !", "Battre 1 record", () => nbRec() >= 1 || S.xRec], ["d1", "Dette payée", "Régler 1 rattrapage", () => S.dettes.some(d => d.fait)], ["leg", "Savoir lever le pied", "Tenir une semaine légère", () => Object.entries(S.plans || {}).some(([l, p]) => p.mode === "leger" && S.sem[l] && S.sem[l].fait >= S.sem[l].plan)],
  ["kg60", "Soixante", "Soulever 60 kg en salle", () => maxKg() >= 60], ["kg100", "Cent kilos", "Soulever 100 kg en salle", () => maxKg() >= 100], ["t5", "Cinq tractions", "5 tractions strictes d'affilée", () => Math.max(meilleure("trac") || 0, meilleure("tracs") || 0, meilleure("chin") || 0) >= 5], ["t10", "Dix tractions", "10 tractions strictes d'affilée", () => Math.max(meilleure("trac") || 0, meilleure("tracs") || 0, meilleure("chin") || 0) >= 10], ["p30", "Trente pompes", "30 pompes d'affilée", () => (meilleure("pomp") || 0) >= 30], ["mu", "Au-dessus de la barre", "1 muscle-up", () => (meilleure("muscleup") || 0) >= 1],
  ["x5", "Exercice niveau 5", "Un exercice au niveau 5", () => S.seances.length > 2 && Object.keys(EXOS).some(x => niveauExo(x) >= 5)], ["x10", "Exercice niveau 10", "Un exercice au niveau 10", () => S.seances.length > 2 && Object.keys(EXOS).some(x => niveauExo(x) >= 10)], ["def5", "Preneur de défis", "Réussir 5 défis", () => S.defis.filter(d => d.fini).length >= 5]
];
const maxKg = () => Math.max(0, ...S.seances.map(s => Math.max(0, ...s.ex.filter(e => EX(e.x)[5] === "kg" && !LESTS.includes(e.x)).map(e => Math.max(...e.s.map(z => z[1] || 0))))));
function verifTrophees() { S.troph = S.troph || {}; const l = []; TROPHEES.forEach(t => { if (!S.troph[t[0]] && t[3]()) { S.troph[t[0]] = jour(); gagner(30, "Trophée : " + t[1]); l.push(t); } }); return l; }
// Couleurs de l'appli à débloquer
const THEMES = [["sapin", "Sapin", 1], ["piste", "Piste", 5], ["prune", "Prune", 10], ["acier", "Acier", 15], ["ardoise", "Or et ardoise", 20], ["grenat", "Grenat", 30]];
