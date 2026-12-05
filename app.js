'use strict';
/* MyTrainingTracking — PWA personnelle de suivi d'entraînement. Données stockées localement (localStorage + IndexedDB pour les photos).
   La bibliothèque d'exercices (BX, BUILTIN, isBuiltin) est dans data.js. */
const $ = (s, e = document) => e.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const KEY = 'mtt-v1';
const IMG = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
const VERSION = 'v4.0';

/* ---------- Langue ---------- */
let lang = 'fr';
const T = (fr, en) => lang === 'fr' ? fr : en;
const loc = () => lang === 'fr' ? 'fr-FR' : 'en-US';
const CATN = { chest: ['Pectoraux', 'Chest'], back: ['Dos', 'Back'], legs: ['Jambes', 'Legs'], glutes: ['Fessiers', 'Glutes'], shoulders: ['Épaules', 'Shoulders'], biceps: ['Biceps', 'Biceps'], triceps: ['Triceps', 'Triceps'], abs: ['Abdos', 'Abs'], cardio: ['Cardio', 'Cardio'], other: ['Autre', 'Other'] };
const CATS = Object.keys(CATN);
const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'glutes', 'abs'];
// Profil (Réglages) : 'm' homme, 'f' femme
const isF = () => S.settings.sex === 'f';
const catName = c => (CATN[c] || CATN.other)[lang === 'fr' ? 0 : 1];
const CAT_FROM_FR = Object.fromEntries(Object.entries(CATN).map(([k, v]) => [v[0], k]));

/* ---------- Modèles et programmes fournis ---------- */
const COMPOUND = new Set([0, 1, 2, 3, 8, 9, 10, 11, 12, 13, 16, 17, 18, 20, 21, 24, 26, 27, 38, 47, 50, 51, 55, 56, 57, 59, 60, 61, 62, 66, 67, 69, 72, 79, 81, 82, 88].map(i => 'd' + i));
const defaultReps = id => { const e = isBuiltin(id); if (!e) return 10; if (e.cat === 'abs') return 15; return COMPOUND.has(id) ? 8 : 12; };
const DEF_TPL = [
  ['push', 'Push (poussée)', 'Push', [[0, 4], [3, 3], [26, 3], [28, 3], [96, 3], [99, 3]]],
  ['pull', 'Pull (tirage)', 'Pull', [[9, 3], [10, 4], [13, 3], [30, 3], [31, 3], [33, 3]]],
  ['legs', 'Legs (jambes)', 'Legs', [[16, 4], [21, 3], [18, 3], [71, 3], [22, 3], [25, 4]]],
  ['upper', 'Haut du corps', 'Upper Body', [[0, 4], [10, 4], [26, 3], [12, 3], [31, 3], [35, 3]]],
  ['lower', 'Bas du corps', 'Lower Body', [[16, 4], [21, 3], [18, 3], [23, 3], [25, 4], [41, 3]]],
  ['full', 'Corps complet', 'Full Body', [[16, 3], [0, 3], [10, 3], [26, 3], [23, 3], [39, 3]]]
];
/* PHUL (Power Hypertrophy Upper Lower, Brandon Campbell) : [index exercice, séries (bas de la fourchette), reps visées (haut de la fourchette)] */
const PHUL_TPL = [
  ['phulUP', 'PHUL – Haut (force)', 'PHUL – Upper Power', [[0, 3, 5], [3, 3, 10], [10, 3, 5], [12, 3, 10], [26, 2, 8], [31, 2, 10], [36, 2, 10]]],
  ['phulLP', 'PHUL – Bas (force)', 'PHUL – Lower Power', [[16, 3, 5], [8, 3, 5], [18, 3, 15], [23, 3, 10], [25, 4, 10]]],
  ['phulUH', 'PHUL – Haut (hypertrophie)', 'PHUL – Upper Hypertrophy', [[2, 3, 12], [48, 3, 12], [13, 3, 12], [11, 3, 12], [28, 3, 12], [90, 3, 12], [35, 3, 12]]],
  ['phulLH', 'PHUL – Bas (hypertrophie)', 'PHUL – Lower Hypertrophy', [[17, 3, 12], [69, 3, 12], [22, 3, 15], [23, 3, 15], [73, 3, 12], [74, 3, 12]]]
];
/* Power Muscle Burn 4 jours (Steve Shaw) : power 3-5, muscle 6-12, burn = 40 reps au total (pause-repos) */
const PMB_TPL = [
  ['pmbCB', 'PMB – Pecs & biceps', 'PMB – Chest & Biceps', [[0, 4, 5], [2, 2, 12], [1, 2, 12], [48, 2, 40], [124, 2, 5], [31, 2, 12], [125, 1, 40]]],
  ['pmbQH', 'PMB – Quadriceps & ischios', 'PMB – Quads & Hamstrings', [[16, 4, 5], [18, 2, 12], [17, 2, 12], [18, 2, 40], [21, 2, 5], [23, 2, 12], [71, 1, 40]]],
  ['pmbST', 'PMB – Épaules & triceps', 'PMB – Shoulders & Triceps', [[126, 4, 5], [81, 2, 12], [83, 2, 12], [28, 2, 40], [38, 2, 5], [127, 2, 12], [36, 2, 12], [35, 1, 40]]],
  ['pmbBCA', 'PMB – Dos, mollets & abdos', 'PMB – Back, Calves & Abs', [[8, 2, 5], [10, 2, 12], [12, 2, 12], [13, 2, 40], [73, 2, 15], [74, 2, 40], [39, 3, 15]]]
];
/* Profil femme : bas du corps / fessiers ×2, haut du corps, corps complet (ajouté quand on choisit « Femme » dans les réglages) */
const FEM_TPL = [
  ['femGL', 'Femme – Fessiers & ischios', 'Women – Glutes & Hamstrings', [[24, 4, 10], [21, 3, 10], [20, 3, 10], [75, 3, 15], [78, 3, 12], [71, 3, 12]]],
  ['femUP', 'Femme – Haut du corps', 'Women – Upper Body', [[12, 3, 10], [27, 3, 10], [11, 3, 10], [1, 3, 10], [28, 3, 15], [30, 3, 15]]],
  ['femQG', 'Femme – Quadriceps & fessiers', 'Women – Quads & Glutes', [[68, 4, 10], [18, 3, 12], [122, 3, 10], [77, 3, 12], [70, 3, 10], [25, 3, 15]]],
  ['femFB', 'Femme – Corps complet', 'Women – Full Body', [[24, 3, 10], [68, 3, 10], [12, 3, 10], [27, 3, 10], [120, 3, 12], [40, 3, 30]]]
];
const TPL_PACKS = [['seedTpl', DEF_TPL], ['seedPhul', PHUL_TPL], ['seedPmb', PMB_TPL]];
const FEM_PACK = ['seedFem', FEM_TPL];
const ALL_TPL = [...TPL_PACKS, FEM_PACK].flatMap(p => p[1]);
const seedTpls = (d, list) => { for (const [k, fr, en, items] of list) { const id = uid() + k; d.templates.push({ id, name: lang === 'fr' ? fr : en, items: items.map(([i, s, r]) => ({ exId: 'd' + i, sets: s, reps: r || defaultReps('d' + i) })) }); d.defTpl[k] = id; } };
const PROGS = [
  ['PPL ×2 (6 jours / semaine)', 'PPL ×2 (6 days / week)', ['push', 'pull', 'legs', 'push', 'pull', 'legs', null]],
  ['PPL (3 jours / semaine)', 'PPL (3 days / week)', ['push', 'pull', 'legs', null]],
  ['Haut / Bas (4 jours / semaine)', 'Upper / Lower (4 days / week)', ['upper', 'lower', null, 'upper', 'lower', null, null]],
  ['Corps complet ×3', 'Full Body ×3', ['full', null, 'full', null, 'full', null, null]],
  ['PHUL – force + hypertrophie (4 jours / semaine)', 'PHUL – Power + Hypertrophy (4 days / week)', ['phulUP', 'phulLP', null, 'phulUH', 'phulLH', null, null]],
  ['Power Muscle Burn (4 jours / semaine)', 'Power Muscle Burn (4 days / week)', ['pmbCB', null, 'pmbQH', 'pmbST', null, 'pmbBCA', null]],
  ['Femme – fessiers & silhouette (4 jours / semaine)', 'Women – glutes & toning (4 days / week)', ['femGL', 'femUP', null, 'femQG', 'femFB', null, null], 'seedFem']
];
const METRICS = [['weight', 'Poids du corps', 'Body weight', 'W'], ['bf', 'Masse grasse', 'Body fat', '%'], ['chest', 'Poitrine', 'Chest', 'cm'], ['waist', 'Tour de taille', 'Waist', 'cm'], ['hips', 'Hanches', 'Hips', 'cm'], ['arm', 'Bras', 'Arm', 'cm'], ['thigh', 'Cuisse', 'Thigh', 'cm'], ['calf', 'Mollet', 'Calf', 'cm']];
// Profil femme : tour de taille, hanches et cuisse en premier
const metricList = () => isF() ? ['weight', 'bf', 'waist', 'hips', 'thigh', 'chest', 'arm', 'calf'].map(k => METRICS.find(m => m[0] === k)) : METRICS;
const KINDS = [['n', 'Normale', 'Normal'], ['w', 'Échauffement', 'Warm-up'], ['d', 'Drop set', 'Drop set'], ['f', 'Jusqu’à l’échec', 'To failure']];
const RESTS = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];
const PLATES = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };
const PCOL = { 25: '#e5484d', 20: '#3e63dd', 15: '#e2b714', 10: '#30a46c', 5: '#d9d9d9', 2.5: '#7c7f8a', 1.25: '#b5b5b5', 45: '#3e63dd', 35: '#e2b714' };

/* ---------- État ---------- */
function fresh() {
  return { v: 3, templates: [], workouts: [], active: null, custom: [], exSet: {}, body: {}, program: null, defTpl: {}, lastExport: 0,
    settings: { unit: 'kg', rest: 90, lang: (navigator.language || '').startsWith('fr') ? 'fr' : 'en', pin: null, bar: 20, wake: true, sex: 'm' } };
}
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!d || typeof d !== 'object') d = fresh();
  const f = fresh();
  d = Object.assign(f, d); d.settings = Object.assign(fresh().settings, d.settings || {});
  if (Array.isArray(d.exercises)) { // migration v1 -> v2
    d.custom = d.exercises.filter(e => !isBuiltin(e.id)).map(e => ({ ...e, cat: CATN[e.cat] ? e.cat : (CAT_FROM_FR[e.cat] || 'other'), custom: true }));
    delete d.exercises;
  }
  lang = d.settings.lang;
  for (const [flag, list] of TPL_PACKS) if (!d[flag]) { seedTpls(d, list); d[flag] = 1; } // chaque pack est ajouté une seule fois, aussi chez les utilisateurs existants
  if (d.settings.sex === 'f' && !d.seedFem) { seedTpls(d, FEM_TPL); d.seedFem = 1; } // ex. après import d'une sauvegarde au profil femme
  for (const [k, fr, en] of ALL_TPL) if (!d.defTpl[k]) { const t = d.templates.find(t => t.name === fr || t.name === en); if (t) d.defTpl[k] = t.id; }
  d.templates.forEach(t => t.items.forEach(i => { if (!i.reps) i.reps = defaultReps(i.exId); }));
  return d;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast(T('Erreur de sauvegarde', 'Save error')); } }
let S = load(); save();
let tab = 'home', exQuery = '', pickCb = null, exFormCb = null, tplDraft = null, calM = null, cmpSel = null, PH = {}, photoURLs = [];

