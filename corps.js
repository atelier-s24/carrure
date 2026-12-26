/* ---------- Mannequin (sans tête) : une moitié dessinée, l'autre en miroir ---------- */
const CORPS = {
  face:{fond:["M100 12L110 12C111 26 119 32 133 36C143 41 141 62 138 80C135 98 131 112 129 128C128 144 134 156 137 172L100 188Z","M131 36C150 33 159 48 159 66C164 86 164 102 164 112C172 124 174 146 172 172C176 182 175 194 169 196C162 194 161 184 162 174C156 156 150 134 149 114C142 100 139 80 137 60Z","M101 184L138 170C147 200 143 238 131 266C135 288 132 318 122 342C124 350 134 356 133 361L108 361C108 352 111 346 111 340C105 316 104 292 108 270C101 244 100 214 101 184Z"],
    m:{pecs:["M102 46C112 41 126 43 135 53C137 67 129 78 115 79C107 79 102 75 102 70Z"],epaules:["M130 37C146 35 156 47 157 65C150 64 143 60 138 53C136 45 134 41 130 37Z"],biceps:["M141 67C149 65 156 69 159 79C162 93 161 104 157 111C150 108 145 98 143 87Z"],avbras:["M153 115C161 111 166 117 169 129C172 147 171 160 169 171L163 171C158 155 152 135 153 115Z"],
      abdos:["M102 84h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-12z","M102 104h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-12z","M102 124h12a2 2 0 0 1 2 2v14c0 9-6 20-14 28z","M120 84C129 81 134 86 132 97C129 112 126 122 126 133C126 142 128 150 130 158L120 164Z"],
      quadri:["M104 192C113 180 130 172 137 180C145 206 139 238 129 262C121 267 113 262 111 252C105 232 102 212 104 192Z"],mollets:["M112 278C122 273 130 282 129 301C127 320 122 333 118 342L114 342C109 320 108 296 112 278Z"]}},
  dos:{m:{hautdos:["M101 18L109 16C111 29 120 34 131 38C126 52 117 62 111 82L101 100Z"],eparr:["M133 38C147 36 156 47 157 64C148 64 138 59 129 53Z"],dos:["M113 86C117 72 125 59 135 62C139 75 136 94 131 110C126 121 116 128 107 131C107 117 109 100 113 86Z"],triceps:["M141 67C149 65 156 69 159 79C162 93 161 104 157 111C150 108 145 98 143 87Z"],avbras:["M153 115C161 111 166 117 169 129C172 147 171 160 169 171L163 171C158 155 152 135 153 115Z"],
      lombaires:["M101 105L105 134C114 134 122 130 127 125C125 138 127 149 131 160L101 165Z"],fessiers:["M101 169C114 161 131 163 138 176C142 196 132 208 116 209C107 209 101 201 101 191Z"],ischio:["M104 213C118 214 132 211 140 203C142 225 137 246 129 264L111 264C105 246 102 229 104 213Z"],mollets:["M110 275C122 266 132 280 131 301C129 320 122 332 118 341L114 341C108 320 106 294 110 275Z"]}}
};
CORPS.dos.fond = CORPS.face.fond;
function mannequin(couleurs, choisi) {
  const vue = (v, x) => { const c = CORPS[v], demi = '<g class="fd">' + c.fond.map(d => `<path d="${d}"/>`).join("") + "</g>" + Object.entries(c.m).map(([m, l]) => `<g data-m="${m}" class="mu ${couleurs[m] || "gris"}${choisi === m ? " sel" : ""}">${l.map(d => `<path d="${d}"/>`).join("")}</g>`).join(""); return `<g transform="translate(${x} 0)"><g>${demi}</g><g transform="matrix(-1 0 0 1 200 0)">${demi}</g><text x="100" y="380">${v === "face" ? "Face" : "Dos"}</text></g>`; };
  return `<svg class="corps" viewBox="14 6 352 380" role="img" aria-label="Carte des muscles, face et dos">${vue("face", 0)}${vue("dos", 180)}</svg>`;
}

