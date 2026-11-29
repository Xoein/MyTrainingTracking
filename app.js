'use strict';
/* MyTrainingTracking — PWA personnelle de suivi d'entraînement. Données stockées localement (localStorage).
   Images d'exercices : free-exercise-db (domaine public, Unlicense) — https://github.com/yuhonas/free-exercise-db */
const $ = (s, e = document) => e.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const KEY = 'mtt-v1';
const IMG = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

/* ---------- Langue ---------- */
let lang = 'fr';
const T = (fr, en) => lang === 'fr' ? fr : en;
const loc = () => lang === 'fr' ? 'fr-FR' : 'en-US';
const CATN = { chest: ['Pectoraux', 'Chest'], back: ['Dos', 'Back'], legs: ['Jambes', 'Legs'], shoulders: ['Épaules', 'Shoulders'], biceps: ['Biceps', 'Biceps'], triceps: ['Triceps', 'Triceps'], abs: ['Abdos', 'Abs'], cardio: ['Cardio', 'Cardio'], other: ['Autre', 'Other'] };
const CATS = Object.keys(CATN);
const catName = c => (CATN[c] || CATN.other)[lang === 'fr' ? 0 : 1];
const CAT_FROM_FR = Object.fromEntries(Object.entries(CATN).map(([k, v]) => [v[0], k]));

