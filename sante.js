/* Données Santé de l'iPhone. Un site n'a pas le droit de lire Santé : on passe par un raccourci (tous les jours) ou par l'export officiel (tout l'historique). */
const nombre = t => { const m = String(t).replace(/[\s\u00a0\u202f]/g, "").replace(",", ".").match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
function lireRaccourci(t) {
  const o = {}; let d = jour(); const N = {poids:"poids", masse:"poids", pas:"pas", actif:"kcal", energie:"kcal", énergie:"kcal", calories:"kcal", sommeil:"som", repos:"fc"};
  t.split(/[\n;]+/).forEach(l => { const m = l.match(/^\s*([a-zàâéèêîôûç]+)[^=:]*[=:]\s*(.+)$/i); if (!m) return; const k = m[1].toLowerCase(); if (k === "date") { const a = m[2].match(/(\d{4})-(\d{2})-(\d{2})/), b = m[2].match(/(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/); d = a ? a[0] : b ? b[3] + "-" + p2(b[2]) + "-" + p2(b[1]) : d; return; } if (N[k]) { const v = nombre(m[2]); if (v > 0) o[N[k]] = v; } });
  if (!Object.keys(o).length) return null; return {d, ...o};
}
function rangerSante(r) {
  const x = S.sante[r.d] || (S.sante[r.d] = {}); let n = 0;
  if (r.pas) { x.pas = Math.round(r.pas); n++; } if (r.kcal) { x.kcal = Math.round(r.kcal); n++; } if (r.som && r.som < 20) { x.som = arr(r.som, 1); n++; } if (r.fc > 25 && r.fc < 150) { x.fc = Math.round(r.fc); n++; }
  if (r.poids > 30 && r.poids < 300) { noterPoids(r.d, r.poids, "Santé"); n++; } return n;
}
function noterPoids(d, kg, src = "appli") { S.poids = S.poids.filter(p => p.d !== d); S.poids.push({d, kg:arr(kg, 1), src}); }

async function trouverXml(f) {
  if (/\.xml$/i.test(f.name)) return f.stream();
  const lire = async (a, b) => new DataView(await f.slice(a, b).arrayBuffer()), n0 = Math.max(0, f.size - 66000), fin = await lire(n0, f.size); let e = fin.byteLength - 22; while (e >= 0 && fin.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw Error("Ce fichier n'est pas l'export de Santé.");
  let nb0 = fin.getUint16(e + 10, true), sz = fin.getUint32(e + 12, true), of = fin.getUint32(e + 16, true); const G = (v, o) => Number(v.getBigUint64(o, true));
  if (of === 0xffffffff || sz === 0xffffffff || nb0 === 0xffff) { const loc = fin.getUint32(e - 20, true) === 0x07064b50 ? G(fin, e - 12) : null; if (loc == null) throw Error("Export illisible."); const z = await lire(loc, loc + 56); nb0 = G(z, 32); sz = G(z, 40); of = G(z, 48); }
  const cd = await lire(of, of + sz); let p = 0, best = null;
  for (let i = 0; i < nb0 && p + 46 <= cd.byteLength; i++) { const met = cd.getUint16(p + 10, true), nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true); let cs = cd.getUint32(p + 20, true), us = cd.getUint32(p + 24, true), lo = cd.getUint32(p + 42, true); const nom = new TextDecoder().decode(new Uint8Array(cd.buffer, p + 46, nl));
    for (let q = p + 46 + nl, z = q + xl; q + 4 <= z;) { const t = cd.getUint16(q, true), l = cd.getUint16(q + 2, true); if (t === 1) { let o = q + 4; if (us === 0xffffffff) { us = G(cd, o); o += 8; } if (cs === 0xffffffff) { cs = G(cd, o); o += 8; } if (lo === 0xffffffff) lo = G(cd, o); } q += 4 + l; }
    if (/\.xml$/i.test(nom) && !/cda/i.test(nom) && (!best || us > best.us)) best = {met, cs, us, lo}; p += 46 + nl + xl + cl; }
  if (!best) throw Error("Je ne trouve pas les données dans ce fichier."); const h = await lire(best.lo, best.lo + 30), deb = best.lo + 30 + h.getUint16(26, true) + h.getUint16(28, true), st = f.slice(deb, deb + best.cs).stream(); return best.met === 0 ? st : st.pipeThrough(new DecompressionStream("deflate-raw"));
}
async function importerSante(f, avance) {
  const R = (await trouverXml(f)).getReader(), dec = new TextDecoder(), A = {}, somJ = (t, d, s, v) => { const k = A[t] || (A[t] = {}), j = k[d] || (k[d] = {}); j[s] = (j[s] || 0) + v; }, att = (l, n) => { const i = l.indexOf(" " + n + '="'); if (i < 0) return ""; const a = i + n.length + 3; return l.slice(a, l.indexOf('"', a)); }, ms = t => Date.parse(t.replace(/^(\S+) (\S+) ([+-]\d\d)(\d\d)$/, "$1T$2$3:$4")); const kg = {}, fc = {}; let buf = "", lu = 0;
  const T = {HKQuantityTypeIdentifierStepCount:"pas", HKQuantityTypeIdentifierActiveEnergyBurned:"kcal", HKCategoryTypeIdentifierSleepAnalysis:"som", HKQuantityTypeIdentifierBodyMass:"kg", HKQuantityTypeIdentifierRestingHeartRate:"fc"};
  const ligne = l => { if (l.indexOf("<Record") < 0) return; const t = T[att(l, "type")]; if (!t) return; const v = att(l, "value"), s = att(l, "sourceName"), d = att(l, "startDate").slice(0, 10); if (d.length < 10) return;
    if (t === "som") { if (v.indexOf("Asleep") < 0) return; const a = ms(att(l, "startDate")), b = ms(att(l, "endDate")); if (b > a) somJ(t, att(l, "endDate").slice(0, 10), s, (b - a) / 36e5); }
    else if (t === "kg") { const u = att(l, "unit"); kg[d] = u === "lb" ? +v * 0.45359 : +v; } else if (t === "fc") (fc[d] || (fc[d] = [])).push(+v); else somJ(t, d, s, t === "kcal" && att(l, "unit") === "kJ" ? +v / 4.184 : +v); };
  for (;;) { const {done, value} = await R.read(); if (value) { lu += value.length; buf += dec.decode(value, {stream:true}); const i = buf.lastIndexOf(">"); if (i > 0) { buf.slice(0, i + 1).split("\n").forEach(ligne); buf = buf.slice(i + 1); } avance && avance(lu); } if (done) break; }
  let n = 0; const max = t => Object.entries(A[t] || {}).forEach(([d, o]) => { const v = Math.max(...Object.values(o)), x = S.sante[d] || (S.sante[d] = {}); if (!(v > 0)) return; if (t === "som") { if (v < 20) x.som = arr(v, 1); } else x[t] = Math.round(v); n++; }); // iPhone et montre comptent les mêmes pas : on garde la source la plus haute, sans additionner
  ["pas", "kcal", "som"].forEach(max); Object.entries(fc).forEach(([d, l]) => { (S.sante[d] || (S.sante[d] = {})).fc = Math.round(moy(l)); }); let w = 0; Object.entries(kg).forEach(([d, v]) => { if (v > 30 && v < 300 && !S.poids.some(p => p.d === d && p.src === "appli")) { noterPoids(d, v, "Santé"); w++; } });
  return {jours:Object.keys(S.sante).length, poids:w, n};
}