/* ---------- Photos : base locale du téléphone ---------- */
const base = () => new Promise((ok, non) => { const r = indexedDB.open("carrure-photos", 1); r.onupgradeneeded = () => r.result.createObjectStore("p", {keyPath:"id"}); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
const enBase = async (mode, f) => { const b = await base(); return new Promise((ok, non) => { const t = b.transaction("p", mode), q = f(t.objectStore("p")); t.oncomplete = () => { b.close(); ok(q && q.result); }; t.onerror = () => { b.close(); non(t.error); }; }); };
const photoGarder = p => enBase("readwrite", s => s.put(p));
const photoLire = id => enBase("readonly", s => s.get(id));
const photoOter = id => enBase("readwrite", s => s.delete(id));
const photoToutes = () => enBase("readonly", s => s.getAll());
// Les photos sont gardées en octets : Safari perd parfois les fichiers rangés tels quels
const enBlob = p => new Blob([p.o], {type:"image/jpeg"});
const URLS = {};
async function photoUrl(id) { if (URLS[id]) return URLS[id]; const p = await photoLire(id); return p ? URLS[id] = URL.createObjectURL(enBlob(p)) : ""; }

/* ---------- Mesure automatique sur la photo, dans le téléphone ---------- */
const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35", MODELE = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
let POSE = null;
async function chargerPose() { if (POSE) return POSE; const v = await import(MP + "/vision_bundle.mjs"), f = await v.FilesetResolver.forVisionTasks(MP + "/wasm"); return POSE = await v.PoseLandmarker.createFromOptions(f, {baseOptions:{modelAssetPath:MODELE, delegate:"CPU"}, runningMode:"IMAGE", numPoses:1, outputSegmentationMasks:true}); }
async function lireImage(f) { const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 1280 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(u); } }
async function mesurerPhoto(c, face, taille) {
  // L'outil plante sur certains formats : on lui donne toujours un carré de 768 px
  const N = 768, k = N / Math.max(c.width, c.height), dx = (N - c.width * k) / 2, dy = (N - c.height * k) / 2, q = document.createElement("canvas"); q.width = q.height = N; const x = q.getContext("2d"); x.fillStyle = "#888"; x.fillRect(0, 0, N, N); x.drawImage(c, dx, dy, c.width * k, c.height * k);
  const P = await chargerPose(); let L, M, W, H; try { const r = P.detect(q); if (!r.landmarks.length) { r.close && r.close(); return {err:"Aucun corps trouvé. Recule de 2 à 3 mètres, corps entier dans l'image, bonne lumière."}; } L = r.landmarks[0]; const mk = r.segmentationMasks[0]; W = mk.width; H = mk.height; M = mk.getAsFloat32Array().slice(); r.close && r.close(); } catch (e) { POSE = null; throw e; }
  const bord = Math.round(dy / N * H), o = calculSilhouette(L, M, W, H, face, taille, bord, H - bord); if (o.cou) o.cou = arr(borne((o.cou * N - dy) / (c.height * k), 0, 0.9), 4); return o;
}
// Largeurs en cm d'après la silhouette et ta taille réelle
function calculSilhouette(L, M, W, H, face, taille, hautImg = 0, basImg = H) {
  const y = i => L[i].y * H, x = i => L[i].x * W, vis = i => L[i].visibility == null ? 1 : L[i].visibility, my = (y(11) + y(12)) / 2, hy = (y(23) + y(24)) / 2, cx = t => ((x(11) + x(12)) * (1 - t) + (x(23) + x(24)) * t) / 2, bouche = (y(9) + y(10)) / 2;
  const cou = Math.min(my, bouche + (my - bouche) * 0.55) / H, out = {cou}, al = [];
  if (L.slice(27, 33).some(p => p.y * H > basImg - H * 0.005) || Math.max(vis(27), vis(28)) < 0.4) return {...out, err:"Tes pieds ne sont pas dans la photo : pas de mesure possible. La photo est gardée."};
  let haut = hautImg; boucle: for (; haut < H; haut++) for (let i = 0; i < W; i++) if (M[haut * W + i] > 0.5) break boucle;
  if (haut < hautImg + 2) return {...out, err:"Ta tête touche le bord : pas de mesure possible. La photo est gardée."};
  const bas = Math.max(...[29, 30, 31, 32].map(y)), cm = taille / (bas - haut), tor = hy - my;
  const large = (yy, c) => { yy = Math.round(yy); c = Math.round(c); if (!(M[yy * W + c] > 0.5)) return null; let a = c, b = c; while (a > 0 && M[yy * W + a - 1] > 0.5) a--; while (b < W - 1 && M[yy * W + b + 1] > 0.5) b++; return (b - a + 1) * cm; };
  const serie = (t0, t1) => { const l = []; for (let t = t0; t <= t1; t += 0.02) { const v = large(my + tor * t, cx(borne(t, 0, 1))); if (v) l.push(v); } return l; };
  const mediane = l => { l = l.slice().sort((a, b) => a - b); return l[l.length >> 1]; };
  if (face === "profil") { const t = serie(0.45, 0.9), p = serie(0.15, 0.4); if (!t.length) return {...out, err:"Silhouette illisible : mets-toi devant un mur uni."}; out.profTaille = arr(mediane(t), 1); out.profTorse = p.length ? arr(Math.max(...p), 1) : null; const o = vis(7) > vis(8) ? 7 : 8, e = vis(11) > vis(12) ? 11 : 12; out.teteAvant = arr(Math.abs(x(o) - x(e)) * cm, 1); return out; }
  const e = serie(0, 0.14), t = serie(0.45, 0.92), h = serie(0.95, 1.2); if (!e.length || !t.length || !h.length) return {...out, err:"Silhouette illisible : mets-toi devant un mur uni."};
  out.epaules = arr(Math.max(...e), 1); out.taille = arr(Math.min(...t), 1); out.hanches = arr(Math.max(...h), 1); out.epTaille = arr(out.epaules / out.taille, 2);
  if (out.epaules > taille * 0.36) return {cou, err:"Bras trop levés : laisse-les pendre, à peine écartés du corps, puis reprends la photo."};
  if (mediane(t) > out.epaules * 0.93) al.push("Bras trop collés au corps : écarte-les un peu, sinon la taille est faussée.");
  const pente2 = (a, b) => arr(Math.atan2(y(a) - y(b), Math.abs(x(a) - x(b))) * 180 / Math.PI, 1); out.penteEp = pente2(11, 12); out.penteHa = pente2(23, 24); if (al.length) out.alerte = al[0]; return out;
}
function tourEstime(l, p) { const a = l / 2, b = p / 2; return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); }
// Coupe au cou : le visage n'est jamais gardé ni envoyé
function couper(c, cou) { if (!cou) return c; const y = Math.round(c.height * cou), d = document.createElement("canvas"); d.width = c.width; d.height = c.height - y; d.getContext("2d").drawImage(c, 0, -y); return d; }
const enOctets = c => new Promise(ok => c.toBlob(async b => ok(await b.arrayBuffer()), "image/jpeg", 0.86));