/* ---------- Bibliothèque d'exercices (id = 'd' + index : ne jamais réordonner, seulement ajouter à la fin) ---------- */
const BX = [
  ['Développé couché (barre)', 'Bench Press (Barbell)', 'chest', 'Barbell_Bench_Press_-_Medium_Grip'],
  ['Développé couché (haltères)', 'Bench Press (Dumbbell)', 'chest', 'Dumbbell_Bench_Press'],
  ['Développé incliné (barre)', 'Incline Bench Press (Barbell)', 'chest', 'Barbell_Incline_Bench_Press_-_Medium_Grip'],
  ['Développé incliné (haltères)', 'Incline Bench Press (Dumbbell)', 'chest', 'Incline_Dumbbell_Press'],
  ['Écarté à la poulie', 'Cable Fly', 'chest', 'Cable_Crossover'],
  ['Pec deck', 'Pec Deck', 'chest', 'Butterfly'],
  ['Dips', 'Chest Dips', 'chest', 'Dips_-_Chest_Version'],
  ['Pompes', 'Push-Up', 'chest', 'Pushups'],
  ['Soulevé de terre', 'Deadlift (Barbell)', 'back', 'Barbell_Deadlift'],
  ['Tractions', 'Pull-Up', 'back', 'Pullups'],
  ['Rowing barre', 'Bent Over Row (Barbell)', 'back', 'Bent_Over_Barbell_Row'],
  ['Rowing haltère', 'One-Arm Row (Dumbbell)', 'back', 'One-Arm_Dumbbell_Row'],
  ['Tirage vertical', 'Lat Pulldown', 'back', 'Wide-Grip_Lat_Pulldown'],
  ['Tirage horizontal', 'Seated Cable Row', 'back', 'Seated_Cable_Rows'],
  ['Pull-over poulie', 'Straight-Arm Pulldown', 'back', 'Straight-Arm_Pulldown'],
  ['Shrugs (barre)', 'Shrug (Barbell)', 'back', 'Barbell_Shrug'],
  ['Squat (barre)', 'Squat (Barbell)', 'legs', 'Barbell_Squat'],
  ['Front squat', 'Front Squat', 'legs', 'Front_Barbell_Squat'],
  ['Presse à cuisses', 'Leg Press', 'legs', 'Leg_Press'],
  ['Fentes (haltères)', 'Lunge (Dumbbell)', 'legs', 'Dumbbell_Lunges'],
  ['Squat bulgare', 'Bulgarian Split Squat', 'legs', 'Split_Squat_with_Dumbbells'],
  ['Soulevé de terre roumain', 'Romanian Deadlift', 'legs', 'Romanian_Deadlift'],
  ['Leg extension', 'Leg Extension', 'legs', 'Leg_Extensions'],
  ['Leg curl couché', 'Lying Leg Curl', 'legs', 'Lying_Leg_Curls'],
  ['Hip thrust', 'Hip Thrust', 'legs', 'Barbell_Hip_Thrust'],
  ['Mollets debout', 'Standing Calf Raise', 'legs', 'Standing_Calf_Raises'],
  ['Développé militaire', 'Overhead Press (Barbell)', 'shoulders', 'Standing_Military_Press'],
  ['Développé haltères assis', 'Seated Shoulder Press (Dumbbell)', 'shoulders', 'Seated_Dumbbell_Press'],
  ['Élévations latérales', 'Lateral Raise (Dumbbell)', 'shoulders', 'Side_Lateral_Raise'],
  ['Oiseau (haltères)', 'Reverse Fly (Dumbbell)', 'shoulders', 'Seated_Bent-Over_Rear_Delt_Raise'],
  ['Face pull', 'Face Pull', 'shoulders', 'Face_Pull'],
  ['Curl barre', 'Bicep Curl (Barbell)', 'biceps', 'Barbell_Curl'],
  ['Curl haltères', 'Bicep Curl (Dumbbell)', 'biceps', 'Dumbbell_Bicep_Curl'],
  ['Curl marteau', 'Hammer Curl', 'biceps', 'Hammer_Curls'],
  ['Curl pupitre', 'Preacher Curl', 'biceps', 'Preacher_Curl'],
  ['Extension triceps poulie', 'Triceps Pushdown', 'triceps', 'Triceps_Pushdown'],
  ['Barre au front', 'Skullcrusher', 'triceps', 'EZ-Bar_Skullcrusher'],
  ['Extension nuque haltère', 'Overhead Triceps Extension (Dumbbell)', 'triceps', 'Standing_Dumbbell_Triceps_Extension'],
  ['Développé couché prise serrée', 'Close-Grip Bench Press', 'triceps', 'Close-Grip_Barbell_Bench_Press'],
  ['Crunch', 'Crunch', 'abs', 'Crunches'],
  ['Gainage (planche)', 'Plank', 'abs', 'Plank'],
  ['Relevé de jambes suspendu', 'Hanging Leg Raise', 'abs', 'Hanging_Leg_Raise'],
  ['Roue abdominale', 'Ab Wheel', 'abs', 'Ab_Roller'],
  ['Course à pied', 'Running', 'cardio', 'Running_Treadmill'],
  ['Vélo', 'Cycling', 'cardio', 'Bicycling_Stationary'],
  ['Rameur', 'Rowing Machine', 'cardio', 'Rowing_Stationary'],
  ['Marche inclinée', 'Incline Walk', 'cardio', 'Walking_Treadmill'],
  ['Développé décliné (barre)', 'Decline Bench Press (Barbell)', 'chest', 'Decline_Barbell_Bench_Press'],
  ['Écarté couché (haltères)', 'Chest Fly (Dumbbell)', 'chest', 'Dumbbell_Flyes'],
  ['Écarté incliné (haltères)', 'Incline Chest Fly (Dumbbell)', 'chest', 'Incline_Dumbbell_Flyes'],
  ['Développé couché (machine)', 'Chest Press (Machine)', 'chest', 'Machine_Bench_Press'],
  ['Développé couché (Smith)', 'Bench Press (Smith Machine)', 'chest', 'Smith_Machine_Bench_Press'],
  ['Pompes pieds surélevés', 'Decline Push-Up', 'chest', 'Push-Ups_With_Feet_Elevated'],
  ['Écarté poulie basse', 'Low Cable Fly', 'chest', 'Low_Cable_Crossover'],
  ['Développé incliné (Smith)', 'Incline Bench Press (Smith Machine)', 'chest', 'Smith_Machine_Incline_Bench_Press'],
  ['Tractions supination', 'Chin-Up', 'back', 'Chin-Up'],
  ['Tractions lestées', 'Weighted Pull-Up', 'back', 'Weighted_Pull_Ups'],
  ['Rowing T-bar', 'T-Bar Row', 'back', 'T-Bar_Row_with_Handle'],
  ['Tirage vertical prise serrée', 'Close-Grip Lat Pulldown', 'back', 'Close-Grip_Front_Lat_Pulldown'],
  ['Rowing inversé', 'Inverted Row', 'back', 'Inverted_Row'],
  ['Soulevé de terre sumo', 'Sumo Deadlift', 'back', 'Sumo_Deadlift'],
  ['Soulevé de terre trap bar', 'Trap Bar Deadlift', 'back', 'Trap_Bar_Deadlift'],
  ['Rack pull', 'Rack Pull', 'back', 'Rack_Pulls'],
  ['Extensions lombaires', 'Back Extension', 'back', 'Hyperextensions_Back_Extensions'],
  ['Good morning', 'Good Morning', 'back', 'Good_Morning'],
  ['Shrugs (haltères)', 'Shrug (Dumbbell)', 'back', 'Dumbbell_Shrug'],
  ['Rowing haltères buste penché', 'Bent Over Row (Dumbbell)', 'back', 'Bent_Over_Two-Dumbbell_Row'],
  ['Hack squat', 'Hack Squat', 'legs', 'Hack_Squat'],
  ['Goblet squat', 'Goblet Squat', 'legs', 'Goblet_Squat'],
  ['Fentes marchées (barre)', 'Walking Lunge (Barbell)', 'legs', 'Barbell_Walking_Lunge'],
  ['Step-up (haltères)', 'Step-Up (Dumbbell)', 'legs', 'Dumbbell_Step_Ups'],
  ['Leg curl assis', 'Seated Leg Curl', 'legs', 'Seated_Leg_Curl'],
  ['Soulevé de terre jambes tendues', 'Stiff-Leg Deadlift', 'legs', 'Stiff-Legged_Barbell_Deadlift'],
  ['Mollets assis', 'Seated Calf Raise', 'legs', 'Seated_Calf_Raise'],
  ['Mollets à la presse', 'Calf Press (Leg Press)', 'legs', 'Calf_Press_On_The_Leg_Press_Machine'],
  ['Abducteurs (machine)', 'Hip Abductor (Machine)', 'legs', 'Thigh_Abductor'],
  ['Adducteurs (machine)', 'Hip Adductor (Machine)', 'legs', 'Thigh_Adductor'],
  ['Pont fessier (barre)', 'Glute Bridge (Barbell)', 'legs', 'Barbell_Glute_Bridge'],
  ['Kickback fessier', 'Glute Kickback', 'legs', 'Glute_Kickback'],
  ['Squat (Smith)', 'Squat (Smith Machine)', 'legs', 'Smith_Machine_Squat'],
  ['Squat sumo (haltère)', 'Sumo Squat (Dumbbell)', 'legs', 'Plie_Dumbbell_Squat'],
  ['Développé Arnold', 'Arnold Press', 'shoulders', 'Arnold_Dumbbell_Press'],
  ['Développé épaules (machine)', 'Shoulder Press (Machine)', 'shoulders', 'Machine_Shoulder_Military_Press'],
  ['Élévations frontales', 'Front Raise (Dumbbell)', 'shoulders', 'Front_Dumbbell_Raise'],
  ['Élévations latérales (poulie)', 'Lateral Raise (Cable)', 'shoulders', 'Cable_Seated_Lateral_Raise'],
  ['Oiseau (poulie)', 'Rear Delt Fly (Cable)', 'shoulders', 'Cable_Rear_Delt_Fly'],
  ['Reverse pec deck', 'Reverse Fly (Machine)', 'shoulders', 'Reverse_Machine_Flyes'],
  ['Rowing menton', 'Upright Row (Barbell)', 'shoulders', 'Upright_Barbell_Row'],
  ['Push press', 'Push Press', 'shoulders', 'Push_Press'],
  ['Curl barre EZ', 'Bicep Curl (EZ Bar)', 'biceps', 'EZ-Bar_Curl'],
  ['Curl incliné (haltères)', 'Incline Curl (Dumbbell)', 'biceps', 'Incline_Dumbbell_Curl'],
  ['Curl concentré', 'Concentration Curl', 'biceps', 'Concentration_Curls'],
  ['Curl à la poulie', 'Cable Curl', 'biceps', 'Standing_Biceps_Cable_Curl'],
  ['Curl araignée', 'Spider Curl', 'biceps', 'Spider_Curl'],
  ['Curl inversé (barre)', 'Reverse Curl (Barbell)', 'biceps', 'Reverse_Barbell_Curl'],
  ['Curl Zottman', 'Zottman Curl', 'biceps', 'Zottman_Curl'],
  ['Extension triceps (corde)', 'Triceps Pushdown (Rope)', 'triceps', 'Triceps_Pushdown_-_Rope_Attachment'],
  ['Extension nuque (corde)', 'Overhead Triceps Extension (Cable)', 'triceps', 'Triceps_Overhead_Extension_with_Rope'],
  ['Kickback triceps', 'Triceps Kickback', 'triceps', 'Tricep_Dumbbell_Kickback'],
  ['Dips triceps', 'Triceps Dips', 'triceps', 'Dips_-_Triceps_Version'],
  ['Dips sur banc', 'Bench Dips', 'triceps', 'Bench_Dips'],
  ['Extension triceps (machine)', 'Triceps Extension (Machine)', 'triceps', 'Machine_Triceps_Extension'],
  ['Pompes prise serrée', 'Close-Grip Push-Up', 'triceps', 'Push-Ups_-_Close_Triceps_Position'],
  ['Crunch à la poulie', 'Cable Crunch', 'abs', 'Cable_Crunch'],
  ['Crunch inversé', 'Reverse Crunch', 'abs', 'Reverse_Crunch'],
  ['Russian twist', 'Russian Twist', 'abs', 'Russian_Twist'],
  ['Gainage latéral', 'Side Plank', 'abs', 'Side_Bridge'],
  ['Mountain climbers', 'Mountain Climbers', 'abs', 'Mountain_Climbers'],
  ['Sit-up', 'Sit-Up', 'abs', 'Sit-Up'],
  ['Relevé de jambes couché', 'Lying Leg Raise', 'abs', 'Flat_Bench_Lying_Leg_Raise'],
  ['Pallof press', 'Pallof Press', 'abs', 'Pallof_Press'],
  ['Vélo elliptique', 'Elliptical', 'cardio', 'Elliptical_Trainer'],
  ['Corde à sauter', 'Jump Rope', 'cardio', 'Rope_Jumping'],
  ['Stepper', 'Stair Climber', 'cardio', 'Stairmaster'],
  ['Kettlebell swing', 'Kettlebell Swing', 'other', 'One-Arm_Kettlebell_Swings'],
  ['Power clean', 'Power Clean', 'other', 'Power_Clean'],
  ['Thruster (kettlebell)', 'Thruster (Kettlebell)', 'other', 'Kettlebell_Thruster'],
  ['Box jump', 'Box Jump', 'other', 'Front_Box_Jump'],
  ['Rotation externe (poulie)', 'External Rotation (Cable)', 'shoulders', 'External_Rotation_with_Cable'],
  ['Pull-over (haltère)', 'Pullover (Dumbbell)', 'chest', 'Straight-Arm_Dumbbell_Pullover'],
  ['Rowing assis (machine)', 'Seated Row (Machine)', 'back', 'Leverage_Iso_Row'],
  ['Développé incliné (machine)', 'Incline Chest Press (Machine)', 'chest', 'Leverage_Incline_Chest_Press'],
  ['Fentes arrière (haltères)', 'Reverse Lunge (Dumbbell)', 'legs', 'Dumbbell_Rear_Lunge'],
  ['Squat au poids du corps', 'Bodyweight Squat', 'legs', 'Bodyweight_Squat']
];
const BUILTIN = BX.map(([fr, en, cat, img], i) => ({ id: 'd' + i, fr, en, cat, img, type: cat === 'cardio' ? 'dt' : 'wr' }));
const isBuiltin = id => /^d\d+$/.test(id) && BUILTIN[+id.slice(1)];