/* ---------- Utilitaires ---------- */
const allEx = () => BUILTIN.concat(S.custom);
const ex = id => isBuiltin(id) || S.custom.find(e => e.id === id) || { id, name: T('(exercice supprimé)', '(deleted exercise)'), cat: 'other', type: 'wr', custom: true };
const exName = e => e.custom ? e.name : (lang === 'fr' ? e.fr : e.en);
const exOpt = id => S.exSet[id] || {};
const labels = e => e.type === 'dt' ? ['km', 'min'] : [S.settings.unit, 'reps'];
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const fmtN = n => (Math.round(n * 10) / 10).toLocaleString(loc());
/* Valeur de saisie avec le séparateur décimal de la langue (62,5 en français, 62.5 en anglais) */
const fmtIn = v => v === '' || v == null ? '' : lang === 'fr' ? String(v).replace('.', ',') : String(v).replace(',', '.');
const fmtK = n => n >= 1000 ? (Math.round(n / 100) / 10).toLocaleString(loc()) + 'k' : fmtN(n);
const e1rm = (w, r) => (r > 0 && w > 0) ? (r === 1 ? w : w * (1 + r / 30)) : 0;
const metric = (e, s) => e.type === 'dt' ? num(s.a) : e1rm(num(s.a), num(s.b));
const work = sets => sets.filter(s => s.kind !== 'w');
const blankSet = (kind = 'n') => ({ a: '', b: '', done: false, kind, rpe: '' });
// Incrément de progression par défaut : profil femme = petits sauts (1,25 kg / 2,5 lb) pour le haut du corps
const UPPER = new Set(['chest', 'back', 'shoulders', 'biceps', 'triceps']);
const defInc = exId => { const kg = S.settings.unit === 'kg', small = isF() && exId && UPPER.has(ex(exId).cat); return kg ? (small ? 1.25 : 2.5) : (small ? 2.5 : 5); };
const roundW = w => { const st = S.settings.unit === 'kg' ? 2.5 : 5; return Math.max(0, Math.round(w / st) * st); };
const fmtDate = t => new Date(t).toLocaleDateString(loc(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const shortDate = t => new Date(t).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: '2-digit' });
function fmtDur(ms) { const m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? `${h} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; }
function fmtClock(s) { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; }
function volume(w) { let v = 0; for (const it of w.items) { if (ex(it.exId).type === 'dt') continue; for (const s of work(it.sets)) if (s.done !== false) v += num(s.a) * num(s.b); } return v; }
function prevItem(exId) { for (let i = S.workouts.length - 1; i >= 0; i--) { const it = S.workouts[i].items.find(x => x.exId === exId); if (it) return it; } return null; }
const prevWork = exId => { const it = prevItem(exId); return it ? work(it.sets) : null; };
function bestOf(exId, ws) { const e = ex(exId); let b = 0; for (const w of ws) for (const it of w.items) if (it.exId === exId) for (const s of work(it.sets)) b = Math.max(b, metric(e, s)); return b; }
const countEx = id => S.workouts.reduce((n, w) => n + (w.items.some(it => it.exId === id) ? 1 : 0), 0);
const workIdx = (it, j) => it.sets.slice(0, j).filter(s => s.kind !== 'w').length;
/* Surcharge progressive : si toutes les séries de travail de la dernière séance ont atteint l'objectif de reps, on propose +incrément */
function suggestion(it) {
  const e = ex(it.exId); if (e.type !== 'wr' || !it.target) return null;
  const pw = (prevWork(it.exId) || []).filter(s => s.kind !== 'd'); if (!pw.length) return null; // les drop sets (volontairement plus légers) ne comptent pas
  const w = Math.max(...pw.map(s => num(s.a)));
  if (w > 0 && pw.every(s => num(s.b) >= it.target)) return { a: fmtIn(Math.round((w + (exOpt(it.exId).inc || defInc(it.exId))) * 100) / 100), b: String(it.target), up: true };
  return null;
}
function ph(it, j) {
  // Valeurs grisées = séance précédente (la suggestion de progression s'applique en touchant « ↑ Progression »)
  const s = it.sets[j]; if (s.kind === 'w') return null;
  const pw = prevWork(it.exId), p = pw && pw[workIdx(it, j)];
  if (p) return { a: fmtIn(p.a), b: fmtIn(p.b) };
  for (let k = j - 1; k >= 0; k--) { const q = it.sets[k]; if (q.kind !== 'w' && (q.a !== '' || q.b !== '')) return { a: fmtIn(q.a), b: fmtIn(q.b) }; }
  return null;
}
/* Superset : un exercice n'est lié au suivant que s'il existe bien un suivant */
const ssLinked = (items, i) => !!(items[i] && items[i].ss && i < items.length - 1);
function defaultName() { const h = new Date().getHours(); return h < 12 ? T('Entraînement du matin', 'Morning Workout') : h < 18 ? T('Entraînement de l’après-midi', 'Afternoon Workout') : T('Entraînement du soir', 'Evening Workout'); }
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2400); }
const kindLetter = k => ({ w: 'W', d: 'D', f: 'F' }[k] || '');
const setLabel = (e, s) => e.type === 'dt' ? `${fmtN(num(s.a))} km · ${fmtN(num(s.b))} min` : `${fmtN(num(s.a))} ${S.settings.unit} × ${fmtN(num(s.b))}${s.rpe ? ` @${s.rpe}` : ''}`;
function bestSetLabel(e, sets) { let b = null, bm = -1; for (const s of work(sets)) { const m = metric(e, s) || num(s.b); if (m > bm) { bm = m; b = s; } } return b ? setLabel(e, b) : ''; }
const thumb = e => e.img ? `<img class="th" loading="lazy" src="${IMG}${e.img}/0.jpg" alt="">` : `<span class="th ph">${esc(exName(e).charAt(0).toUpperCase())}</span>`;
const repMax = (sets, n) => Math.max(0, ...work(sets).filter(s => num(s.b) >= n).map(s => num(s.a)));
function tplMinutes(t) { const rest = S.settings.rest || 90, sets = t.items.reduce((n, i) => n + i.sets, 0); return Math.max(5, Math.round((sets * (45 + rest) + t.items.length * 60) / 300) * 5); }
const tplDurLabel = t => `⏱ ≈ ${fmtDur(tplMinutes(t) * 60000)} · ${t.items.reduce((n, i) => n + i.sets, 0)} ${T('séries', 'sets')}`;
const tplName = id => { const t = S.templates.find(x => x.id === id); return t ? t.name : T('(modèle supprimé)', '(deleted template)'); };
const metricInfo = k => { const m = METRICS.find(x => x[0] === k); return { k, name: lang === 'fr' ? m[1] : m[2], unit: m[3] === 'W' ? S.settings.unit : m[3] }; };

/* ---------- Son ---------- */
let actx;
function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} }
function beep() {
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  if (!actx) return; const t = actx.currentTime;
  [0, .25, .5].forEach(d => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.3, t + d + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d + .18); o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + .2); });
}

/* ---------- Écran toujours allumé ---------- */
let wakeLock = null;
async function updateWake() {
  const want = S.settings.wake && S.active && !document.hidden && 'wakeLock' in navigator;
  if (want && !wakeLock) { try { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } catch (e) {} }
  else if (!want && wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
}

/* ---------- Code PIN ---------- */
let L = null, fails = 0, blockedUntil = 0, hiddenAt = 0;
async function hashPin(salt, pin) { const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin)); return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join(''); }
function showLock(mode, cb = null, cancelable = false) { L = { mode, buf: '', first: '', cb, cancelable }; $('#lock').hidden = false; setScrollLock('pin', true); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); drawLock(); }
function hideLock() { L = null; $('#lock').hidden = true; setScrollLock('pin', false); }
function drawLock(msg, bad) {
  const m = $('#lkMsg');
  m.textContent = msg || { unlock: T('Entre ton code', 'Enter your passcode'), verify: T('Confirme avec ton code', 'Confirm with your passcode'), set1: T('Choisis un code à 4 chiffres', 'Choose a 4-digit passcode'), set2: T('Retape le code', 'Re-enter the passcode') }[L.mode];
  m.classList.toggle('bad', !!bad);
  $('#lkDots').innerHTML = [0, 1, 2, 3].map(i => `<i class="${i < L.buf.length ? 'on' : ''}"></i>`).join('');
  const c = $('#lkCancel'); c.hidden = !L.cancelable; c.textContent = T('Annuler', 'Cancel');
}
async function pinKey(k) {
  if (!L) return;
  if (Date.now() < blockedUntil) return drawLock(T(`Trop d’essais. Réessaie dans ${Math.ceil((blockedUntil - Date.now()) / 1000)} s`, `Too many attempts. Try again in ${Math.ceil((blockedUntil - Date.now()) / 1000)} s`), true);
  if (k === 'del') { L.buf = L.buf.slice(0, -1); return drawLock(); }
  if (L.buf.length >= 4) return;
  L.buf += k; drawLock();
  if (L.buf.length < 4) return;
  const pin = L.buf; await new Promise(r => setTimeout(r, 120)); L.buf = '';
  if (L.mode === 'set1') { L.first = pin; L.mode = 'set2'; return drawLock(); }
  if (L.mode === 'set2') {
    if (pin !== L.first) { L.mode = 'set1'; return drawLock(T('Les codes ne correspondent pas. Recommence.', 'Passcodes don’t match. Try again.'), true); }
    const salt = uid(); S.settings.pin = { salt, hash: await hashPin(salt, pin) }; save(); hideLock(); render(); toast(T('Code activé 🔒', 'Passcode enabled 🔒')); return;
  }
  if (await hashPin(S.settings.pin.salt, pin) !== S.settings.pin.hash) {
    if (++fails >= 5) { fails = 0; blockedUntil = Date.now() + 30000; }
    $('#lkDots').classList.add('shake'); setTimeout(() => $('#lkDots').classList.remove('shake'), 400);
    return drawLock(T('Code incorrect', 'Wrong passcode'), true);
  }
  fails = 0; const cb = L.cb; hideLock(); if (cb) cb();
}
const requirePin = cb => S.settings.pin ? showLock('verify', cb, true) : cb();

/* ---------- Photos (IndexedDB) ---------- */
let _db;
const db = () => _db || (_db = new Promise((res, rej) => { const r = indexedDB.open('mtt-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
const idbReq = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const pStore = async mode => (await db()).transaction('p', mode).objectStore('p');
const photoAll = async () => idbReq((await pStore('readonly')).getAll());
const photoPut = async p => idbReq((await pStore('readwrite')).put(p));
const photoDel = async id => idbReq((await pStore('readwrite')).delete(id));
const photoClear = async () => idbReq((await pStore('readwrite')).clear());
function resizeImg(file, max = 1280) {
  return new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * r); c.height = Math.round(img.naturalHeight * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      c.toBlob(b => b ? res(b) : rej(new Error('blob')), 'image/jpeg', .82);
    };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); };
    img.src = u;
  });
}
async function loadPhotos() {
  const box = $('#photos'); if (!box) return;
  let ps = [];
  try { ps = await photoAll(); } catch (e) { box.innerHTML = `<p class="muted small">${T('Photos indisponibles sur cet appareil.', 'Photos unavailable on this device.')}</p>`; return; }
  if (!$('#photos')) return;
  photoURLs.forEach(u => URL.revokeObjectURL(u)); photoURLs = []; PH = {};
  ps.sort((a, b) => b.t - a.t);
  box.innerHTML = (cmpSel ? `<div class="hint">${T('Choisis 2 photos à comparer', 'Pick 2 photos to compare')} (${cmpSel.length}/2) <button class="link" data-act="photoCmpOff">${T('Annuler', 'Cancel')}</button></div>` : '') +
    (ps.length ? `<div class="pgrid">${ps.map(p => { const u = URL.createObjectURL(p.blob); photoURLs.push(u); PH[p.id] = { ...p, url: u };
      return `<button class="ph-it ${cmpSel && cmpSel.includes(p.id) ? 'sel' : ''}" data-act="photoOpen" data-id="${p.id}"><img src="${u}" alt=""><span>${shortDate(p.t)}</span></button>`; }).join('')}</div>`
      : `<p class="muted small">${T('Aucune photo. Elles restent uniquement sur ton téléphone.', 'No photos. They stay on your phone only.')}</p>`);
}

/* ---------- Feuilles (bottom sheets) ---------- */
/* Blocage du défilement de la page derrière une fenêtre (iOS ignore overflow:hidden sur body :
   on fige le body en position fixe et on restaure la position exacte à la fermeture) */
const scrollLocks = new Set(); let lockedY = 0;
function setScrollLock(reason, on) {
  const before = scrollLocks.size > 0;
  if (on) scrollLocks.add(reason); else scrollLocks.delete(reason);
  const after = scrollLocks.size > 0, b = document.body.style;
  if (after && !before) { lockedY = window.scrollY; b.position = 'fixed'; b.top = `-${lockedY}px`; b.left = '0'; b.right = '0'; b.width = '100%'; }
  else if (!after && before) { b.position = b.top = b.left = b.right = b.width = ''; window.scrollTo(0, lockedY); }
}
function openSheet(html) { $('#sheet').innerHTML = html; $('#sheetWrap').hidden = false; setScrollLock('sheet', true); }
function closeSheet() { $('#sheetWrap').hidden = true; $('#sheet').innerHTML = ''; setScrollLock('sheet', false); }
const closeBtn = () => `<button class="link" data-act="closeSheet">${T('Fermer', 'Close')}</button>`;
const cancelBtn = () => `<button class="link" data-act="closeSheet">${T('Annuler', 'Cancel')}</button>`;
const sheetHead = (title, left = '', right = closeBtn()) => `<div class="sh-h">${left || '<span style="width:60px"></span>'}<h3>${title}</h3>${right}</div>`;

/* ---------- Graphiques ---------- */
function weekStart(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
function weekly(fn) { const now = weekStart(Date.now()), W = 7 * 864e5, c = Array(8).fill(0); for (const w of S.workouts) { const k = Math.round((now - weekStart(w.start)) / W); if (k >= 0 && k < 8) c[7 - k] += fn(w); } return c; }
function barsCard(title, c, f = n => n) { const mx = Math.max(1, ...c); return `<div class="card"><div class="muted small" style="margin:0">${title}</div><div class="bars">${c.map(n => `<div class="bc"><span>${n ? f(n) : ''}</span><div class="b" style="height:${n / mx * 80}%"></div></div>`).join('')}</div></div>`; }
function chart(pts, unit) {
  if (pts.length < 2) return `<p class="muted small">${T('Le graphique apparaîtra après 2 valeurs.', 'The chart appears after 2 values.')}</p>`;
  const W = 320, H = 140, p = 22, vs = pts.map(q => q.v), mn = Math.min(...vs), mx = Math.max(...vs), r = mx - mn || 1;
  const x = i => p + (W - 2 * p) * i / (pts.length - 1), y = v => H - p - (H - 2 * p - 10) * (v - mn) / r;
  const d = pts.map((q, i) => `${x(i).toFixed(1)},${y(q.v).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart"><line x1="${p}" x2="${W - p}" y1="${H - p}" y2="${H - p}" class="ax"/>
  <polyline points="${d}" class="ln"/>${pts.map((q, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(q.v).toFixed(1)}" r="3" class="dt"/>`).join('')}
  <text x="${p}" y="16" class="tx">max ${fmtN(mx)} ${unit} · min ${fmtN(mn)}</text><text x="${W - p}" y="${H - 6}" text-anchor="end" class="tx">${pts.length} ${T('valeurs', 'values')}</text></svg>`;
}
const fmtShort = t => new Date(t).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: '2-digit' });
// Base des barres : sous la valeur min pour que la progression reste visible
const barBase = vs => { const mn = Math.min(...vs), mx = Math.max(...vs); return mx === mn ? 0 : Math.max(0, mn - (mx - mn) * 0.35); };
// Écart signé : +2,5 / −1 / ±0
const fmtD = d => (d > 0.05 ? '+' : d < -0.05 ? '−' : '±') + fmtN(Math.abs(d));
const pctOf = (a, b) => b ? Math.round((a - b) / b * 100) : 0;
// Classe de chaque barre : 'pr' nouveau record, 'up' progrès ou égal, 'dn' en baisse, 'st' première séance
const barKinds = vs => vs.map((v, i) => i === 0 ? 'st' : v > Math.max(...vs.slice(0, i)) + 1e-9 ? 'pr' : v >= vs[i - 1] - 1e-9 ? 'up' : 'dn');
// En-tête de progression : valeur actuelle + écarts depuis le début et depuis la séance précédente
function progHead(all, unit) {
  const n = all.length, last = all[n - 1].v;
  if (n < 2) return `<div class="phd"><div><b class="pbig">${fmtN(last)}</b> ${unit}</div><div class="muted small">${T('Première séance enregistrée : ta progression s’affichera dès la prochaine.', 'First workout logged: your progress shows from the next one.')}</div></div>`;
  const first = all[0].v, prev = all[n - 2].v, dT = last - first, dP = last - prev, pc = pctOf(last, first);
  const pill = (d, txt) => `<span class="pill ${d > 0.05 ? 'pos2' : d < -0.05 ? 'neg2' : ''}">${d > 0.05 ? '▲' : d < -0.05 ? '▼' : '='} ${txt}</span>`;
  return `<div class="phd"><div><b class="pbig">${fmtN(last)}</b> ${unit} <span class="muted small">· ${T('dernière séance', 'last workout')}</span></div>
  <div class="pills">${pill(dT, `${fmtD(dT)} ${unit}${pc ? ` (${pc > 0 ? '+' : ''}${pc} %)` : ''} ${T('depuis le début', 'since start')}`)}${pill(dP, `${fmtD(dP)} ${unit} ${T('vs séance précédente', 'vs previous')}`)}</div></div>`;
}
// Graphique en barres : une barre par séance (30 dernières au plus), ligne pointillée = point de départ,
// vert = nouveau record, bleu = progrès ou égal, gris = en baisse
function barChart(all, unit) {
  if (!all.length) return `<p class="muted small">${T('Pas encore de données.', 'No data yet.')}</p>`;
  const pts = all.slice(-30), W = 320, H = 160, pl = 6, pr = 6, top = 22, bot = 20, vs = pts.map(q => q.v), kinds = barKinds(all.map(q => q.v)).slice(-pts.length);
  const mx = Math.max(...vs), base = barBase(vs), n = pts.length, slot = (W - pl - pr) / n, bw = Math.max(3, Math.min(30, slot * 0.72));
  const y = v => H - bot - ((H - top - bot) * (v - base) / ((mx - base) || 1) + 3);
  const best = vs.lastIndexOf(mx), showAll = n <= 8;
  const bars = pts.map((q, i) => { const x = pl + slot * i + (slot - bw) / 2, yy = y(q.v), cx = x + bw / 2;
    const lab = showAll || i === n - 1 || i === best ? `<text x="${cx.toFixed(1)}" y="${(yy - 5).toFixed(1)}" text-anchor="middle" class="bv ${i === n - 1 ? 'bvl' : ''}">${fmtN(q.v)}</text>` : '';
    return `<rect x="${x.toFixed(1)}" y="${yy.toFixed(1)}" width="${bw.toFixed(1)}" height="${(H - bot - yy).toFixed(1)}" rx="3" class="b-${kinds[i]}"/>${lab}`; }).join('');
  const y0 = y(all[0].v);
  return `${progHead(all, unit)}<svg viewBox="0 0 ${W} ${H}" class="chart bars2"><line x1="${pl}" x2="${W - pr}" y1="${H - bot}" y2="${H - bot}" class="ax"/>${bars}
  ${n > 1 ? `<line x1="${pl}" x2="${W - pr}" y1="${y0.toFixed(1)}" y2="${y0.toFixed(1)}" class="start"/>` : ''}
  <text x="${pl}" y="${H - 5}" class="tx">${fmtShort(pts[0].t)}</text><text x="${W - pr}" y="${H - 5}" text-anchor="end" class="tx">${n > 1 ? fmtShort(pts[n - 1].t) : ''}</text></svg>
  <div class="legend"><span><i class="b-pr"></i>${T('Record', 'Record')}</span><span><i class="b-up"></i>${T('Progrès / égal', 'Up / same')}</span><span><i class="b-dn"></i>${T('En baisse', 'Down')}</span>${n > 1 ? `<span><i class="lstart"></i>${T('Départ', 'Start')}</span>` : ''}</div>
  ${all.length > 30 ? `<div class="muted small">${T('30 dernières séances sur', 'Last 30 workouts of')} ${all.length}</div>` : ''}`;
}
// Mini-barres (mêmes couleurs que le grand graphique)
function miniBars(all) {
  const vs = all.slice(-12), kinds = barKinds(all).slice(-vs.length), W = 72, H = 26, n = vs.length, mx = Math.max(...vs), base = barBase(vs), slot = Math.min(W / Math.max(n, 1), 10), bw = Math.max(2, slot * 0.68), x0 = W - slot * n;
  return `<svg viewBox="0 0 ${W} ${H}" class="spark">${vs.map((v, i) => { const hh = (H - 3) * (v - base) / ((mx - base) || 1) + 3;
    return `<rect x="${(x0 + slot * i + (slot - bw) / 2).toFixed(1)}" y="${(H - hh).toFixed(1)}" width="${bw.toFixed(1)}" height="${hh.toFixed(1)}" rx="1" class="b-${kinds[i]}"/>`; }).join('')}</svg>`;
}
// Bilan de progression d'une séance : pour chaque exercice, aujourd'hui vs la dernière fois et vs le début
function progRecap(w) {
  const seen = new Set(), rows = [];
  for (const it of w.items) {
    if (seen.has(it.exId)) continue; seen.add(it.exId);
    const e = ex(it.exId), [, , , unit, all] = exSeries(e, exHistory(it.exId).filter(h => h.t <= w.start))[0];
    const k = all.findIndex(q => q.t === w.start); if (k < 0) continue;
    const pts = all.slice(0, k + 1), v = pts[k].v, prev = k ? pts[k - 1].v : null, isPR = k > 0 && v > Math.max(...pts.slice(0, k).map(q => q.v)) + 1e-9;
    rows.push(`<button class="li prog" data-act="exInfo" data-id="${e.id}">${thumb(e)}<span class="nm">${esc(exName(e))}<br><span class="small ${prev == null ? 'muted' : v > prev + 0.05 ? 'okc' : v < prev - 0.05 ? 'muted' : 'muted'}">${prev == null ? T('1re fois', 'First time')
      : `${v > prev + 0.05 ? '▲' : v < prev - 0.05 ? '▼' : '='} ${fmtD(v - prev)} ${unit} ${T('vs dernière fois', 'vs last time')}`}</span></span>${miniBars(pts.map(q => q.v))}<span class="small pv"><b>${fmtN(v)}</b>${isPR ? '<br>🏆 PR' : k ? `<br><span class="muted">${pctOf(v, pts[0].v) > 0 ? '+' : ''}${pctOf(v, pts[0].v)} %</span>` : ''}</span></button>`);
  }
  return rows.length ? `<div class="sec" style="margin-top:14px"><h2>📈 ${T('Ta progression', 'Your progress')}</h2></div><div class="muted small">${T('1RM estimé (ou distance) de cette séance, comparé à la précédente. % = depuis ta 1re séance.', 'Est. 1RM (or distance) this workout vs the previous one. % = since your first workout.')}</div><div class="card" style="padding:4px 14px;background:var(--card2)">${rows.join('')}</div>` : '';
}
// Séances d'un exercice, dans l'ordre chronologique
function exHistory(id) { const h = []; for (const w of S.workouts) for (const it of w.items) if (it.exId === id) h.push({ t: w.start, it }); return h.sort((a, b) => a.t - b.t); }
// Courbes disponibles pour un exercice : [clé, titre, libellé court, unité, points]
function exSeries(e, hist) {
  const mk = f => hist.map(h => ({ t: h.t, v: f(work(h.it.sets).filter(s => s.done !== false)) })).filter(q => q.v > 0);
  const best = (ss, f) => Math.max(0, ...ss.map(f)), u = S.settings.unit;
  return e.type === 'dt'
    ? [['dist', T('Distance max par séance', 'Max distance per workout'), 'Distance', 'km', mk(ss => best(ss, s => num(s.a)))],
       ['time', T('Durée totale par séance', 'Total time per workout'), T('Durée', 'Time'), 'min', mk(ss => ss.reduce((a, s) => a + num(s.b), 0))]]
    : [['1rm', T('Meilleur 1RM estimé par séance', 'Best estimated 1RM per workout'), '1RM', u, mk(ss => best(ss, s => metric(e, s)))],
       ['max', T('Charge max par séance', 'Heaviest weight per workout'), T('Charge max', 'Max weight'), u, mk(ss => best(ss, s => num(s.a)))],
       ['vol', T('Volume par séance (charge × reps)', 'Volume per workout (weight × reps)'), 'Volume', u, mk(ss => ss.reduce((a, s) => a + num(s.a) * num(s.b), 0))],
       ['reps', T('Meilleure série en répétitions', 'Most reps in a set'), 'Reps', 'reps', mk(ss => best(ss, s => num(s.b)))]];
}
// Progrès : tous les exercices de l'historique, les plus récents d'abord
function progList() {
  const rows = allEx().map(e => { const h = exHistory(e.id); if (!h.length) return null; const pts = exSeries(e, h)[0][4]; return pts.length ? { e, pts, last: h[h.length - 1].t } : null; })
    .filter(Boolean).sort((a, b) => b.last - a.last);
  if (!rows.length) return '';
  return `<div class="sec"><h2>📊 ${T('Progression par exercice', 'Progress by exercise')}</h2></div>
  <div class="muted small">${T('1RM estimé (ou distance) à chaque séance · vert = record · % = depuis ta 1re séance. Touche un exercice pour le détail.', 'Est. 1RM (or distance) each workout · green = record · % = since your first workout. Tap an exercise for details.')}</div>
  <div class="card" style="padding:4px 14px">${rows.map(({ e, pts }) => { const f = pts[0].v, l = pts[pts.length - 1].v, pc = f ? Math.round((l - f) / f * 100) : 0;
    return `<button class="li prog" data-act="exInfo" data-id="${e.id}">${thumb(e)}<span class="nm">${esc(exName(e))}<br><span class="muted small">${pts.length} ${T('séance(s)', 'workout(s)')}</span></span>${miniBars(pts.map(q => q.v))}<span class="small pv"><b>${fmtN(l)}</b>${pts.length > 1 ? `<br><span class="${pc > 0 ? 'okc' : 'muted'}">${pc > 0 ? '▲ +' : pc < 0 ? '▼ ' : '= '}${pc} %</span>` : ''}</span></button>`; }).join('')}</div>`;
}
function muscleCounts(days = 7) {
  const from = Date.now() - days * 864e5, c = {};
  for (const w of S.workouts) if (w.start >= from) for (const it of w.items) { const k = ex(it.exId).cat; if (MUSCLES.includes(k)) c[k] = (c[k] || 0) + work(it.sets).length; }
  return c;
}
function muscleMap(cnt) {
  const N = 'var(--card2)', c = k => { const n = cnt[k] || 0; return n ? `rgba(79,140,255,${(0.3 + 0.7 * Math.min(1, n / 12)).toFixed(2)})` : N; };
  const r = (x, y, w, h, f, rx = 7) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`;
  const lbl = (o, front) => `<text x="${75 + o}" y="262" text-anchor="middle" class="tx">${front ? T('Face', 'Front') : T('Dos', 'Back')}</text>`;
  if (isF()) { // silhouette féminine : épaules plus étroites, taille marquée, hanches plus larges, cheveux
    const H = '#3a4152', L = 'legs';
    const fbody = (o, front) => `${front ? `<ellipse cx="${75 + o}" cy="19" rx="15" ry="15" fill="${H}"/>${r(59 + o, 18, 7, 26, H, 3)}${r(84 + o, 18, 7, 26, H, 3)}<circle cx="${75 + o}" cy="21" r="11.5" fill="${N}"/>`
      : `<ellipse cx="${75 + o}" cy="19" rx="14" ry="14" fill="${H}"/>${r(70 + o, 26, 10, 22, H, 5)}`}${r(70 + o, 34, 10, 9, N, 3)}
    <circle cx="${50 + o}" cy="57" r="11" fill="${c('shoulders')}"/><circle cx="${100 + o}" cy="57" r="11" fill="${c('shoulders')}"/>
    ${front ? r(56 + o, 47, 18, 28, c('chest'), 9) + r(76 + o, 47, 18, 28, c('chest'), 9) + r(61 + o, 79, 28, 46, c('abs'), 8) : r(57 + o, 47, 36, 78, c('back'), 10)}
    ${r(38 + o, 70, 12, 34, c(front ? 'biceps' : 'triceps'), 6)}${r(100 + o, 70, 12, 34, c(front ? 'biceps' : 'triceps'), 6)}
    ${r(36 + o, 107, 11, 32, N, 6)}${r(103 + o, 107, 11, 32, N, 6)}
    ${r(51 + o, 128, 48, 22, front ? N : c('glutes'), 11)}
    ${r(52 + o, 152, 22, 54, c(L), 10)}${r(76 + o, 152, 22, 54, c(L), 10)}
    ${r(56 + o, 210, 15, 38, front ? N : c(L))}${r(79 + o, 210, 15, 38, front ? N : c(L))}${lbl(o, front)}`;
    return `<svg viewBox="0 0 300 268" class="mmap">${fbody(0, true)}${fbody(150, false)}</svg>`;
  }
  const body = (o, front) => `<circle cx="${75 + o}" cy="20" r="13" fill="${N}"/>${r(68 + o, 33, 14, 10, N, 3)}
    <circle cx="${47 + o}" cy="56" r="12" fill="${c('shoulders')}"/><circle cx="${103 + o}" cy="56" r="12" fill="${c('shoulders')}"/>
    ${front ? r(53 + o, 46, 21, 30, c('chest')) + r(76 + o, 46, 21, 30, c('chest')) + r(58 + o, 80, 34, 50, c('abs'), 8) : r(53 + o, 46, 44, 84, c('back'), 10)}
    ${r(35 + o, 70, 13, 36, c(front ? 'biceps' : 'triceps'), 6)}${r(102 + o, 70, 13, 36, c(front ? 'biceps' : 'triceps'), 6)}
    ${r(33 + o, 109, 12, 34, N, 6)}${r(105 + o, 109, 12, 34, N, 6)}
    ${r(55 + o, 133, 40, 14, front ? N : c('glutes'), 6)}
    ${r(54 + o, 150, 19, 56, c('legs'), 8)}${r(77 + o, 150, 19, 56, c('legs'), 8)}
    ${r(56 + o, 210, 15, 38, front ? N : c('legs'))}${r(79 + o, 210, 15, 38, front ? N : c('legs'))}
    <text x="${75 + o}" y="262" text-anchor="middle" class="tx">${front ? T('Face', 'Front') : T('Dos', 'Back')}</text>`;
  return `<svg viewBox="0 0 300 268" class="mmap">${body(0, true)}${body(150, false)}</svg>`;
}
function calendar() {
  const d0 = calM || (calM = new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const y = d0.getFullYear(), m = d0.getMonth(), days = new Date(y, m + 1, 0).getDate(), off = (new Date(y, m, 1).getDay() + 6) % 7, today = new Date();
  const byDay = {}; for (const w of S.workouts) { const d = new Date(w.start); if (d.getFullYear() === y && d.getMonth() === m) (byDay[d.getDate()] = byDay[d.getDate()] || []).push(w); }
  const wd = lang === 'fr' ? ['L', 'M', 'M', 'J', 'V', 'S', 'D'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return `<div class="card"><div class="row"><button class="icon" data-act="calNav" data-d="-1" aria-label="${T('Mois précédent', 'Previous month')}">‹</button><b>${d0.toLocaleDateString(loc(), { month: 'long', year: 'numeric' })}</b><button class="icon" data-act="calNav" data-d="1" aria-label="${T('Mois suivant', 'Next month')}">›</button></div>
  <div class="cal">${wd.map(x => `<span class="wd">${x}</span>`).join('')}${'<span></span>'.repeat(off)}${Array.from({ length: days }, (_, i) => {
    const n = i + 1, ws = byDay[n], isT = today.getFullYear() === y && today.getMonth() === m && today.getDate() === n;
    return ws ? `<button class="day on ${isT ? 'today' : ''}" data-act="wOpen" data-id="${ws[0].id}">${n}</button>` : `<span class="day ${isT ? 'today' : ''}">${n}</span>`; }).join('')}</div></div>`;
}
function streak() { const W = 7 * 864e5, now = weekStart(Date.now()), wk = new Set(S.workouts.map(w => Math.round((now - weekStart(w.start)) / W))); let k = wk.has(0) ? 0 : 1, n = 0; while (wk.has(k)) { n++; k++; } return n; }

/* ---------- Vues ---------- */
function render() {
  document.documentElement.lang = lang;
  [['home', T('Entraîner', 'Workout')], ['history', T('Historique', 'History')], ['stats', T('Progrès', 'Progress')], ['exercises', T('Exercices', 'Exercises')], ['settings', T('Réglages', 'Settings')]].forEach(([k, v]) => $('#tab-' + k).textContent = v);
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const v = { home: vHome, history: vHistory, stats: vStats, exercises: vExercises, settings: vSettings }[tab]();
  const banner = S.active && tab !== 'home' ? `<button class="banner" data-tab="home"><span>▶ ${T('Entraînement en cours', 'Workout in progress')}</span><span id="elapsed2"></span></button>` : '';
  $('#main').innerHTML = v.replace('<!--banner-->', banner);
  if (tab === 'stats') loadPhotos();
  tick(); updateWake();
}

function progCard() {
  const p = S.program;
  if (!p || !p.days.length) return `<button class="btn ghost block" data-act="progOpen">📅 ${T('Suivre un programme (PPL, Haut/Bas…)', 'Follow a program (PPL, Upper/Lower…)')}</button>`;
  const d = p.days[p.idx % p.days.length], t = d && S.templates.find(x => x.id === d);
  return `<div class="card prog"><div class="row"><span class="muted small" style="margin:0">📅 ${esc(p.name)} · ${T('Jour', 'Day')} ${p.idx + 1}/${p.days.length}</span><button class="link" data-act="progOpen">${T('Modifier', 'Edit')}</button></div>
  <h2 style="margin:6px 0 2px">${t ? esc(t.name) : d ? esc(tplName(d)) : '😴 ' + T('Jour de repos', 'Rest day')}</h2>${t ? `<div class="dur">${tplDurLabel(t)}</div>` : ''}
  <div class="row" style="margin-top:12px">${t ? `<button class="btn primary" style="flex:1" data-act="progStart">${T('Démarrer', 'Start')}</button>` : ''}<button class="btn ghost" style="flex:${t ? 0 : 1}" data-act="progSkip">${t ? T('Passer', 'Skip') : T('Repos fait ✓', 'Rest done ✓')}</button></div></div>`;
}

function vHome() {
  if (S.active) return vActive();
  const days = S.lastExport ? Math.floor((Date.now() - S.lastExport) / 864e5) : null;
  const backup = S.workouts.length && (days === null || days >= 7)
    ? `<button class="card warn" data-act="export">💾 ${days === null ? T('Aucune sauvegarde pour l’instant.', 'No backup yet.') : T(`Dernière sauvegarde il y a ${days} jours.`, `Last backup ${days} days ago.`)} <b>${T('Exporter maintenant', 'Export now')}</b></button>` : '';
  const builtin = new Set(Object.values(S.defTpl)), mine = S.templates.filter(t => !builtin.has(t.id));
  const names = [T('Classiques — PPL, Haut/Bas, Corps complet', 'Classics — PPL, Upper/Lower, Full Body'), 'PHUL', 'Power Muscle Burn', T('Femme — fessiers & silhouette', 'Women — glutes & toning')];
  let packs = [...TPL_PACKS, FEM_PACK].map(([flag, list], n) => ({ k: flag, name: names[n],
    tpls: list.map(([k]) => S.templates.find(t => t.id === S.defTpl[k])).filter(Boolean) })).filter(p => p.tpls.length);
  if (isF()) packs = [...packs.filter(p => p.k === 'seedFem'), ...packs.filter(p => p.k !== 'seedFem')]; // profil femme : son pack en premier
  return `<header class="top"><h1>${T('Entraîner', 'Workout')}</h1></header>${backup}
  ${progCard()}
  <button class="btn primary block" data-act="startEmpty">${T('Commencer un entraînement vide', 'Start an empty workout')}</button>
  <div class="sec"><h2>${T('Mes modèles', 'My templates')}</h2><button class="link" data-act="newTpl">+ ${T('Modèle', 'Template')}</button></div>
  ${mine.length ? mine.map(tplCard).join('') : `<p class="muted small">${T('Crée ton propre modèle avec « + Modèle », ou enregistre une séance terminée comme modèle depuis l’historique.', 'Create your own with “+ Template”, or save a finished workout as a template from History.')}</p>`}
  <div class="sec"><h2>${T('Modèles fournis', 'Built-in templates')}</h2></div>
  ${packs.map(p => `<button class="pack" data-act="packToggle" data-k="${p.k}" aria-expanded="${!!openPacks[p.k]}"><span>${esc(p.name)}</span><span class="muted small">${p.tpls.length} <span class="chev ${openPacks[p.k] ? 'open' : ''}">›</span></span></button>
    ${openPacks[p.k] ? p.tpls.map(tplCard).join('') : ''}`).join('')}`;
}
let openPacks = {};
function tplCard(t) {
  return `<div class="card" data-act="tplOpen" data-id="${t.id}">
    <div class="row"><b class="tname">${esc(t.name)}</b><button class="icon" data-act="tplEdit" data-id="${t.id}" aria-label="${T('Modifier le modèle', 'Edit template')}">✎</button></div>
    ${t.items.length ? `<div class="dur">${tplDurLabel(t)}</div>` : ''}
    <div class="muted small">${t.items.map(i => `${i.sets} × ${i.reps || ''} ${esc(exName(ex(i.exId)))}`).join('<br>') || T('Vide', 'Empty')}</div></div>`;
}

function vActive() {
  const w = S.active;
  return `<header class="top"><button class="btn ghost small" data-act="cancelW">${T('Annuler', 'Cancel')}</button><span class="timer" id="elapsed"></span><button class="btn ok small" data-act="finishW">${T('Terminer', 'Finish')}</button></header>
  <input class="wname" data-f="wname" value="${esc(w.name)}" autocomplete="off">
  <div class="muted small">${fmtDate(w.start)}${S.settings.wake && 'wakeLock' in navigator ? ' · ☀️ ' + T('écran maintenu allumé', 'screen kept on') : ''}</div>
  ${w.items.map((it, i) => exCard(it, i, ssLinked(w.items, i - 1), ssLinked(w.items, i))).join('')}
  <button class="btn soft block" data-act="addEx">+ ${T('Ajouter un exercice', 'Add exercise')}</button>
  <textarea class="wnote" data-f="wnote" rows="2" placeholder="📝 ${T('Note de séance (forme, sommeil, douleurs…)', 'Workout note (energy, sleep, pain…)')}">${esc(w.note || '')}</textarea>`;
}

function exCard(it, i, linkedAbove, linkedBelow) {
  const e = ex(it.exId), [la, lb] = labels(e), pw = prevWork(it.exId), o = exOpt(it.exId), sug = suggestion(it);
  const info = [e.type === 'wr' && it.target ? `🎯 ${it.target} reps` : '', sug ? `<button class="up" data-act="applySug" data-i="${i}">↑ ${T('Progression', 'Progress')} : ${fmtN(num(sug.a))} ${S.settings.unit} · ${T('appliquer', 'apply')}</button>` : '', o.rest ? `⏱ ${fmtClock(o.rest)}` : ''].filter(Boolean).join(' · ');
  return `<div class="card ${linkedBelow ? 'ss-top' : ''} ${linkedAbove ? 'ss-bot' : ''}">${linkedBelow || linkedAbove ? `<div class="ss-tag">Superset</div>` : ''}
  <div class="row"><button class="exh" data-act="exInfo" data-id="${e.id}">${thumb(e)}<b class="accent">${esc(exName(e))}</b></button><button class="icon" data-act="exMenu" data-i="${i}" aria-label="${T('Options de l’exercice', 'Exercise options')}">⋯</button></div>
  ${info ? `<div class="small muted exinfo">${info}</div>` : ''}${o.note ? `<div class="note">📝 ${esc(o.note)}</div>` : ''}
  <div class="sets"><div class="sh"><span>${T('Série', 'Set')}</span><span><span class="lg">${T('Précédent', 'Previous')}</span><span class="sm">${T('Préc.', 'Prev.')}</span></span><span>${la}</span><span>${lb}</span><span>✓</span></div>
  ${it.sets.map((s, j) => {
    const wi = workIdx(it, j), p = s.kind !== 'w' && pw && pw[wi], h = ph(it, j);
    const lab = s.kind && s.kind !== 'n' ? `<span class="k-${s.kind}">${kindLetter(s.kind)}</span>` : `<span>${wi + 1}</span>`;
    return `<div class="swipe" data-i="${i}" data-j="${j}"><button class="swipe-del" data-act="swipeDel" tabindex="-1" aria-label="${T('Supprimer la série', 'Delete set')}">🗑 ${T('Supprimer', 'Delete')}</button><div class="set ${s.done ? 'done' : ''} ${s.kind === 'w' ? 'warm' : ''}">
      <button class="sn" data-act="setMenu" data-i="${i}" data-j="${j}" aria-label="${T('Options de la série', 'Set options')}">${lab}${s.rpe ? `<small>@${s.rpe}</small>` : ''}</button>
      <span class="prev">${p ? `${fmtN(num(p.a))} × ${fmtN(num(p.b))}` : '—'}</span>
      <input inputmode="decimal" data-f="a" data-i="${i}" data-j="${j}" value="${esc(s.a)}" placeholder="${h ? esc(h.a) : ''}" aria-label="${la}">
      <input inputmode="${e.type === 'dt' ? 'decimal' : 'numeric'}" data-f="b" data-i="${i}" data-j="${j}" value="${esc(s.b)}" placeholder="${h ? esc(h.b) : ''}" aria-label="${lb}">
      <button class="chk" data-act="toggleSet" data-i="${i}" data-j="${j}" aria-label="${T('Valider la série', 'Complete set')}">✓</button></div></div>`;
  }).join('')}</div>
  <button class="btn soft small block" data-act="addSet" data-i="${i}">+ ${T('Ajouter une série', 'Add set')}</button></div>`;
}

function vHistory() {
  const ws = [...S.workouts].reverse();
  let month = '', out = '';
  for (const w of ws) {
    const m = new Date(w.start).toLocaleDateString(loc(), { month: 'long', year: 'numeric' });
    if (m !== month) { month = m; out += `<div class="month">${m}</div>`; }
    const v = volume(w);
    out += `<div class="card" data-act="wOpen" data-id="${w.id}"><b>${esc(w.name)}</b>
      <div class="muted small">${fmtDate(w.start)} · ⏱ ${fmtDur(w.end - w.start)}${v ? ` · ${fmtN(v)} ${S.settings.unit}` : ''}</div>
      <div class="small" style="margin-top:8px">${w.items.map(it => `<div class="row"><span>${work(it.sets).length} × ${esc(exName(ex(it.exId)))}</span><span class="muted">${bestSetLabel(ex(it.exId), it.sets)}</span></div>`).join('')}</div>
      ${w.note ? `<div class="note">📝 ${esc(w.note)}</div>` : ''}</div>`;
  }
  return `<header class="top"><h1>${T('Historique', 'History')}</h1><span class="muted small">${S.workouts.length} ${T('séance(s)', 'workout(s)')}</span></header><!--banner-->
  ${S.workouts.length ? barsCard(T('Séances par semaine (8 dernières)', 'Workouts per week (last 8)'), weekly(() => 1)) + out : `<p class="empty">${T('Aucun entraînement terminé pour l’instant.', 'No finished workouts yet.')}</p>`}`;
}

function vStats() {
  const cnt = muscleCounts(7), st = streak(), thisWeek = weekly(() => 1)[7];
  const top = allEx().filter(e => e.type === 'wr').map(e => ({ e, n: countEx(e.id) })).filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 8);
  const recs = top.map(({ e }) => { const sets = S.workouts.flatMap(w => w.items.filter(it => it.exId === e.id).flatMap(it => it.sets)); return { e, r1: Math.max(0, ...work(sets).map(s => metric(e, s))), r5: repMax(sets, 5) }; });
  const mxM = Math.max(1, ...MUSCLES.map(k => cnt[k] || 0));
  return `<header class="top"><h1>${T('Progrès', 'Progress')}</h1></header><!--banner-->
  <div class="stats"><div class="stat"><b>🔥 ${st}</b><span>${T('semaine(s) d’affilée', 'week streak')}</span></div><div class="stat"><b>${thisWeek}</b><span>${T('cette semaine', 'this week')}</span></div><div class="stat"><b>${S.workouts.length}</b><span>${T('séances au total', 'total workouts')}</span></div></div>
  ${calendar()}
  <div class="sec"><h2>${T('Muscles travaillés (7 jours)', 'Muscles worked (7 days)')}</h2></div>
  <div class="card">${muscleMap(cnt)}
    ${MUSCLES.map(k => `<div class="mrow"><span>${catName(k)}</span><div class="mbar"><i style="width:${(cnt[k] || 0) / mxM * 100}%"></i></div><b>${cnt[k] || 0}</b></div>`).join('')}
    <div class="muted small">${T('Nombre de séries de travail par groupe musculaire. Repère les muscles négligés.', 'Working sets per muscle group. Spot the muscles you neglect.')}</div></div>
  ${barsCard(T(`Volume par semaine (${S.settings.unit})`, `Volume per week (${S.settings.unit})`), weekly(volume), fmtK)}
  <div class="sec"><h2>🏆 ${T('Records', 'Records')}</h2></div>
  ${recs.length ? `<div class="card" style="padding:4px 14px">${recs.map(({ e, r1, r5 }) => `<button class="li" data-act="exInfo" data-id="${e.id}">${thumb(e)}<span class="nm">${esc(exName(e))}</span><span class="small muted" style="text-align:right">1RM ≈ ${fmtN(r1)}${r5 ? `<br>5RM ${fmtN(r5)}` : ''}</span></button>`).join('')}</div>`
    : `<p class="muted small">${T('Tes records apparaîtront après tes premières séances.', 'Your records appear after your first workouts.')}</p>`}
  ${progList()}
  <div class="sec"><h2>📏 ${T('Mensurations', 'Measurements')}</h2></div>
  <div class="card" style="padding:4px 14px">${metricList().map(([k]) => { const m = metricInfo(k), arr = S.body[k] || [], last = arr[arr.length - 1], prev = arr[arr.length - 2], dlt = last && prev ? last.v - prev.v : 0;
    return `<button class="li" data-act="bodyOpen" data-k="${k}"><span class="nm" style="margin-left:0">${m.name}</span><span class="small">${last ? `<b>${fmtN(last.v)} ${m.unit}</b>${dlt ? ` <span class="${dlt > 0 ? 'pos' : 'neg'}">${dlt > 0 ? '+' : ''}${fmtN(dlt)}</span>` : ''}` : '<span class="muted">—</span>'}</span></button>`; }).join('')}</div>
  <div class="sec"><h2>📸 ${T('Photos de progression', 'Progress photos')}</h2><span><button class="link" data-act="photoCmp">${T('Comparer', 'Compare')}</button> <button class="link" data-act="photoAdd">+ ${T('Photo', 'Photo')}</button></span></div>
  <div id="photos"></div>`;
}

function exListHtml(q, act) {
  q = norm(q);
  const list = allEx().filter(e => !q || norm(exName(e)).includes(q) || norm(e.fr).includes(q) || norm(e.en).includes(q)).sort((a, b) => exName(a).localeCompare(exName(b), loc()));
  if (!list.length) return `<p class="empty">${T('Aucun exercice trouvé.', 'No exercise found.')}</p>`;
  const by = {}; list.forEach(e => (by[CATN[e.cat] ? e.cat : 'other'] = by[CATN[e.cat] ? e.cat : 'other'] || []).push(e));
  return CATS.filter(c => by[c]).map(c => `<div class="cat">${catName(c)}</div>` + by[c].map(e => { const n = countEx(e.id);
    return `<button class="li" data-act="${act}" data-id="${e.id}">${thumb(e)}<span class="nm">${esc(exName(e))}</span><span class="muted small">${n ? n + '×' : ''}</span></button>`; }).join('')).join('');
}

function vExercises() {
  return `<header class="top"><h1>${T('Exercices', 'Exercises')}</h1><button class="link" data-act="newEx">+ ${T('Nouveau', 'New')}</button></header><!--banner-->
  <input class="search" data-f="exq" placeholder="${T('Rechercher un exercice…', 'Search exercises…')}" value="${esc(exQuery)}" autocomplete="off">
  <div id="exList">${exListHtml(exQuery, 'exInfo')}</div>`;
}

function vSettings() {
  const st = S.settings, yes = T('Oui', 'Yes'), no = T('Non', 'No');
  return `<header class="top"><h1>${T('Réglages', 'Settings')}</h1></header><!--banner-->
  <div class="card">
    <label class="fl">${T('Langue', 'Language')}<select data-f="lang"><option value="fr" ${lang === 'fr' ? 'selected' : ''}>Français</option><option value="en" ${lang === 'en' ? 'selected' : ''}>English</option></select></label>
    <label class="fl">${T('Profil', 'Profile')}<select data-f="sex"><option value="m" ${!isF() ? 'selected' : ''}>${T('Homme', 'Man')}</option><option value="f" ${isF() ? 'selected' : ''}>${T('Femme', 'Woman')}</option></select></label>
    <div class="muted small" style="margin-top:-4px">${isF()
      ? T('Profil femme : silhouette féminine et fessiers dans « Muscles travaillés », barre de 15 kg, petits incréments (1,25 kg) pour le haut du corps, mensurations taille/hanches/cuisse en premier, et programme « Femme – fessiers & silhouette ».', 'Woman profile: female body map with glutes, 15 kg bar, small increments (1.25 kg) for upper body, waist/hips/thigh measurements first, and the “Women – glutes & toning” program.')
      : T('Choisis « Femme » pour adapter l’app : silhouette, barre de 15 kg, incréments, mensurations et programme dédié.', 'Choose “Woman” to adapt the app: body map, 15 kg bar, increments, measurements and a dedicated program.')}</div>
    <label class="fl">${T('Unité de poids', 'Weight unit')}<select data-f="unit"><option value="kg" ${st.unit === 'kg' ? 'selected' : ''}>kg</option><option value="lb" ${st.unit === 'lb' ? 'selected' : ''}>lb</option></select></label>
    <label class="fl">${T('Minuteur de repos par défaut', 'Default rest timer')}<select data-f="rest">${RESTS.map(r => `<option value="${r}" ${st.rest === r ? 'selected' : ''}>${r ? fmtClock(r) : T('Désactivé', 'Off')}</option>`).join('')}</select></label>
    <label class="fl">${T('Garder l’écran allumé pendant la séance', 'Keep screen on during workouts')}<select data-f="wake"><option value="1" ${st.wake ? 'selected' : ''}>${yes}</option><option value="0" ${!st.wake ? 'selected' : ''}>${no}</option></select></label>
    <button class="btn ghost block" data-act="plateOpen">🧮 ${T('Calculateur de disques', 'Plate calculator')}</button>
    <div class="muted small">${T('Le repos et l’incrément de progression peuvent aussi être réglés par exercice (menu ⋯ pendant la séance).', 'Rest and progression increment can also be set per exercise (⋯ menu during a workout).')}</div>
  </div>
  <div class="sec"><h2>🔒 ${T('Sécurité', 'Security')}</h2></div>
  <div class="card"><div class="muted small" style="margin:0 0 8px">${st.pin
    ? T('Code PIN activé : demandé à l’ouverture, après 1 min en arrière-plan, et avant d’importer, de supprimer une séance ou de tout effacer.', 'Passcode on: asked at launch, after 1 min in the background, and before importing, deleting a workout or erasing everything.')
    : T('Protège l’app avec un code à 4 chiffres pour que personne ne puisse voir ou effacer tes entraînements depuis ton téléphone.', 'Protect the app with a 4-digit passcode so nobody can view or erase your workouts from your phone.')}</div>
    ${st.pin ? `<button class="btn soft block" data-act="pinChange">${T('Changer le code', 'Change passcode')}</button><button class="btn ghost block" data-act="pinOff">${T('Désactiver le code', 'Turn off passcode')}</button>`
      : `<button class="btn soft block" data-act="pinOn">${T('Activer le code PIN', 'Turn on passcode')}</button>`}
    <div class="muted small">${T('⚠️ Code oublié = aucune récupération possible. Garde un export à jour.', '⚠️ Forgotten passcode = no recovery. Keep a recent export.')}</div>
  </div>
  <div class="sec"><h2>💾 ${T('Sauvegarde', 'Backup')}</h2></div>
  <div class="card"><div class="muted small" style="margin:0 0 8px">${T('Tes données sont stockées uniquement sur cet appareil. Exporte régulièrement une sauvegarde (iCloud Drive / Fichiers) — un rappel s’affiche après 7 jours. Les photos ne sont pas incluses dans l’export.', 'Your data is stored only on this device. Export a backup regularly (iCloud Drive / Files) — a reminder shows after 7 days. Photos are not included in the export.')}</div>
    ${S.lastExport ? `<div class="muted small">${T('Dernier export', 'Last export')} : ${fmtDate(S.lastExport)}</div>` : ''}
    <button class="btn soft block" data-act="export">⬇︎ ${T('Exporter mes données (JSON)', 'Export my data (JSON)')}</button>
    <button class="btn ghost block" data-act="import">⬆︎ ${T('Importer une sauvegarde', 'Import a backup')}</button>
  </div>
  <div class="card small muted">${S.workouts.length} ${T('séance(s)', 'workout(s)')} · ${allEx().length} ${T('exercices', 'exercises')} · ${S.templates.length} ${T('modèle(s)', 'template(s)')}</div>
  <button class="btn danger block" data-act="reset">${T('Tout effacer', 'Erase everything')}</button>
  <p class="muted small" style="text-align:center">MyTrainingTracking · ${VERSION}<br>${T('Images d’exercices', 'Exercise images')} : free-exercise-db (${T('domaine public', 'public domain')})</p>`;
}

/* ---------- Feuilles spécifiques ---------- */
function pickEx(cb) {
  pickCb = cb;
  openSheet(sheetHead(T('Choisir un exercice', 'Choose an exercise')) + `<input class="search" data-f="pickq" placeholder="${T('Rechercher…', 'Search…')}" autocomplete="off">
  <button class="link" data-act="newEx" data-pick="1">+ ${T('Créer un exercice', 'Create exercise')}</button><div id="pickList">${exListHtml('', 'pick')}</div>`);
}

function exForm(id, cb) {
  exFormCb = cb;
  const e = id ? ex(id) : { name: '', cat: 'other', type: 'wr' };
  openSheet(sheetHead(id ? T('Modifier l’exercice', 'Edit exercise') : T('Nouvel exercice', 'New exercise'), cancelBtn(), `<button class="link b" data-act="exSave" data-id="${id || ''}">OK</button>`) + `
  <label class="fl">${T('Nom', 'Name')}<input id="fName" value="${esc(e.name)}" autocomplete="off"></label>
  <label class="fl">${T('Catégorie', 'Category')}<select id="fCat">${CATS.map(c => `<option value="${c}" ${c === e.cat ? 'selected' : ''}>${catName(c)}</option>`).join('')}</select></label>
  <label class="fl">Type<select id="fType"><option value="wr" ${e.type === 'wr' ? 'selected' : ''}>${T('Poids × répétitions', 'Weight × reps')}</option><option value="dt" ${e.type === 'dt' ? 'selected' : ''}>${T('Distance (km) × durée (min)', 'Distance (km) × time (min)')}</option></select></label>`);
}

const INSTR = {};
async function loadInstr(img) {
  const file = lang === 'fr' ? 'instructions.fr.json' : 'instructions.json';
  try { INSTR[file] = INSTR[file] || await (await fetch(file)).json(); } catch (e) { return; }
  const steps = INSTR[file][img]; if (!steps || !$('#instr')) return;
  $('#instr').innerHTML = `<div class="sec" style="margin-top:14px"><h2>${T('Exécution', 'How to')}</h2></div><ol class="instr">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
}

function exInfo(id) {
  const e = ex(id), hist = [], o = exOpt(id);
  for (const w of S.workouts) { const it = w.items.find(x => x.exId === id); if (it) hist.push({ w, it }); }
  const series = exSeries(e, exHistory(id));
  const allSets = hist.flatMap(h => h.it.sets), ws = work(allSets), u = S.settings.unit;
  const stats = e.type === 'dt'
    ? [[T('Séances', 'Workouts'), hist.length], [T('Distance max', 'Max distance'), fmtN(Math.max(0, ...ws.map(s => num(s.a)))) + ' km'], ['Total km', fmtN(ws.reduce((a, s) => a + num(s.a), 0))]]
    : [[T('1RM estimé', 'Est. 1RM'), fmtN(Math.max(0, ...ws.map(s => metric(e, s)))) + ' ' + u], [T('Charge max', 'Max weight'), fmtN(Math.max(0, ...ws.map(s => num(s.a)))) + ' ' + u], [T('Séries', 'Sets'), ws.length]];
  const recs = e.type === 'wr' && ws.length ? `<div class="stats four">${[1, 3, 5, 10].map(n => { const v = repMax(allSets, n); return `<div class="stat"><b>${v ? fmtN(v) : '—'}</b><span>${n}RM</span></div>`; }).join('')}</div>` : '';
  openSheet(sheetHead(esc(exName(e))) + (e.img ? `<div class="anim"><img src="${IMG}${e.img}/0.jpg" alt=""><img class="f2" src="${IMG}${e.img}/1.jpg" alt=""></div>` : '') + `
  <div class="muted small">${catName(e.cat)}${e.type === 'dt' ? ' · ' + T('distance/durée', 'distance/time') : ''}</div>
  ${o.note ? `<div class="note">📝 ${esc(o.note)}</div>` : ''}
  <div class="stats">${stats.map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('')}</div>
  ${recs ? `<div class="muted small">${T('Records : charge max réussie pour au moins N répétitions', 'Records: heaviest weight lifted for at least N reps')}</div>${recs}` : ''}
  <div class="sec" style="margin-top:14px"><h2>📊 ${T('Progression', 'Progress')}</h2></div>
  <div class="chips seg">${series.map(([k, , lb], i) => `<button class="chip ${i ? '' : 'on'}" data-act="exChart" data-k="${k}">${lb}</button>`).join('')}</div>
  ${series.map(([k, title, , unit, pts], i) => `<div class="exch" data-k="${k}" ${i ? 'hidden' : ''}><div class="muted small">${title}</div>${barChart(pts, unit)}</div>`).join('')}
  <div id="instr"></div>
  <div class="sec" style="margin-top:14px"><h2>${T('Historique', 'History')}</h2></div>
  ${hist.length ? hist.slice(-15).reverse().map(h => `<div class="card" style="background:var(--card2)"><div class="muted small" style="margin:0 0 4px">${fmtDate(h.w.start)}</div>
    ${h.it.sets.map((s, j) => `<div class="hset"><span class="n">${s.kind && s.kind !== 'n' ? kindLetter(s.kind) : workIdx(h.it, j) + 1}</span><span>${setLabel(e, s)}</span></div>`).join('')}</div>`).join('')
    : `<p class="empty">${T('Jamais réalisé.', 'Never done.')}</p>`}
  ${e.custom ? `<button class="btn ghost block" data-act="exEdit" data-id="${id}">${T('Modifier', 'Edit')}</button>
  <button class="btn danger block" data-act="exDelete" data-id="${id}">${T('Supprimer l’exercice', 'Delete exercise')}</button>` : ''}`);
  if (e.img) loadInstr(e.img);
}

function workoutSheet(w, title = '', recapFirst = false) {
  const v = volume(w), sets = w.items.reduce((n, it) => n + work(it.sets).length, 0), recap = progRecap(w);
  return sheetHead(title || esc(w.name)) + `<div class="muted small">${fmtDate(w.start)}</div>
  <div class="stats"><div class="stat"><b>${fmtDur(w.end - w.start)}</b><span>${T('Durée', 'Duration')}</span></div><div class="stat"><b>${fmtK(v)}</b><span>Volume (${S.settings.unit})</span></div><div class="stat"><b>${sets}</b><span>${T('Séries', 'Sets')}</span></div></div>
  ${recapFirst ? recap : ''}
  ${w.note ? `<div class="note">📝 ${esc(w.note)}</div>` : ''}
  ${w.items.map(it => { const e = ex(it.exId); return `<div class="card" style="background:var(--card2)"><b>${esc(exName(e))}</b>
    ${it.sets.map((s, j) => `<div class="hset"><span class="n">${s.kind && s.kind !== 'n' ? kindLetter(s.kind) : workIdx(it, j) + 1}</span><span>${setLabel(e, s)}</span>${e.type === 'wr' && s.kind !== 'w' && metric(e, s) ? `<span class="muted">· 1RM ≈ ${fmtN(metric(e, s))}</span>` : ''}</div>`).join('')}</div>`; }).join('')}
  ${recapFirst ? '' : recap}`;
}

function tplEditor() {
  const t = tplDraft;
  openSheet(sheetHead(t.id ? T('Modifier le modèle', 'Edit template') : T('Nouveau modèle', 'New template'), cancelBtn(), `<button class="link b" data-act="tplSave">OK</button>`) + `
  <input class="wname" data-f="tplname" value="${esc(t.name)}" placeholder="${T('Nom du modèle', 'Template name')}" autocomplete="off">
  ${t.items.length ? `<div class="muted small">${T('Séries × répétitions visées', 'Sets × target reps')}</div>` : ''}
  ${t.items.map((it, i) => `<div class="tpl-ed"><div class="tpl-it">${thumb(ex(it.exId))}<span>${esc(exName(ex(it.exId)))}</span><button class="icon danger" data-act="tplDel" data-i="${i}" aria-label="${T('Retirer', 'Remove')}">✕</button></div>
    <div class="tpl-ctl"><span class="muted small">${T('Séries', 'Sets')}</span><div class="stepper"><button data-act="tplSets" data-i="${i}" data-d="-1" aria-label="−">−</button><b>${it.sets}</b><button data-act="tplSets" data-i="${i}" data-d="1" aria-label="+">+</button></div>
    <span class="muted small">${ex(it.exId).type === 'dt' ? 'min' : 'Reps'}</span><div class="stepper"><button data-act="tplReps" data-i="${i}" data-d="-1" aria-label="−">−</button><b>${it.reps}</b><button data-act="tplReps" data-i="${i}" data-d="1" aria-label="+">+</button></div></div></div>`).join('') || `<p class="empty">${T('Ajoute des exercices à ce modèle.', 'Add exercises to this template.')}</p>`}
  <button class="btn soft block" data-act="tplAddEx">+ ${T('Ajouter un exercice', 'Add exercise')}</button>
  ${t.id ? `<button class="btn danger block" data-act="tplRemove">${T('Supprimer le modèle', 'Delete template')}</button>` : ''}`);
}

function exOptsSheet(i) {
  const it = S.active.items[i], o = exOpt(it.exId);
  openSheet(sheetHead(esc(exName(ex(it.exId))), cancelBtn(), `<button class="link b" data-act="exOptsSave" data-i="${i}">OK</button>`) + `
  <label class="fl">📝 ${T('Note permanente (réglage machine, prise…)', 'Permanent note (machine setting, grip…)')}<input id="oNote" value="${esc(o.note || '')}" autocomplete="off"></label>
  <label class="fl">🎯 ${T('Objectif de répétitions (pour la surcharge progressive)', 'Target reps (for progressive overload)')}<input id="oReps" inputmode="numeric" value="${it.target || ''}" placeholder="—"></label>
  <label class="fl">⏱ ${T('Repos après chaque série', 'Rest after each set')}<select id="oRest"><option value="">${T('Par défaut', 'Default')} (${S.settings.rest ? fmtClock(S.settings.rest) : T('désactivé', 'off')})</option>${RESTS.filter(r => r).map(r => `<option value="${r}" ${o.rest === r ? 'selected' : ''}>${fmtClock(r)}</option>`).join('')}</select></label>
  <label class="fl">↑ ${T('Incrément de progression', 'Progression increment')} (${S.settings.unit})<input id="oInc" inputmode="decimal" value="${o.inc || ''}" placeholder="${fmtIn(defInc(it.exId))}"></label>
  <div class="muted small">${T('Quand toutes tes séries de travail atteignent l’objectif de répétitions, la séance suivante propose automatiquement la charge + l’incrément.', 'When all your working sets hit the target reps, the next workout automatically suggests weight + increment.')}</div>`);
}

function plateSheet(w) {
  openSheet(sheetHead(`🧮 ${T('Calculateur de disques', 'Plate calculator')}`) + `
  <div class="row" style="gap:10px"><label class="fl" style="flex:1">${T('Charge totale', 'Total weight')} (${S.settings.unit})<input data-f="pl" id="plW" inputmode="decimal" value="${w || ''}"></label>
  <label class="fl" style="flex:1">${T('Barre', 'Bar')} (${S.settings.unit})<input data-f="pl" id="plB" inputmode="decimal" value="${S.settings.bar}"></label></div>
  <div id="plOut"></div>`);
  drawPlates();
}
function drawPlates() {
  const out = $('#plOut'); if (!out) return;
  const w = num($('#plW').value), b = num($('#plB').value);
  if (!w) { out.innerHTML = `<p class="muted small">${T('Entre la charge totale voulue.', 'Enter the total weight.')}</p>`; return; }
  if (w < b) { out.innerHTML = `<p class="muted small">${T('La charge est inférieure au poids de la barre.', 'Weight is less than the bar.')}</p>`; return; }
  let side = (w - b) / 2; const ps = [];
  for (const p of PLATES[S.settings.unit]) while (side >= p - 1e-9) { ps.push(p); side = Math.round((side - p) * 1000) / 1000; }
  const viz = p => `<i style="background:${PCOL[p] || '#999'};height:${30 + p / PLATES[S.settings.unit][0] * 70}px"></i>`;
  out.innerHTML = `<div class="barviz"><span class="sleeve"></span>${[...ps].reverse().map(viz).join('')}<span class="bar"></span>${ps.map(viz).join('')}<span class="sleeve"></span></div>
  <div class="center"><b>${T('Par côté', 'Per side')} :</b> ${ps.length ? ps.map(p => p.toLocaleString(loc(), { maximumFractionDigits: 2 })).join(' + ') : T('rien (barre seule)', 'nothing (bar only)')}</div>
  ${side > 0 ? `<div class="center muted small">${T(`Impossible exactement : il manque ${fmtN(side * 2)} ${S.settings.unit} (total réalisable ${fmtN(w - side * 2)}).`, `Not exact: ${fmtN(side * 2)} ${S.settings.unit} short (achievable ${fmtN(w - side * 2)}).`)}</div>` : ''}`;
}

function progSheet() {
  const p = S.program;
  openSheet(sheetHead(`📅 ${T('Programme', 'Program')}`) + `
  <div class="cat">${T('Programmes prêts', 'Ready-made programs')}</div>
  ${PROGS.map((pr, i) => pr[3] && !S[pr[3]] ? '' : `<button class="li" data-act="progPreset" data-i="${i}"><span class="nm" style="margin-left:0">${T(pr[0], pr[1])}</span><span class="muted small">${T('cycle de', 'cycle of')} ${pr[2].length} ${T('jours', 'days')}</span></button>`).join('')}
  <div class="cat">${T('Mon cycle', 'My cycle')}${p ? ` — ${esc(p.name)}` : ''}</div>
  ${p && p.days.length ? p.days.map((d, i) => `<div class="tpl-it"><span class="muted" style="flex:none;width:20px">${i + 1}</span><span>${d ? esc(tplName(d)) : '😴 ' + T('Repos', 'Rest')}${p.idx === i ? ` <b class="accent">← ${T('prochain', 'next')}</b>` : ''}</span>
    <button class="icon" data-act="progSetNext" data-i="${i}" title="next">⤵</button><button class="icon danger" data-act="progDel" data-i="${i}">✕</button></div>`).join('')
    : `<p class="muted small">${T('Choisis un programme prêt, ou ajoute des jours un par un ci-dessous.', 'Pick a ready-made program, or add days one by one below.')}</p>`}
  <div class="muted small" style="margin-top:12px">${T('Ajouter un jour :', 'Add a day:')}</div>
  <div class="chips">${S.templates.map(t => `<button class="chip" data-act="progAdd" data-id="${t.id}">+ ${esc(t.name)}</button>`).join('')}<button class="chip" data-act="progAdd" data-id="">+ 😴 ${T('Repos', 'Rest')}</button></div>
  ${p ? `<button class="btn danger block" data-act="progStop">${T('Arrêter le programme', 'Stop program')}</button>` : ''}`);
}

function bodySheet(k) {
  const m = metricInfo(k), arr = S.body[k] || [];
  openSheet(sheetHead(m.name) + `
  <div class="row" style="gap:10px;align-items:flex-end"><label class="fl" style="flex:1">${T('Nouvelle valeur', 'New value')} (${m.unit})<input id="bodyIn" inputmode="decimal" autocomplete="off"></label>
  <button class="btn primary" style="margin:12px 0" data-act="bodyAdd" data-k="${k}">${T('Ajouter', 'Add')}</button></div>
  ${chart(arr.map(x => ({ t: x.t, v: x.v })), m.unit)}
  ${[...arr].reverse().map(x => `<div class="tpl-it"><span>${fmtDate(x.t)}</span><b>${fmtN(x.v)} ${m.unit}</b><button class="icon danger" data-act="bodyDel" data-k="${k}" data-t="${x.t}">✕</button></div>`).join('')}`);
}

function startWorkout(name, items, prog = null) {
  if (S.active) { toast(T('Un entraînement est déjà en cours', 'A workout is already in progress')); tab = 'home'; closeSheet(); render(); return; }
  S.active = { id: uid(), name, start: Date.now(), restEnd: 0, restTotal: 0, note: '', prog,
    items: items.map(it => ({ exId: it.exId, target: ex(it.exId).type === 'wr' ? it.reps || null : null, sets: Array.from({ length: Math.max(1, it.sets) }, () => blankSet()) })) };
  save(); closeSheet(); tab = 'home'; render(); scrollTo(0, 0);
}

/* ---------- Actions ---------- */
const A = {
  closeSheet: () => { if (cmpSel && $('#sheet .cmp')) cmpSel = null; closeSheet(); if (tab === 'stats') loadPhotos(); },
  pinKey: d => pinKey(d.k),
  lockCancel: () => { if (L && L.cancelable) hideLock(); },
  pinOn: () => showLock('set1', null, true),
  pinChange: () => requirePin(() => showLock('set1', null, true)),
  pinOff: () => requirePin(() => { S.settings.pin = null; save(); render(); toast(T('Code désactivé', 'Passcode turned off')); }),

  startEmpty: () => startWorkout(defaultName(), []),
  newTpl: () => { tplDraft = { id: null, name: '', items: [] }; tplEditor(); },
  tplEdit: d => { const t = S.templates.find(x => x.id === d.id); tplDraft = JSON.parse(JSON.stringify(t)); tplEditor(); },
  tplOpen: d => {
    const t = S.templates.find(x => x.id === d.id);
    openSheet(sheetHead(esc(t.name)) + `<div class="dur">${tplDurLabel(t)}</div><div class="muted small">${T(`Estimation avec ${fmtClock(S.settings.rest || 90)} de repos entre les séries.`, `Estimate with ${fmtClock(S.settings.rest || 90)} rest between sets.`)}</div>` +
      t.items.map(i => `<div class="li">${thumb(ex(i.exId))}<span class="nm">${esc(exName(ex(i.exId)))}</span><span class="muted">${i.sets} × ${i.reps}</span></div>`).join('') +
      `<button class="btn primary block" data-act="tplStart" data-id="${t.id}">${T('Démarrer l’entraînement', 'Start workout')}</button><button class="btn ghost block" data-act="tplEdit" data-id="${t.id}">${T('Modifier', 'Edit')}</button>`);
  },
  tplStart: d => { const t = S.templates.find(x => x.id === d.id); startWorkout(t.name, t.items); },
  tplSets: d => { const it = tplDraft.items[+d.i]; it.sets = Math.max(1, Math.min(20, it.sets + +d.d)); tplEditor(); },
  tplReps: d => { const it = tplDraft.items[+d.i]; it.reps = Math.max(1, Math.min(50, it.reps + +d.d)); tplEditor(); },
  tplDel: d => { tplDraft.items.splice(+d.i, 1); tplEditor(); },
  tplAddEx: () => pickEx(id => { tplDraft.items.push({ exId: id, sets: 3, reps: defaultReps(id) }); tplEditor(); }),
  tplSave: () => {
    const t = tplDraft; t.name = t.name.trim() || T('Mon modèle', 'My template');
    if (!t.items.length) return toast(T('Ajoute au moins un exercice', 'Add at least one exercise'));
    if (t.id) S.templates = S.templates.map(x => x.id === t.id ? t : x); else { t.id = uid(); S.templates.push(t); }
    tplDraft = null; save(); closeSheet(); render();
  },
  tplRemove: () => { if (!confirm(T('Supprimer ce modèle ?', 'Delete this template?'))) return; S.templates = S.templates.filter(x => x.id !== tplDraft.id); tplDraft = null; save(); closeSheet(); render(); },

  progOpen: () => progSheet(),
  progPreset: d => {
    const pr = PROGS[+d.i], miss = pr[2].filter(k => k && !S.templates.some(t => t.id === S.defTpl[k]));
    if (miss.length) return toast(T('Un modèle fourni a été supprimé : crée ton cycle à la main.', 'A built-in template was deleted: build your cycle manually.'));
    S.program = { name: T(pr[0], pr[1]), days: pr[2].map(k => k ? S.defTpl[k] : null), idx: 0 }; save(); render(); progSheet();
  },
  progAdd: d => { if (!S.program) S.program = { name: T('Mon programme', 'My program'), days: [], idx: 0 }; S.program.days.push(d.id || null); save(); render(); progSheet(); },
  packToggle: d => { openPacks[d.k] = !openPacks[d.k]; render(); },
  progDel: d => { const p = S.program, i = +d.i; p.days.splice(i, 1); if (i < p.idx) p.idx--; if (p.idx >= p.days.length) p.idx = 0; if (!p.days.length) S.program = null; save(); render(); progSheet(); },
  progSetNext: d => { S.program.idx = +d.i; save(); render(); progSheet(); },
  progStop: () => { if (!confirm(T('Arrêter le programme ?', 'Stop the program?'))) return; S.program = null; save(); closeSheet(); render(); },
  progSkip: () => { const p = S.program; p.idx = (p.idx + 1) % p.days.length; save(); render(); },
  progStart: () => { const p = S.program, t = S.templates.find(x => x.id === p.days[p.idx]); if (t) startWorkout(t.name, t.items, p.idx); },

  addEx: () => pickEx(id => { const pw = prevWork(id); S.active.items.push({ exId: id, target: ex(id).type === 'wr' ? defaultReps(id) : null, sets: Array.from({ length: pw && pw.length ? pw.length : 3 }, () => blankSet()) }); save(); render(); }),
  addSet: d => { S.active.items[+d.i].sets.push(blankSet()); save(); render(); },
  toggleSet: d => {
    unlockAudio();
    const i = +d.i, j = +d.j, it = S.active.items[i], s = it.sets[j], e = ex(it.exId);
    if (!s.done) {
      const h = ph(it, j);
      if (s.a === '' && h) s.a = fmtIn(h.a); if (s.b === '' && h) s.b = fmtIn(h.b);
      if (e.type === 'wr' ? s.b === '' : (s.a === '' && s.b === '')) { toast(T('Saisis les valeurs de la série', 'Enter the set values')); return; }
      s.done = true;
      const rest = s.kind === 'w' ? Math.min(60, exOpt(it.exId).rest || S.settings.rest || 60) : (exOpt(it.exId).rest || S.settings.rest);
      if (rest > 0 && e.type === 'wr' && !ssLinked(S.active.items, i)) { S.active.restEnd = Date.now() + rest * 1000; S.active.restTotal = rest; }
    } else s.done = false;
    save(); render();
  },
  setMenu: d => {
    const s = S.active.items[+d.i].sets[+d.j], at = `data-i="${d.i}" data-j="${d.j}"`;
    openSheet(sheetHead(`${T('Série', 'Set')} ${+d.j + 1}`) + `<div class="cat">Type</div>
    <div class="chips">${KINDS.map(([k, fr, en]) => `<button class="chip ${(s.kind || 'n') === k ? 'on' : ''}" data-act="setKind" ${at} data-k="${k}">${kindLetter(k) ? kindLetter(k) + ' · ' : ''}${T(fr, en)}</button>`).join('')}</div>
    <div class="cat">RPE</div>
    <div class="chips">${['', 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(r => `<button class="chip ${String(s.rpe || '') === String(r) ? 'on' : ''}" data-act="setRpe" ${at} data-r="${r}">${r || '—'}</button>`).join('')}</div>
    <div class="muted small">${T('RPE = difficulté ressentie. 10 = échec, 9 = il restait 1 rép, 8 = il en restait 2…', 'RPE = perceived effort. 10 = failure, 9 = 1 rep left, 8 = 2 reps left…')}</div>
    <button class="li danger" data-act="setDel" ${at}>${T('Supprimer la série', 'Delete set')}</button>`);
  },
  setKind: d => { S.active.items[+d.i].sets[+d.j].kind = d.k; save(); render(); A.setMenu(d); },
  setRpe: d => { S.active.items[+d.i].sets[+d.j].rpe = d.r; save(); render(); A.setMenu(d); },
  setDel: d => delSet(+d.i, +d.j),
  swipeDel: (d, el) => swDelete(el.closest('.swipe')),
  undoDel: () => {
    if (!undo || !S.active) return; const u = undo, items = S.active.items; undo = null;
    if (u.removedItem) { u.removedItem.sets = [u.set]; items.splice(u.i, 0, u.removedItem); if (u.ssFix && items[u.i - 1]) items[u.i - 1].ss = true; }
    else if (items[u.i]) items[u.i].sets.splice(u.j, 0, u.set);
    save(); render(); document.querySelectorAll('.toast').forEach(t => t.remove());
  },
  exMenu: d => {
    const i = +d.i, it = S.active.items[i], e = ex(it.exId), last = i === S.active.items.length - 1;
    openSheet(sheetHead(esc(exName(e))) + `
    <button class="li" data-act="exOpts" data-i="${i}">⚙️ ${T('Note, objectif, repos, incrément', 'Note, target, rest, increment')}</button>
    ${e.type === 'wr' ? `<button class="li" data-act="warmup" data-i="${i}">🔥 ${T('Ajouter les séries d’échauffement', 'Add warm-up sets')}</button>
    <button class="li" data-act="plateFromEx" data-i="${i}">🧮 ${T('Calculateur de disques', 'Plate calculator')}</button>` : ''}
    ${!last || it.ss ? `<button class="li" data-act="exSS" data-i="${i}">🔗 ${it.ss ? T('Retirer le superset', 'Remove superset') : T('Superset avec l’exercice suivant', 'Superset with next exercise')}</button>` : ''}
    <button class="li" data-act="exMove" data-i="${i}" data-d="-1">↑ ${T('Monter', 'Move up')}</button>
    <button class="li" data-act="exMove" data-i="${i}" data-d="1">↓ ${T('Descendre', 'Move down')}</button>
    <button class="li" data-act="exReplace" data-i="${i}">⇄ ${T('Remplacer l’exercice', 'Replace exercise')}</button>
    <button class="li danger" data-act="exRemove" data-i="${i}">${T('Retirer de la séance', 'Remove from workout')}</button>`);
  },
  exOpts: d => exOptsSheet(+d.i),
  exOptsSave: d => {
    const it = S.active.items[+d.i], o = S.exSet[it.exId] = S.exSet[it.exId] || {};
    o.note = $('#oNote').value.trim(); o.rest = +$('#oRest').value || 0; o.inc = num($('#oInc').value) || 0;
    it.target = parseInt($('#oReps').value, 10) || null;
    save(); closeSheet(); render();
  },
  applySug: d => {
    const it = S.active.items[+d.i], sug = suggestion(it); if (!sug) return;
    let n = 0; it.sets.forEach(s => { if (!s.done && s.kind !== 'w' && s.kind !== 'd') { s.a = sug.a; n++; } });
    if (!n) return toast(T('Aucune série à modifier', 'No set to update'));
    save(); render(); toast(`↑ ${fmtN(num(sug.a))} ${S.settings.unit} — ${n} ${T('série(s)', 'set(s)')}`);
  },
  warmup: d => {
    const it = S.active.items[+d.i], first = it.sets.findIndex(s => s.kind !== 'w');
    const base = first >= 0 ? num(it.sets[first].a) || num((ph(it, first) || {}).a) : 0;
    if (!base) { closeSheet(); return toast(T('Entre d’abord la charge de ta 1re série de travail', 'Enter your first working set weight first')); }
    const bar = S.settings.bar || 0;
    const ws = [[0.5, 8], [0.7, 5], [0.85, 3]].map(([p, r]) => ({ ...blankSet('w'), a: String(Math.max(bar, roundW(base * p))), b: String(r) }));
    it.sets = ws.concat(it.sets.filter(s => s.kind !== 'w'));
    save(); closeSheet(); render(); toast(T('3 séries d’échauffement ajoutées', '3 warm-up sets added'));
  },
  plateFromEx: d => { const it = S.active.items[+d.i]; const w = Math.max(0, ...it.sets.map((s, j) => num(s.a) || num((ph(it, j) || {}).a))); plateSheet(w || ''); },
  plateOpen: () => plateSheet(''),
  exSS: d => { const it = S.active.items[+d.i]; it.ss = !it.ss; save(); closeSheet(); render(); },
  exMove: d => { const a = S.active.items, i = +d.i, k = i + +d.d; if (k >= 0 && k < a.length) [a[i], a[k]] = [a[k], a[i]]; save(); closeSheet(); render(); },
  exReplace: d => pickEx(id => { const it = S.active.items[+d.i]; it.exId = id; it.target = ex(id).type === 'wr' ? (it.target || defaultReps(id)) : null; save(); render(); }),
  exRemove: d => { const a = S.active.items, i = +d.i; if (i > 0 && a[i - 1].ss && !a[i].ss) a[i - 1].ss = false; a.splice(i, 1); save(); closeSheet(); render(); },
  cancelW: () => { if (confirm(T('Annuler cet entraînement ? Les données de la séance seront perdues.', 'Cancel this workout? Its data will be lost.'))) { S.active = null; save(); render(); } },
  finishW: () => {
    const w = S.active;
    const items = w.items.map(it => ({ exId: it.exId, ...(it.ss ? { ss: true } : {}), sets: it.sets.filter(s => s.done).map(s => ({ a: s.a, b: s.b, kind: s.kind || 'n', rpe: s.rpe || '' })) })).filter(it => it.sets.length);
    if (!items.length) { if (confirm(T('Aucune série validée. Abandonner cet entraînement ?', 'No completed sets. Discard this workout?'))) { S.active = null; save(); render(); } return; }
    const undone = w.items.reduce((n, it) => n + it.sets.filter(s => !s.done).length, 0);
    if (!confirm(undone ? T(`Terminer ? ${undone} série(s) non validée(s) seront ignorées.`, `Finish? ${undone} unchecked set(s) will be discarded.`) : T('Terminer l’entraînement ?', 'Finish workout?'))) return;
    const prs = items.filter(it => { const e = ex(it.exId), before = bestOf(it.exId, S.workouts), ws = work(it.sets); return before > 0 && ws.length && Math.max(...ws.map(s => metric(e, s))) > before; });
    const done = { id: w.id, name: w.name.trim() || T('Entraînement', 'Workout'), start: w.start, end: Date.now(), items, note: (w.note || '').trim() };
    S.workouts.push(done); S.workouts.sort((a, b) => a.start - b.start);
    if (S.program && w.prog != null && w.prog === S.program.idx) S.program.idx = (S.program.idx + 1) % S.program.days.length;
    S.active = null; save();
    tab = 'history'; render(); scrollTo(0, 0);
    openSheet(workoutSheet(done, prs.length ? T(`Bravo ! 🏆 ${prs.length} record(s)`, `Well done! 🏆 ${prs.length} record(s)`) : T('Bravo ! 💪', 'Well done! 💪'), true));
  },
  restAdj: d => { if (!S.active) return; S.active.restEnd += +d.d * 1000; S.active.restTotal = Math.max(1, S.active.restTotal + +d.d); save(); tick(); },
  restSkip: () => { if (S.active) { S.active.restEnd = 0; save(); } tick(); },

  wOpen: d => { const w = S.workouts.find(x => x.id === d.id); if (!w) return; openSheet(workoutSheet(w) + `
    <button class="btn primary block" data-act="wRedo" data-id="${w.id}">${T('Refaire cette séance', 'Repeat this workout')}</button>
    <button class="btn soft block" data-act="wTpl" data-id="${w.id}">${T('Enregistrer comme modèle', 'Save as template')}</button>
    <button class="btn danger block" data-act="wDel" data-id="${w.id}">${T('Supprimer la séance', 'Delete workout')}</button>`); },
  wRedo: d => { const w = S.workouts.find(x => x.id === d.id); startWorkout(w.name, w.items.map(it => { const ws = work(it.sets); return { exId: it.exId, sets: ws.length || 1, reps: ws.length ? Math.max(...ws.map(s => num(s.b))) || null : null }; })); },
  wTpl: d => { const w = S.workouts.find(x => x.id === d.id); tplDraft = { id: null, name: w.name, items: w.items.map(it => { const ws = work(it.sets); return { exId: it.exId, sets: ws.length || 1, reps: (ws.length && Math.max(...ws.map(s => num(s.b)))) || defaultReps(it.exId) }; }) }; tplEditor(); },
  wDel: d => requirePin(() => { if (!confirm(T('Supprimer définitivement cette séance ?', 'Permanently delete this workout?'))) return; S.workouts = S.workouts.filter(x => x.id !== d.id); save(); closeSheet(); render(); }),
  calNav: d => { calM = new Date(calM.getFullYear(), calM.getMonth() + +d.d, 1); render(); },

  bodyOpen: d => bodySheet(d.k),
  bodyAdd: d => { const v = num($('#bodyIn').value); if (!v) return toast(T('Entre une valeur', 'Enter a value')); (S.body[d.k] = S.body[d.k] || []).push({ t: Date.now(), v }); save(); render(); bodySheet(d.k); },
  bodyDel: d => { if (!confirm(T('Supprimer cette mesure ?', 'Delete this entry?'))) return; S.body[d.k] = (S.body[d.k] || []).filter(x => x.t !== +d.t); save(); render(); bodySheet(d.k); },

  photoAdd: () => $('#photoFile').click(),
  photoCmp: () => { cmpSel = []; loadPhotos(); },
  photoCmpOff: () => { cmpSel = null; loadPhotos(); },
  photoOpen: d => {
    const p = PH[d.id]; if (!p) return;
    if (cmpSel) {
      cmpSel = cmpSel.includes(d.id) ? cmpSel.filter(x => x !== d.id) : cmpSel.concat(d.id);
      if (cmpSel.length === 2) { const [a, b] = cmpSel.map(id => PH[id]).sort((x, y) => x.t - y.t); openSheet(sheetHead(T('Comparaison', 'Comparison')) + `<div class="cmp"><figure><img src="${a.url}" alt=""><figcaption>${fmtDate(a.t)}</figcaption></figure><figure><img src="${b.url}" alt=""><figcaption>${fmtDate(b.t)}</figcaption></figure></div><div class="center muted small">${Math.round((b.t - a.t) / 864e5)} ${T('jours d’écart', 'days apart')}</div>`); }
      else loadPhotos();
      return;
    }
    openSheet(sheetHead(fmtDate(p.t)) + `<img class="big" src="${p.url}" alt=""><button class="btn danger block" data-act="photoDel" data-id="${p.id}">${T('Supprimer la photo', 'Delete photo')}</button>`);
  },
  photoDel: d => { if (!confirm(T('Supprimer cette photo ?', 'Delete this photo?'))) return; photoDel(d.id).then(() => { closeSheet(); loadPhotos(); }); },

  exInfo: d => exInfo(d.id),
  exChart: d => { document.querySelectorAll('#sheet .seg .chip').forEach(b => b.classList.toggle('on', b.dataset.k === d.k)); document.querySelectorAll('#sheet .exch').forEach(c => c.hidden = c.dataset.k !== d.k); },
  pick: d => { const cb = pickCb; pickCb = null; closeSheet(); if (cb) cb(d.id); },
  newEx: d => exForm(null, d.pick ? pickCb : null),
  exEdit: d => exForm(d.id, null),
  exSave: d => {
    const name = $('#fName').value.trim(); if (!name) return toast(T('Nom requis', 'Name required'));
    const data = { name, cat: $('#fCat').value, type: $('#fType').value };
    let id = d.id;
    if (id) Object.assign(S.custom.find(e => e.id === id), data); else { id = uid(); S.custom.push({ id, ...data, custom: true }); }
    save(); const cb = exFormCb; exFormCb = null; closeSheet();
    if (cb) cb(id); else render();
  },
  exDelete: d => {
    const n = countEx(d.id);
    if (n) return toast(T(`Utilisé dans ${n} séance(s) : impossible de supprimer`, `Used in ${n} workout(s): can’t delete`));
    if (!confirm(T('Supprimer cet exercice ?', 'Delete this exercise?'))) return;
    S.custom = S.custom.filter(e => e.id !== d.id);
    S.templates.forEach(t => t.items = t.items.filter(i => i.exId !== d.id));
    save(); closeSheet(); render();
  },

  export: () => {
    const name = `MyTrainingTracking-${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
    const file = new File([blob], name, { type: 'application/json' });
    const done = () => { S.lastExport = Date.now(); save(); render(); toast(T('Sauvegarde exportée ✓', 'Backup exported ✓')); };
    if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: name }).then(done).catch(() => {});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); done(); }
  },
  import: () => requirePin(() => $('#importFile').click()),
  reset: () => requirePin(() => {
    if (confirm(T('Effacer TOUTES les données (séances, mesures, photos) ?', 'Erase ALL data (workouts, measurements, photos)?')) && confirm(T('Vraiment ? Cette action est irréversible.', 'Really? This cannot be undone.'))) {
      localStorage.removeItem(KEY); photoClear().catch(() => {}); S = load(); save(); tab = 'home'; render(); toast(T('Données effacées', 'Data erased'));
    }
  })
};

/* ---------- Évènements ---------- */
/* ---------- Glisser vers la gauche pour supprimer une série ----------
   Court : révèle le bouton « Supprimer ». Long (> moitié de la ligne) : supprime directement. Vertical : défilement normal. */
let sw = null, swOpen = null, swEndedAt = 0, undo = null;
const SW_BTN = 104;
function swClose(except) {
  if (swOpen && swOpen !== except) { swOpen.querySelector('.set').style.transform = ''; swOpen.classList.remove('open', 'active', 'arm'); swOpen = null; }
}
document.addEventListener('pointerdown', e => {
  if (L) return;
  const wrap = e.target.closest('.swipe');
  if (!wrap) { if (swOpen) swClose(); return; }
  if (e.target.closest('.swipe-del')) return;
  swClose(wrap);
  sw = { wrap, row: wrap.querySelector('.set'), x0: e.clientX, y0: e.clientY, base: wrap.classList.contains('open') ? -SW_BTN : 0, x: 0, state: 'pending', id: e.pointerId };
});
document.addEventListener('pointermove', e => {
  if (!sw || e.pointerId !== sw.id) return;
  const dx = e.clientX - sw.x0, dy = e.clientY - sw.y0;
  if (sw.state === 'pending') {
    if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { sw = null; return; } // geste vertical : on laisse défiler
    if (Math.abs(dx) < 10) return;
    sw.state = 'drag'; sw.row.classList.add('dragging'); sw.wrap.classList.add('active');
    try { sw.wrap.setPointerCapture(e.pointerId); } catch (_) {}
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  sw.x = Math.min(0, sw.base + dx);
  sw.row.style.transform = `translateX(${sw.x}px)`;
  sw.wrap.classList.toggle('arm', sw.x < -sw.wrap.offsetWidth * 0.5);
});
function swEnd(e) {
  if (!sw || (e && e.pointerId !== sw.id)) return;
  const s = sw; sw = null; if (s.state !== 'drag') return;
  swEndedAt = Date.now(); s.row.classList.remove('dragging');
  if (s.x < -s.wrap.offsetWidth * 0.5) return swDelete(s.wrap);
  if (s.x < -SW_BTN / 2) { s.row.style.transform = `translateX(${-SW_BTN}px)`; s.wrap.classList.add('open'); s.wrap.classList.remove('arm'); swOpen = s.wrap; }
  else { s.row.style.transform = ''; s.wrap.classList.remove('open', 'active', 'arm'); }
}
document.addEventListener('pointerup', swEnd);
document.addEventListener('pointercancel', swEnd);
function swDelete(wrap) {
  if (!wrap || wrap.classList.contains('gone')) return;
  const i = +wrap.dataset.i, j = +wrap.dataset.j;
  wrap.classList.add('active', 'arm'); wrap.style.height = wrap.offsetHeight + 'px';
  wrap.querySelector('.set').style.transform = 'translateX(-100%)';
  requestAnimationFrame(() => { wrap.classList.add('gone'); wrap.style.height = '0px'; });
  setTimeout(() => { swOpen = null; delSet(i, j); }, 230);
}
function delSet(i, j) {
  const items = S.active && S.active.items, it = items && items[i]; if (!it || !it.sets[j]) return;
  const set = it.sets.splice(j, 1)[0]; let removedItem = null, ssFix = false;
  if (!it.sets.length) { removedItem = it; if (i > 0 && items[i - 1].ss && !it.ss) { items[i - 1].ss = false; ssFix = true; } items.splice(i, 1); }
  undo = { i, j, set, removedItem, ssFix };
  save(); closeSheet(); render();
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast undo';
  t.innerHTML = `<span>${T('Série supprimée', 'Set deleted')}</span><button data-act="undoDel">${T('Annuler', 'Undo')}</button>`;
  document.body.appendChild(t); setTimeout(() => { t.remove(); }, 4500);
}

document.addEventListener('click', e => {
  if (Date.now() - swEndedAt < 350 && e.target.closest('.swipe') && !e.target.closest('.swipe-del')) { e.preventDefault(); return; } // pas de clic parasite après un glissement
  const t = e.target.closest('[data-tab],[data-act]'); if (!t) return;
  if (L && !t.closest('#lock')) return; // verrouillé : rien d'autre ne répond
  if (t.dataset.tab) { tab = t.dataset.tab; cmpSel = null; closeSheet(); render(); scrollTo(0, 0); return; }
  const f = A[t.dataset.act]; if (f) f(t.dataset, t);
});
document.addEventListener('input', e => {
  const t = e.target, f = t.dataset.f; if (!f) return;
  if (f === 'a' || f === 'b') { const s = S.active.items[+t.dataset.i].sets[+t.dataset.j]; s[f] = t.value; save(); }
  else if (f === 'wname') { S.active.name = t.value; save(); }
  else if (f === 'wnote') { S.active.note = t.value; save(); }
  else if (f === 'exq') { exQuery = t.value; $('#exList').innerHTML = exListHtml(exQuery, 'exInfo'); }
  else if (f === 'pickq') $('#pickList').innerHTML = exListHtml(t.value, 'pick');
  else if (f === 'tplname') tplDraft.name = t.value;
  else if (f === 'pl') { if (t.id === 'plB' && num(t.value)) { S.settings.bar = num(t.value); save(); } drawPlates(); }
});
document.addEventListener('change', e => {
  const t = e.target, f = t.dataset.f;
  if (f === 'unit') { const s = S.settings; s.unit = t.value; const m = { 20: 45, 15: 35 }, r = { 45: 20, 35: 15 }; if (t.value === 'lb' && m[s.bar]) s.bar = m[s.bar]; if (t.value === 'kg' && r[s.bar]) s.bar = r[s.bar]; save(); }
  if (f === 'sex') {
    const st = S.settings, toF = t.value === 'f'; st.sex = toF ? 'f' : 'm';
    // barre standard : femme 15 kg / 35 lb, homme 20 kg / 45 lb (seulement si l'utilisateur ne l'a pas personnalisée)
    const std = { kg: [20, 15], lb: [45, 35] }[st.unit] || [20, 15];
    if (st.bar === std[toF ? 0 : 1]) st.bar = std[toF ? 1 : 0];
    if (toF && !S.seedFem) { seedTpls(S, FEM_TPL); S.seedFem = 1; openPacks.seedFem = 1; toast(T('Programme « Femme » ajouté dans Entraîner', '“Women” program added in Workout')); }
    save(); render();
  }
  if (f === 'rest') { S.settings.rest = +t.value; save(); }
  if (f === 'wake') { S.settings.wake = t.value === '1'; save(); updateWake(); }
  if (f === 'lang') { S.settings.lang = lang = t.value; save(); render(); }
  if (t.id === 'photoFile' && t.files[0]) {
    const file = t.files[0]; t.value = '';
    resizeImg(file).then(blob => photoPut({ id: uid(), t: Date.now(), blob })).then(() => { toast(T('Photo ajoutée 📸', 'Photo added 📸')); loadPhotos(); }).catch(() => toast(T('Impossible d’ajouter la photo', 'Could not add the photo')));
  }
  if (t.id === 'importFile' && t.files[0]) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!Array.isArray(d.workouts)) throw 0;
        if (!confirm(T(`Importer ${d.workouts.length} séance(s) ? Les données actuelles seront remplacées (les photos sont conservées).`, `Import ${d.workouts.length} workout(s)? Current data will be replaced (photos are kept).`))) return;
        const keepPin = S.settings.pin;
        localStorage.setItem(KEY, JSON.stringify(d)); S = load(); if (!S.settings.pin) S.settings.pin = keepPin; save(); render(); toast(T('Import réussi', 'Import complete'));
      } catch (err) { toast(T('Fichier invalide', 'Invalid file')); }
      t.value = '';
    };
    r.readAsText(t.files[0]);
  }
});
document.addEventListener('keydown', e => {
  if (L) { if (/^[0-9]$/.test(e.key)) pinKey(e.key); else if (e.key === 'Backspace') pinKey('del'); return; }
  if (e.key === 'Enter' && e.target.matches('.set input')) e.target.blur();
});