/* ---------- Analyse par Claude ou Gemini : consigne envoyée, réponse relue ---------- */
function consigne(photos) {
  const g = gras(), c = cible(), D = depense(), av = S.bilans[S.bilans.length - 1], V = volume(plus(jour(), -27), jour()), n = S.debut ? borne(ecart(S.debut, jour()) / 7, 1, 4) : 1, pt = pente(28), me = ["cou", "epaules", "poitrine", "taille", "hanches", "bras", "cuisse", "mollet"].map(k => mensAct(k) ? k + " " + mensAct(k) + " cm" : "").filter(Boolean).join(", ");
  const ph = photos.map(p => p.face + " du " + p.d + (p.m && p.m.epaules ? " (largeurs mesurées : épaules " + p.m.epaules + ", taille " + p.m.taille + ", hanches " + p.m.hanches + " cm)" : p.m && p.m.profTaille ? " (épaisseur taille " + p.m.profTaille + " cm)" : "")).join(" ; ");
  const ref = S.seances.length ? [...new Set(somme1(S.seances.slice(-10).map(s => s.ex.map(e => e.x))))].slice(0, 10).map(x => EX(x)[0] + " : " + nb(meilleure(x), 0) + " " + MESURE[EX(x)[5]] + (EX(x)[5] === "kg" ? " (max estimé)" : "")).join(" ; ") : "aucune séance notée";
  return `Tu es préparateur physique et tu connais bien l'anatomie et la composition corporelle. Analyse mes photos (je suis adulte, ce sont mes photos, visage coupé). Sois franc et précis : dis ce qui est mal comme ce qui est bien, sans flatterie ni méchanceté. Ne pose aucun diagnostic médical.

MES DONNÉES
${S.p.sexe === "h" ? "Homme" : "Femme"}, ${age()} ans, ${S.p.taille} cm, ${nb(poidsActuel(), 1)} kg. But : ${{perte:"perdre du gras", masse:"prendre du muscle", recomp:"perdre du gras et prendre du muscle", maintien:"garder mon poids"}[c.but]}${S.p.cible ? ", cible " + S.p.cible + " kg" : ""}. Niveau : ${["débutant", "intermédiaire", "avancé"][S.p.niveau]}. Séances prévues par semaine : ${S.p.nSalle} en salle, ${S.p.nStreet} en street workout.
Gras estimé : ${g ? nb(g.v, 1) + " % (" + g.src + ")" : "inconnu"}. Mesures : ${me || "aucune"}. Dépense estimée ${D.v} kcal, cible ${c.k} kcal et ${c.p} g de protéines. Tendance du poids : ${pt == null ? "pas encore connue" : nb(pt * 7, 2) + " kg par semaine"}.
Séries par muscle et par semaine (4 dernières semaines) : ${Object.keys(MUSCLES).map(m => m + " " + nb(V[m] / n, 1)).join(", ")}.
Meilleures performances : ${ref}.
Photos jointes : ${ph}.
${av ? "ANALYSE PRÉCÉDENTE du " + av.d + " : gras " + (av.gras ? av.gras.min + "-" + av.gras.max + " %" : "?") + ", notes " + Object.entries(av.muscles || {}).map(([m, x]) => m + " " + x.note).join(", ") + ". Dis où j'ai pris, où je n'ai pas pris, et où ça a baissé.\n" : ""}
RÈGLES
- Croise ce que tu vois avec mes séries et mes performances : un muscle en retard peut venir d'un manque de séries, d'une mauvaise exécution ou de la nourriture.
- Donne le gras en fourchette d'au moins 4 points. Si la lumière, l'angle ou le vêtement empêche de juger un muscle, mets sa note à null et dis-le.
- La morphologie (ossature, longueur des bras, clavicules, insertions) explique, mais ne condamne pas : pas d'étiquette ectomorphe ou endomorphe comme destin.
- Le métabolisme ne se voit pas sur une photo : n'en parle pas.
- Aucun régime de moins de ${plancher()} kcal, aucun produit dopant.
- Notes de 1 à 5 : 1 très en retard, 2 en retard, 3 équilibré, 4 bon, 5 point fort, par rapport à MON physique et mon niveau.

RÉPONDS UNIQUEMENT avec ce JSON, en français simple et en tutoyant, phrases courtes :
{"qualite":"ce que les photos permettent ou non de juger","confiance":"faible|moyenne|bonne","morpho":{"silhouette":"","ossature":"","clavicules":"","particularites":""},"gras":{"min":0,"max":0,"zones":"où il se stocke chez moi"},"muscles":{${Object.keys(MUSCLES).map(m => `"${m}":{"note":3,"com":""}`).join(",")}},"symetrie":"","posture":"","evolution":"où j'ai pris, où je n'ai pas pris","forts":["3 points forts"],"faibles":["3 points faibles"],"impression":"est-ce que j'ai l'air de m'entraîner plus ou moins que ce que je note","erreurs":["ce que j'ai l'air de mal faire"],"changer":["4 actions précises, avec chiffres"],"priorites":["2 ou 3 identifiants de muscles, pris dans la liste ci-dessus"],"exercices":["4 exercices utiles pour moi"]}`;
}
function lireAnalyse(t) {
  const a = t.indexOf("{"), b = t.lastIndexOf("}"); if (a < 0 || b < a) throw Error("Je ne trouve pas le résultat. Copie toute la réponse, de la première accolade { à la dernière }.");
  let j; const brut = t.slice(a, b + 1); try { j = JSON.parse(brut); } catch (e) { try { j = JSON.parse(brut.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, "$1")); } catch (f) { throw Error("La réponse est coupée ou abîmée. Demande : « redonne le JSON complet », puis recopie."); } }
  const tx = (v, n = 600) => typeof v === "string" ? v.slice(0, n) : "", li = v => Array.isArray(v) ? v.filter(x => typeof x === "string").slice(0, 8).map(x => x.slice(0, 400)) : [];
  if (!j.muscles && !j.forts) throw Error("Ce texte n'est pas une analyse de l'appli.");
  const o = {id:uid(), d:jour(), kg:poidsActuel(), qualite:tx(j.qualite), confiance:tx(j.confiance, 20), morpho:{}, muscles:{}, symetrie:tx(j.symetrie), posture:tx(j.posture), evolution:tx(j.evolution), impression:tx(j.impression), forts:li(j.forts), faibles:li(j.faibles), erreurs:li(j.erreurs), changer:li(j.changer), exercices:li(j.exercices), priorites:li(j.priorites).filter(m => MUSCLES[m]).slice(0, 3), gras:null};
  ["silhouette", "ossature", "clavicules", "particularites"].forEach(k => o.morpho[k] = tx((j.morpho || {})[k]));
  const mn = +(j.gras || {}).min, mx = +(j.gras || {}).max; if (mn >= 3 && mx <= 60 && mx >= mn) o.gras = {min:mn, max:mx, zones:tx(j.gras.zones)};
  Object.keys(MUSCLES).forEach(m => { const x = (j.muscles || {})[m]; if (x) o.muscles[m] = {note:x.note >= 1 && x.note <= 5 ? Math.round(x.note) : null, com:tx(x.com, 300)}; }); return o;
}