/* Modèles fournis : [nom FR, nom EN, [[index exercice, séries], ...]] */
const DEF_TPL = [
  ['Push (poussée)', 'Push', [[0, 4], [3, 3], [26, 3], [28, 3], [96, 3], [99, 3]]],
  ['Pull (tirage)', 'Pull', [[9, 3], [10, 4], [13, 3], [30, 3], [31, 3], [33, 3]]],
  ['Legs (jambes)', 'Legs', [[16, 4], [21, 3], [18, 3], [71, 3], [22, 3], [25, 4]]],
  ['Haut du corps', 'Upper Body', [[0, 4], [10, 4], [26, 3], [12, 3], [31, 3], [35, 3]]],
  ['Bas du corps', 'Lower Body', [[16, 4], [21, 3], [18, 3], [23, 3], [25, 4], [41, 3]]],
  ['Corps complet', 'Full Body', [[16, 3], [0, 3], [10, 3], [26, 3], [23, 3], [39, 3]]]
];

/* ---------- État ---------- */
function fresh() { return { v: 2, templates: [], workouts: [], active: null, custom: [], settings: { unit: 'kg', rest: 90, lang: (navigator.language || '').startsWith('fr') ? 'fr' : 'en', pin: null } }; }
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!d || typeof d !== 'object') d = fresh();
  d = Object.assign(fresh(), d); d.settings = Object.assign(fresh().settings, d.settings || {});
  if (Array.isArray(d.exercises)) { // migration v1 -> v2 : on ne garde que les exercices personnalisés
    d.custom = d.exercises.filter(e => !isBuiltin(e.id)).map(e => ({ ...e, cat: CATN[e.cat] ? e.cat : (CAT_FROM_FR[e.cat] || 'other'), custom: true }));
    delete d.exercises;
  }
  lang = d.settings.lang;
  if (!d.seedTpl) { d.templates.push(...DEF_TPL.map(([fr, en, items]) => ({ id: uid(), name: lang === 'fr' ? fr : en, items: items.map(([i, s]) => ({ exId: 'd' + i, sets: s })) }))); d.seedTpl = 1; }
  return d;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast(T('Erreur de sauvegarde', 'Save error')); } }
let S = load(); save();
let tab = 'home', exQuery = '', pickCb = null, exFormCb = null, tplDraft = null;