/* ---------- Minuteurs & verrouillage auto ---------- */
function tick() {
  if (S.active) { const c = fmtClock((Date.now() - S.active.start) / 1000); const a = $('#elapsed'), b = $('#elapsed2'); if (a) a.textContent = c; if (b) b.textContent = c; }
  const bar = $('#restBar'), left = S.active && S.active.restEnd ? (S.active.restEnd - Date.now()) / 1000 : 0;
  if (left > 0) {
    if (bar.hidden) { bar.hidden = false; bar.innerHTML = `<button data-act="restAdj" data-d="-15">−15</button><div class="rt"><div id="restFill"></div><span id="restTime"></span></div><button data-act="restAdj" data-d="15">+15</button><button data-act="restSkip">${T('Passer', 'Skip')}</button>`; }
    $('#restTime').textContent = fmtClock(left);
    $('#restFill').style.width = Math.min(100, left / S.active.restTotal * 100) + '%';
  } else if (!bar.hidden) {
    bar.hidden = true;
    if (S.active && S.active.restEnd) { S.active.restEnd = 0; save(); beep(); toast(T('Repos terminé 💪', 'Rest over 💪')); }
  }
  document.body.classList.toggle('resting', left > 0);
}
setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); updateWake(); return; }
  if (S.settings.pin && !L && hiddenAt && Date.now() - hiddenAt > 60000) { closeSheet(); showLock('unlock'); }
  tick(); updateWake();
});

/* ---------- Démarrage ---------- */
render();
if (S.settings.pin) showLock('unlock');
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