/* ---------- Utilitaires ---------- */
const allEx = () => BUILTIN.concat(S.custom);
const ex = id => isBuiltin(id) || S.custom.find(e => e.id === id) || { id, name: T('(exercice supprimé)', '(deleted exercise)'), cat: 'other', type: 'wr', custom: true };
const exName = e => e.custom ? e.name : (lang === 'fr' ? e.fr : e.en);
const labels = e => e.type === 'dt' ? ['km', 'min'] : [S.settings.unit, 'reps'];
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const fmtN = n => (Math.round(n * 10) / 10).toLocaleString(loc());
const e1rm = (w, r) => (r > 0 && w > 0) ? (r === 1 ? w : w * (1 + r / 30)) : 0;
const metric = (e, s) => e.type === 'dt' ? num(s.a) : e1rm(num(s.a), num(s.b));
const blankSet = () => ({ a: '', b: '', done: false });
const fmtDate = t => new Date(t).toLocaleDateString(loc(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
function fmtDur(ms) { const m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? `${h} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; }
function fmtClock(s) { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; }
function volume(w) { let v = 0; for (const it of w.items) { if (ex(it.exId).type === 'dt') continue; for (const s of it.sets) if (s.done) v += num(s.a) * num(s.b); } return v; }
function prevSets(exId) { for (let i = S.workouts.length - 1; i >= 0; i--) { const it = S.workouts[i].items.find(x => x.exId === exId); if (it) return it.sets; } return null; }
function bestOf(exId, ws) { const e = ex(exId); let b = 0; for (const w of ws) for (const it of w.items) if (it.exId === exId) for (const s of it.sets) b = Math.max(b, metric(e, s)); return b; }
const countEx = id => S.workouts.reduce((n, w) => n + (w.items.some(it => it.exId === id) ? 1 : 0), 0);
function ph(it, j, prev) { const p = prev && prev[j]; if (p) return p; const q = j > 0 && it.sets[j - 1]; return q && (q.a !== '' || q.b !== '') ? q : null; }
function defaultName() { const h = new Date().getHours(); return h < 12 ? T('Entraînement du matin', 'Morning Workout') : h < 18 ? T('Entraînement de l’après-midi', 'Afternoon Workout') : T('Entraînement du soir', 'Evening Workout'); }
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
const setLabel = (e, s) => e.type === 'dt' ? `${fmtN(num(s.a))} km · ${fmtN(num(s.b))} min` : `${fmtN(num(s.a))} ${S.settings.unit} × ${fmtN(num(s.b))}`;
function bestSetLabel(e, sets) { let b = null, bm = -1; for (const s of sets) { const m = metric(e, s) || num(s.b); if (m > bm) { bm = m; b = s; } } return b ? setLabel(e, b) : ''; }
/* Durée estimée d'un modèle : ~45 s d'effort par série + repos (réglage, 90 s si désactivé) + ~1 min de mise en place par exercice, arrondi à 5 min */
function tplMinutes(t) {
  const rest = S.settings.rest || 90;
  const sets = t.items.reduce((n, i) => n + i.sets, 0);
  const sec = sets * (45 + rest) + t.items.length * 60;
  return Math.max(5, Math.round(sec / 300) * 5);
}
const tplDurLabel = t => `⏱ ≈ ${fmtDur(tplMinutes(t) * 60000)} · ${t.items.reduce((n, i) => n + i.sets, 0)} ${T('séries', 'sets')}`;
const thumb = e => e.img ? `<img class="th" loading="lazy" src="${IMG}${e.img}/0.jpg" alt="">` : `<span class="th ph">${esc(exName(e).charAt(0).toUpperCase())}</span>`;

/* ---------- Son ---------- */
let actx;
function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} }
function beep() {
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  if (!actx) return; const t = actx.currentTime;
  [0, .25, .5].forEach(d => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.3, t + d + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d + .18); o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + .2); });
}

/* ---------- Code PIN ---------- */
let L = null, fails = 0, blockedUntil = 0, hiddenAt = 0;
async function hashPin(salt, pin) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function showLock(mode, cb = null, cancelable = false) { L = { mode, buf: '', first: '', cb, cancelable }; $('#lock').hidden = false; document.activeElement && document.activeElement.blur && document.activeElement.blur(); drawLock(); }
function hideLock() { L = null; $('#lock').hidden = true; }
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

/* ---------- Feuilles (bottom sheets) ---------- */
function openSheet(html) { $('#sheet').innerHTML = html; $('#sheetWrap').hidden = false; }
function closeSheet() { $('#sheetWrap').hidden = true; $('#sheet').innerHTML = ''; }
const closeBtn = () => `<button class="link" data-act="closeSheet">${T('Fermer', 'Close')}</button>`;
const cancelBtn = () => `<button class="link" data-act="closeSheet">${T('Annuler', 'Cancel')}</button>`;
const sheetHead = (title, left = '', right = closeBtn()) => `<div class="sh-h">${left || '<span style="width:60px"></span>'}<h3>${title}</h3>${right}</div>`;

/* ---------- Vues ---------- */
function render() {
  document.documentElement.lang = lang;
  [['home', T('Entraîner', 'Workout')], ['history', T('Historique', 'History')], ['exercises', T('Exercices', 'Exercises')], ['settings', T('Réglages', 'Settings')]].forEach(([k, v]) => $('#tab-' + k).textContent = v);
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const v = { home: vHome, history: vHistory, exercises: vExercises, settings: vSettings }[tab]();
  const banner = S.active && tab !== 'home' ? `<button class="banner" data-tab="home"><span>▶ ${T('Entraînement en cours', 'Workout in progress')}</span><span id="elapsed2"></span></button>` : '';
  $('#main').innerHTML = v.replace('<!--banner-->', banner);
  tick();
}

function vHome() {
  if (S.active) return vActive();
  return `<header class="top"><h1>${T('Entraîner', 'Workout')}</h1></header>
  <button class="btn primary block" data-act="startEmpty">${T('Commencer un entraînement vide', 'Start an empty workout')}</button>
  <div class="sec"><h2>${T('Mes modèles', 'My templates')}</h2><button class="link" data-act="newTpl">+ ${T('Modèle', 'Template')}</button></div>
  ${S.templates.length ? S.templates.map(t => `<div class="card" data-act="tplOpen" data-id="${t.id}">
    <div class="row"><b>${esc(t.name)}</b><button class="icon" data-act="tplEdit" data-id="${t.id}">✎</button></div>
    ${t.items.length ? `<div class="dur">${tplDurLabel(t)}</div>` : ''}
    <div class="muted small">${t.items.map(i => `${i.sets} × ${esc(exName(ex(i.exId)))}`).join('<br>') || T('Vide', 'Empty')}</div></div>`).join('')
    : `<p class="empty">${T('Aucun modèle pour l’instant.', 'No templates yet.')}</p>`}`;
}

function vActive() {
  const w = S.active;
  return `<header class="top"><button class="btn ghost small" data-act="cancelW">${T('Annuler', 'Cancel')}</button><span class="timer" id="elapsed"></span><button class="btn ok small" data-act="finishW">${T('Terminer', 'Finish')}</button></header>
  <input class="wname" data-f="wname" value="${esc(w.name)}" autocomplete="off">
  <div class="muted small">${fmtDate(w.start)}</div>
  ${w.items.map((it, i) => exCard(it, i)).join('')}
  <button class="btn soft block" data-act="addEx">+ ${T('Ajouter un exercice', 'Add exercise')}</button>`;
}

function exCard(it, i) {
  const e = ex(it.exId), [la, lb] = labels(e), prev = prevSets(it.exId);
  return `<div class="card"><div class="row"><button class="exh" data-act="exInfo" data-id="${e.id}">${thumb(e)}<b class="accent">${esc(exName(e))}</b></button><button class="icon" data-act="exMenu" data-i="${i}">⋯</button></div>
  <div class="sets"><div class="sh"><span>${T('Série', 'Set')}</span><span>${T('Précédent', 'Previous')}</span><span>${la}</span><span>${lb}</span><span>✓</span></div>
  ${it.sets.map((s, j) => {
    const p = prev && prev[j], h = ph(it, j, prev);
    return `<div class="set ${s.done ? 'done' : ''}">
      <button class="sn" data-act="setMenu" data-i="${i}" data-j="${j}">${j + 1}</button>
      <span class="prev">${p ? `${fmtN(num(p.a))} × ${fmtN(num(p.b))}` : '—'}</span>
      <input inputmode="decimal" data-f="a" data-i="${i}" data-j="${j}" value="${esc(s.a)}" placeholder="${h ? esc(h.a) : ''}">
      <input inputmode="${e.type === 'dt' ? 'decimal' : 'numeric'}" data-f="b" data-i="${i}" data-j="${j}" value="${esc(s.b)}" placeholder="${h ? esc(h.b) : ''}">
      <button class="chk" data-act="toggleSet" data-i="${i}" data-j="${j}">✓</button></div>`;
  }).join('')}</div>
  <button class="btn soft small block" data-act="addSet" data-i="${i}">+ ${T('Ajouter une série', 'Add set')}</button></div>`;
}

function weekStart(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
function weeksChart() {
  const now = weekStart(Date.now()), W = 7 * 864e5, c = Array(8).fill(0);
  for (const w of S.workouts) { const k = Math.round((now - weekStart(w.start)) / W); if (k >= 0 && k < 8) c[7 - k]++; }
  const mx = Math.max(1, ...c);
  return `<div class="card"><div class="muted small" style="margin:0">${T('Séances par semaine (8 dernières)', 'Workouts per week (last 8)')}</div><div class="bars">${c.map(n => `<div class="bc"><span>${n || ''}</span><div class="b" style="height:${n / mx * 80}%"></div></div>`).join('')}</div></div>`;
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
      <div class="small" style="margin-top:8px">${w.items.map(it => `<div class="row"><span>${it.sets.length} × ${esc(exName(ex(it.exId)))}</span><span class="muted">${bestSetLabel(ex(it.exId), it.sets)}</span></div>`).join('')}</div></div>`;
  }
  return `<header class="top"><h1>${T('Historique', 'History')}</h1><span class="muted small">${S.workouts.length} ${T('séance(s)', 'workout(s)')}</span></header><!--banner-->
  ${S.workouts.length ? weeksChart() + out : `<p class="empty">${T('Aucun entraînement terminé pour l’instant.', 'No finished workouts yet.')}</p>`}`;
}

function exListHtml(q, act) {
  q = norm(q);
  const list = allEx().filter(e => !q || norm(exName(e)).includes(q) || norm(e.fr).includes(q) || norm(e.en).includes(q)).sort((a, b) => exName(a).localeCompare(exName(b), loc()));
  if (!list.length) return `<p class="empty">${T('Aucun exercice trouvé.', 'No exercise found.')}</p>`;
  const by = {}; list.forEach(e => (by[CATN[e.cat] ? e.cat : 'other'] ||= []).push(e));
  return CATS.filter(c => by[c]).map(c => `<div class="cat">${catName(c)}</div>` + by[c].map(e => { const n = countEx(e.id);
    return `<button class="li" data-act="${act}" data-id="${e.id}">${thumb(e)}<span class="nm">${esc(exName(e))}</span><span class="muted small">${n ? n + '×' : ''}</span></button>`; }).join('')).join('');
}

function vExercises() {
  return `<header class="top"><h1>${T('Exercices', 'Exercises')}</h1><button class="link" data-act="newEx">+ ${T('Nouveau', 'New')}</button></header><!--banner-->
  <input class="search" data-f="exq" placeholder="${T('Rechercher un exercice…', 'Search exercises…')}" value="${esc(exQuery)}" autocomplete="off">
  <div id="exList">${exListHtml(exQuery, 'exInfo')}</div>`;
}

function vSettings() {
  const st = S.settings, rests = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];
  return `<header class="top"><h1>${T('Réglages', 'Settings')}</h1></header><!--banner-->
  <div class="card">
    <label class="fl">${T('Langue', 'Language')}<select data-f="lang"><option value="fr" ${lang === 'fr' ? 'selected' : ''}>Français</option><option value="en" ${lang === 'en' ? 'selected' : ''}>English</option></select></label>
    <label class="fl">${T('Unité de poids', 'Weight unit')}<select data-f="unit"><option value="kg" ${st.unit === 'kg' ? 'selected' : ''}>kg</option><option value="lb" ${st.unit === 'lb' ? 'selected' : ''}>lb</option></select></label>
    <label class="fl">${T('Minuteur de repos après chaque série', 'Rest timer after each set')}<select data-f="rest">${rests.map(r => `<option value="${r}" ${st.rest === r ? 'selected' : ''}>${r ? fmtClock(r) : T('Désactivé', 'Off')}</option>`).join('')}</select></label>
  </div>
  <div class="sec"><h2>🔒 ${T('Sécurité', 'Security')}</h2></div>
  <div class="card"><div class="muted small" style="margin:0 0 8px">${st.pin
    ? T('Code PIN activé : demandé à l’ouverture, après 1 min en arrière-plan, et avant d’importer ou de tout effacer.', 'Passcode on: asked at launch, after 1 min in the background, and before importing or erasing everything.')
    : T('Protège l’app avec un code à 4 chiffres pour que personne ne puisse voir ou effacer tes entraînements depuis ton téléphone.', 'Protect the app with a 4-digit passcode so nobody can view or erase your workouts from your phone.')}</div>
    ${st.pin ? `<button class="btn soft block" data-act="pinChange">${T('Changer le code', 'Change passcode')}</button><button class="btn ghost block" data-act="pinOff">${T('Désactiver le code', 'Turn off passcode')}</button>`
      : `<button class="btn soft block" data-act="pinOn">${T('Activer le code PIN', 'Turn on passcode')}</button>`}
    <div class="muted small">${T('⚠️ Code oublié = aucune récupération possible. Garde un export à jour.', '⚠️ Forgotten passcode = no recovery. Keep a recent export.')}</div>
  </div>
  <div class="sec"><h2>${T('Sauvegarde', 'Backup')}</h2></div>
  <div class="card"><div class="muted small" style="margin:0 0 8px">${T('Tes données sont stockées uniquement sur cet appareil (jamais sur Internet). Exporte régulièrement une sauvegarde (iCloud Drive / Fichiers).', 'Your data is stored only on this device (never online). Export a backup regularly (iCloud Drive / Files).')}</div>
    <button class="btn soft block" data-act="export">⬇︎ ${T('Exporter mes données (JSON)', 'Export my data (JSON)')}</button>
    <button class="btn ghost block" data-act="import">⬆︎ ${T('Importer une sauvegarde', 'Import a backup')}</button>
  </div>
  <div class="card small muted">${S.workouts.length} ${T('séance(s)', 'workout(s)')} · ${allEx().length} ${T('exercices', 'exercises')} · ${S.templates.length} ${T('modèle(s)', 'template(s)')}</div>
  <button class="btn danger block" data-act="reset">${T('Tout effacer', 'Erase everything')}</button>
  <p class="muted small" style="text-align:center">MyTrainingTracking · v2.2<br>${T('Images d’exercices', 'Exercise images')} : free-exercise-db (${T('domaine public', 'public domain')})</p>`;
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

function chart(pts, unit) {
  if (pts.length < 2) return `<p class="muted small">${T('Le graphique de progression apparaîtra après 2 séances.', 'The progress chart appears after 2 workouts.')}</p>`;
  const W = 320, H = 140, p = 22, vs = pts.map(q => q.v), mn = Math.min(...vs), mx = Math.max(...vs), r = mx - mn || 1;
  const x = i => p + (W - 2 * p) * i / (pts.length - 1), y = v => H - p - (H - 2 * p - 10) * (v - mn) / r;
  const d = pts.map((q, i) => `${x(i).toFixed(1)},${y(q.v).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart"><line x1="${p}" x2="${W - p}" y1="${H - p}" y2="${H - p}" class="ax"/>
  <polyline points="${d}" class="ln"/>${pts.map((q, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(q.v).toFixed(1)}" r="3" class="dt"/>`).join('')}
  <text x="${p}" y="16" class="tx">max ${fmtN(mx)} ${unit}</text><text x="${W - p}" y="${H - 6}" text-anchor="end" class="tx">${pts.length} ${T('séances', 'workouts')}</text></svg>`;
}

const INSTR = {};
async function loadInstr(img) {
  const box = $('#instr'); if (!box) return;
  const file = lang === 'fr' ? 'instructions.fr.json' : 'instructions.json';
  try { INSTR[file] = INSTR[file] || await (await fetch(file)).json(); } catch (e) { return; }
  const steps = INSTR[file][img]; if (!steps || !$('#instr')) return;
  $('#instr').innerHTML = `<div class="sec" style="margin-top:14px"><h2>${T('Exécution', 'How to')}</h2></div><ol class="instr">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
}

function exInfo(id) {
  const e = ex(id), hist = [];
  for (const w of S.workouts) { const it = w.items.find(x => x.exId === id); if (it) hist.push({ w, it }); }
  const pts = hist.map(h => ({ t: h.w.start, v: Math.max(0, ...h.it.sets.map(s => metric(e, s))) })).filter(q => q.v > 0);
  const allSets = hist.flatMap(h => h.it.sets), u = S.settings.unit;
  const stats = e.type === 'dt'
    ? [[T('Séances', 'Workouts'), hist.length], [T('Distance max', 'Max distance'), fmtN(Math.max(0, ...allSets.map(s => num(s.a)))) + ' km'], ['Total km', fmtN(allSets.reduce((a, s) => a + num(s.a), 0))]]
    : [[T('1RM estimé', 'Est. 1RM'), fmtN(Math.max(0, ...allSets.map(s => metric(e, s)))) + ' ' + u], [T('Charge max', 'Max weight'), fmtN(Math.max(0, ...allSets.map(s => num(s.a)))) + ' ' + u], [T('Séries', 'Sets'), allSets.length]];
  openSheet(sheetHead(esc(exName(e))) + (e.img ? `<div class="anim"><img src="${IMG}${e.img}/0.jpg" alt=""><img class="f2" src="${IMG}${e.img}/1.jpg" alt=""></div>` : '') + `
  <div class="muted small">${catName(e.cat)}${e.type === 'dt' ? ' · ' + T('distance/durée', 'distance/time') : ''}</div>
  <div class="stats">${stats.map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('')}</div>
  <div class="muted small">${e.type === 'dt' ? T('Distance max par séance', 'Max distance per workout') : T('Meilleur 1RM estimé par séance', 'Best estimated 1RM per workout')}</div>
  ${chart(pts, e.type === 'dt' ? 'km' : u)}
  <div id="instr"></div>
  <div class="sec" style="margin-top:14px"><h2>${T('Historique', 'History')}</h2></div>
  ${hist.length ? hist.slice(-15).reverse().map(h => `<div class="card" style="background:var(--card2)"><div class="muted small" style="margin:0 0 4px">${fmtDate(h.w.start)}</div>
    ${h.it.sets.map((s, j) => `<div class="hset"><span class="n">${j + 1}</span><span>${setLabel(e, s)}</span></div>`).join('')}</div>`).join('')
    : `<p class="empty">${T('Jamais réalisé.', 'Never done.')}</p>`}
  ${e.custom ? `<button class="btn ghost block" data-act="exEdit" data-id="${id}">${T('Modifier', 'Edit')}</button>
  <button class="btn danger block" data-act="exDelete" data-id="${id}">${T('Supprimer l’exercice', 'Delete exercise')}</button>` : ''}`);
  if (e.img) loadInstr(e.img);
}

function workoutSheet(w, title = '') {
  const v = volume(w), sets = w.items.reduce((n, it) => n + it.sets.length, 0);
  return sheetHead(title || esc(w.name)) + `<div class="muted small">${fmtDate(w.start)}</div>
  <div class="stats"><div class="stat"><b>${fmtDur(w.end - w.start)}</b><span>${T('Durée', 'Duration')}</span></div><div class="stat"><b>${fmtN(v)}</b><span>Volume (${S.settings.unit})</span></div><div class="stat"><b>${sets}</b><span>${T('Séries', 'Sets')}</span></div></div>
  ${w.items.map(it => { const e = ex(it.exId); return `<div class="card" style="background:var(--card2)"><b>${esc(exName(e))}</b>
    ${it.sets.map((s, j) => `<div class="hset"><span class="n">${j + 1}</span><span>${setLabel(e, s)}</span>${e.type === 'wr' && metric(e, s) ? `<span class="muted">· 1RM ≈ ${fmtN(metric(e, s))}</span>` : ''}</div>`).join('')}</div>`; }).join('')}`;
}

function tplEditor() {
  const t = tplDraft;
  openSheet(sheetHead(t.id ? T('Modifier le modèle', 'Edit template') : T('Nouveau modèle', 'New template'), cancelBtn(), `<button class="link b" data-act="tplSave">OK</button>`) + `
  <input class="wname" data-f="tplname" value="${esc(t.name)}" placeholder="${T('Nom du modèle', 'Template name')}" autocomplete="off">
  ${t.items.map((it, i) => `<div class="tpl-it">${thumb(ex(it.exId))}<span>${esc(exName(ex(it.exId)))}</span><div class="stepper"><button data-act="tplSets" data-i="${i}" data-d="-1">−</button><b>${it.sets}</b><button data-act="tplSets" data-i="${i}" data-d="1">+</button></div><button class="icon danger" data-act="tplDel" data-i="${i}">✕</button></div>`).join('') || `<p class="empty">${T('Ajoute des exercices à ce modèle.', 'Add exercises to this template.')}</p>`}
  <button class="btn soft block" data-act="tplAddEx">+ ${T('Ajouter un exercice', 'Add exercise')}</button>
  ${t.id ? `<button class="btn danger block" data-act="tplRemove">${T('Supprimer le modèle', 'Delete template')}</button>` : ''}`);
}

function startWorkout(name, items) {
  if (S.active) { toast(T('Un entraînement est déjà en cours', 'A workout is already in progress')); tab = 'home'; closeSheet(); render(); return; }
  S.active = { id: uid(), name, start: Date.now(), restEnd: 0, restTotal: 0, items: items.map(it => ({ exId: it.exId, sets: Array.from({ length: Math.max(1, it.sets) }, blankSet) })) };
  save(); closeSheet(); tab = 'home'; render(); scrollTo(0, 0);
}

/* ---------- Actions ---------- */
const A = {
  closeSheet,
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
    openSheet(sheetHead(esc(t.name)) + `<div class="dur">${tplDurLabel(t)}</div><div class="muted small">${T(`Estimation avec ${fmtClock(S.settings.rest || 90)} de repos entre les séries.`, `Estimate with ${fmtClock(S.settings.rest || 90)} rest between sets.`)}</div>` + t.items.map(i => `<div class="li">${thumb(ex(i.exId))}<span class="nm">${esc(exName(ex(i.exId)))}</span><span class="muted">${i.sets} ${T('série(s)', 'set(s)')}</span></div>`).join('') +
      `<button class="btn primary block" data-act="tplStart" data-id="${t.id}">${T('Démarrer l’entraînement', 'Start workout')}</button><button class="btn ghost block" data-act="tplEdit" data-id="${t.id}">${T('Modifier', 'Edit')}</button>`);
  },
  tplStart: d => { const t = S.templates.find(x => x.id === d.id); startWorkout(t.name, t.items); },
  tplSets: d => { const it = tplDraft.items[+d.i]; it.sets = Math.max(1, Math.min(20, it.sets + +d.d)); tplEditor(); },
  tplDel: d => { tplDraft.items.splice(+d.i, 1); tplEditor(); },
  tplAddEx: () => pickEx(id => { tplDraft.items.push({ exId: id, sets: 3 }); tplEditor(); }),
  tplSave: () => {
    const t = tplDraft; t.name = t.name.trim() || T('Mon modèle', 'My template');
    if (!t.items.length) return toast(T('Ajoute au moins un exercice', 'Add at least one exercise'));
    if (t.id) S.templates = S.templates.map(x => x.id === t.id ? t : x); else { t.id = uid(); S.templates.push(t); }
    tplDraft = null; save(); closeSheet(); render();
  },
  tplRemove: () => { if (!confirm(T('Supprimer ce modèle ?', 'Delete this template?'))) return; S.templates = S.templates.filter(x => x.id !== tplDraft.id); tplDraft = null; save(); closeSheet(); render(); },

  addEx: () => pickEx(id => { const p = prevSets(id); S.active.items.push({ exId: id, sets: Array.from({ length: p ? p.length : 1 }, blankSet) }); save(); render(); }),
  addSet: d => { S.active.items[+d.i].sets.push(blankSet()); save(); render(); },
  toggleSet: d => {
    unlockAudio();
    const i = +d.i, j = +d.j, it = S.active.items[i], s = it.sets[j], e = ex(it.exId);
    if (!s.done) {
      const h = ph(it, j, prevSets(it.exId));
      if (s.a === '' && h) s.a = h.a; if (s.b === '' && h) s.b = h.b;
      if (e.type === 'wr' ? s.b === '' : (s.a === '' && s.b === '')) { toast(T('Saisis les valeurs de la série', 'Enter the set values')); return; }
      s.done = true;
      if (S.settings.rest > 0 && e.type === 'wr') { S.active.restEnd = Date.now() + S.settings.rest * 1000; S.active.restTotal = S.settings.rest; }
    } else s.done = false;
    save(); render();
  },
  setMenu: d => openSheet(sheetHead(`${T('Série', 'Set')} ${+d.j + 1}`) + `<button class="li danger" data-act="setDel" data-i="${d.i}" data-j="${d.j}">${T('Supprimer la série', 'Delete set')}</button>`),
  setDel: d => { const it = S.active.items[+d.i]; it.sets.splice(+d.j, 1); if (!it.sets.length) S.active.items.splice(+d.i, 1); save(); closeSheet(); render(); },
  exMenu: d => openSheet(sheetHead(esc(exName(ex(S.active.items[+d.i].exId)))) + `
    <button class="li" data-act="exMove" data-i="${d.i}" data-d="-1">↑ ${T('Monter', 'Move up')}</button>
    <button class="li" data-act="exMove" data-i="${d.i}" data-d="1">↓ ${T('Descendre', 'Move down')}</button>
    <button class="li" data-act="exReplace" data-i="${d.i}">⇄ ${T('Remplacer l’exercice', 'Replace exercise')}</button>
    <button class="li danger" data-act="exRemove" data-i="${d.i}">${T('Retirer de la séance', 'Remove from workout')}</button>`),
  exMove: d => { const a = S.active.items, i = +d.i, k = i + +d.d; if (k >= 0 && k < a.length) [a[i], a[k]] = [a[k], a[i]]; save(); closeSheet(); render(); },
  exReplace: d => pickEx(id => { S.active.items[+d.i].exId = id; save(); render(); }),
  exRemove: d => { S.active.items.splice(+d.i, 1); save(); closeSheet(); render(); },
  cancelW: () => { if (confirm(T('Annuler cet entraînement ? Les données de la séance seront perdues.', 'Cancel this workout? Its data will be lost.'))) { S.active = null; save(); render(); } },
  finishW: () => {
    const w = S.active;
    const items = w.items.map(it => ({ exId: it.exId, sets: it.sets.filter(s => s.done).map(s => ({ a: s.a, b: s.b, done: true })) })).filter(it => it.sets.length);
    if (!items.length) { if (confirm(T('Aucune série validée. Abandonner cet entraînement ?', 'No completed sets. Discard this workout?'))) { S.active = null; save(); render(); } return; }
    const undone = w.items.reduce((n, it) => n + it.sets.filter(s => !s.done).length, 0);
    if (!confirm(undone ? T(`Terminer ? ${undone} série(s) non validée(s) seront ignorées.`, `Finish? ${undone} unchecked set(s) will be discarded.`) : T('Terminer l’entraînement ?', 'Finish workout?'))) return;
    const prs = items.filter(it => { const e = ex(it.exId), before = bestOf(it.exId, S.workouts); return before > 0 && Math.max(...it.sets.map(s => metric(e, s))) > before; });
    const done = { id: w.id, name: w.name.trim() || T('Entraînement', 'Workout'), start: w.start, end: Date.now(), items };
    S.workouts.push(done); S.workouts.sort((a, b) => a.start - b.start); S.active = null; save();
    tab = 'history'; render(); scrollTo(0, 0);
    openSheet(workoutSheet(done, T('Bravo ! 💪', 'Well done! 💪')) + (prs.length ? `<div class="card pr" style="background:var(--card2)"><b>🏆 ${T('Nouveaux records', 'New records')}</b>${prs.map(it => `<div>${esc(exName(ex(it.exId)))}</div>`).join('')}</div>` : ''));
  },
  restAdj: d => { if (!S.active) return; S.active.restEnd += +d.d * 1000; S.active.restTotal = Math.max(1, S.active.restTotal + +d.d); save(); tick(); },
  restSkip: () => { if (S.active) { S.active.restEnd = 0; save(); } tick(); },

  wOpen: d => { const w = S.workouts.find(x => x.id === d.id); openSheet(workoutSheet(w) + `
    <button class="btn primary block" data-act="wRedo" data-id="${w.id}">${T('Refaire cette séance', 'Repeat this workout')}</button>
    <button class="btn soft block" data-act="wTpl" data-id="${w.id}">${T('Enregistrer comme modèle', 'Save as template')}</button>
    <button class="btn danger block" data-act="wDel" data-id="${w.id}">${T('Supprimer la séance', 'Delete workout')}</button>`); },
  wRedo: d => { const w = S.workouts.find(x => x.id === d.id); startWorkout(w.name, w.items.map(it => ({ exId: it.exId, sets: it.sets.length }))); },
  wTpl: d => { const w = S.workouts.find(x => x.id === d.id); tplDraft = { id: null, name: w.name, items: w.items.map(it => ({ exId: it.exId, sets: it.sets.length })) }; tplEditor(); },
  wDel: d => requirePin(() => { if (!confirm(T('Supprimer définitivement cette séance ?', 'Permanently delete this workout?'))) return; S.workouts = S.workouts.filter(x => x.id !== d.id); save(); closeSheet(); render(); }),

  exInfo: d => exInfo(d.id),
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
    const data = JSON.parse(JSON.stringify(S));
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: name }).catch(() => {});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  },
  import: () => requirePin(() => $('#importFile').click()),
  reset: () => requirePin(() => {
    if (confirm(T('Effacer TOUTES les données ?', 'Erase ALL data?')) && confirm(T('Vraiment ? Cette action est irréversible.', 'Really? This cannot be undone.'))) {
      localStorage.removeItem(KEY); S = load(); save(); tab = 'home'; render(); toast(T('Données effacées', 'Data erased'));
    }
  })
};

/* ---------- Évènements ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-act]'); if (!t) return;
  if (L && !t.closest('#lock')) return; // verrouillé : rien d'autre ne répond
  if (t.dataset.tab) { tab = t.dataset.tab; closeSheet(); render(); scrollTo(0, 0); return; }
  const f = A[t.dataset.act]; if (f) f(t.dataset, t);
});
document.addEventListener('input', e => {
  const t = e.target, f = t.dataset.f; if (!f) return;
  if (f === 'a' || f === 'b') { const s = S.active.items[+t.dataset.i].sets[+t.dataset.j]; s[f] = t.value; save(); }
  else if (f === 'wname') { S.active.name = t.value; save(); }
  else if (f === 'exq') { exQuery = t.value; $('#exList').innerHTML = exListHtml(exQuery, 'exInfo'); }
  else if (f === 'pickq') $('#pickList').innerHTML = exListHtml(t.value, 'pick');
  else if (f === 'tplname') tplDraft.name = t.value;
});
document.addEventListener('change', e => {
  const t = e.target, f = t.dataset.f;
  if (f === 'unit') { S.settings.unit = t.value; save(); }
  if (f === 'rest') { S.settings.rest = +t.value; save(); }
  if (f === 'lang') { S.settings.lang = lang = t.value; save(); render(); }
  if (t.id === 'importFile' && t.files[0]) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!Array.isArray(d.workouts)) throw 0;
        if (!confirm(T(`Importer ${d.workouts.length} séance(s) ? Les données actuelles seront remplacées.`, `Import ${d.workouts.length} workout(s)? Current data will be replaced.`))) return;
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
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (S.settings.pin && !L && hiddenAt && Date.now() - hiddenAt > 60000) { closeSheet(); showLock('unlock'); }
  tick();
});

/* ---------- Démarrage ---------- */
render();
if (S.settings.pin) showLock('unlock');
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
