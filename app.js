'use strict';
/* MyTrainingTracking — PWA personnelle de suivi d'entraînement. Données stockées localement (localStorage). */
const $ = (s, e = document) => e.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const KEY = 'mtt-v1';
const CATS = ['Pectoraux', 'Dos', 'Jambes', 'Épaules', 'Biceps', 'Triceps', 'Abdos', 'Cardio', 'Autre'];
const DEFAULT_EX = [
  ['Développé couché (barre)', 'Pectoraux'], ['Développé couché (haltères)', 'Pectoraux'], ['Développé incliné (barre)', 'Pectoraux'],
  ['Développé incliné (haltères)', 'Pectoraux'], ['Écarté à la poulie', 'Pectoraux'], ['Pec deck', 'Pectoraux'], ['Dips', 'Pectoraux'], ['Pompes', 'Pectoraux'],
  ['Soulevé de terre', 'Dos'], ['Tractions', 'Dos'], ['Rowing barre', 'Dos'], ['Rowing haltère', 'Dos'], ['Tirage vertical', 'Dos'],
  ['Tirage horizontal', 'Dos'], ['Pull-over poulie', 'Dos'], ['Shrugs', 'Dos'],
  ['Squat (barre)', 'Jambes'], ['Front squat', 'Jambes'], ['Presse à cuisses', 'Jambes'], ['Fentes', 'Jambes'], ['Squat bulgare', 'Jambes'],
  ['Soulevé de terre roumain', 'Jambes'], ['Leg extension', 'Jambes'], ['Leg curl', 'Jambes'], ['Hip thrust', 'Jambes'], ['Mollets debout', 'Jambes'],
  ['Développé militaire', 'Épaules'], ['Développé haltères assis', 'Épaules'], ['Élévations latérales', 'Épaules'], ['Oiseau', 'Épaules'], ['Face pull', 'Épaules'],
  ['Curl barre', 'Biceps'], ['Curl haltères', 'Biceps'], ['Curl marteau', 'Biceps'], ['Curl pupitre', 'Biceps'],
  ['Extension triceps poulie', 'Triceps'], ['Barre au front', 'Triceps'], ['Extension nuque haltère', 'Triceps'], ['Développé couché prise serrée', 'Triceps'],
  ['Crunch', 'Abdos'], ['Gainage (planche)', 'Abdos'], ['Relevé de jambes', 'Abdos'], ['Roue abdominale', 'Abdos'],
  ['Course à pied', 'Cardio'], ['Vélo', 'Cardio'], ['Rameur', 'Cardio'], ['Marche inclinée', 'Cardio']
];

/* ---------- État ---------- */
function fresh() {
  return {
    v: 1, templates: [], workouts: [], active: null, settings: { unit: 'kg', rest: 90 },
    exercises: DEFAULT_EX.map(([name, cat], i) => ({ id: 'd' + i, name, cat, type: cat === 'Cardio' ? 'dt' : 'wr' }))
  };
}
function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.exercises)) return d; } catch (e) {} return fresh(); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Erreur de sauvegarde'); } }
let S = load();
let tab = 'home', exQuery = '', pickCb = null, exFormCb = null, tplDraft = null;

/* ---------- Utilitaires ---------- */
const ex = id => S.exercises.find(e => e.id === id) || { id, name: '(exercice supprimé)', cat: 'Autre', type: 'wr' };
const labels = e => e.type === 'dt' ? ['km', 'min'] : [S.settings.unit, 'reps'];
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const fmtN = n => (Math.round(n * 10) / 10).toLocaleString('fr-FR');
const e1rm = (w, r) => (r > 0 && w > 0) ? (r === 1 ? w : w * (1 + r / 30)) : 0;
const metric = (e, s) => e.type === 'dt' ? num(s.a) : e1rm(num(s.a), num(s.b));
const blankSet = () => ({ a: '', b: '', done: false });
const fmtDate = t => new Date(t).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
function fmtDur(ms) { const m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? `${h} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; }
function fmtClock(s) { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; }
function volume(w) { let v = 0; for (const it of w.items) { if (ex(it.exId).type === 'dt') continue; for (const s of it.sets) if (s.done) v += num(s.a) * num(s.b); } return v; }
function prevSets(exId) { for (let i = S.workouts.length - 1; i >= 0; i--) { const it = S.workouts[i].items.find(x => x.exId === exId); if (it) return it.sets; } return null; }
function bestOf(exId, ws) { const e = ex(exId); let b = 0; for (const w of ws) for (const it of w.items) if (it.exId === exId) for (const s of it.sets) b = Math.max(b, metric(e, s)); return b; }
const countEx = id => S.workouts.reduce((n, w) => n + (w.items.some(it => it.exId === id) ? 1 : 0), 0);
function ph(it, j, prev) { const p = prev && prev[j]; if (p) return p; const q = j > 0 && it.sets[j - 1]; return q && (q.a !== '' || q.b !== '') ? q : null; }
function defaultName() { const h = new Date().getHours(); return h < 12 ? 'Entraînement du matin' : h < 18 ? 'Entraînement de l’après-midi' : 'Entraînement du soir'; }
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
function bestSetLabel(e, sets) {
  let b = null, bm = -1; for (const s of sets) { const m = metric(e, s) || num(s.b); if (m > bm) { bm = m; b = s; } }
  if (!b) return ''; return e.type === 'dt' ? `${fmtN(num(b.a))} km · ${fmtN(num(b.b))} min` : `${fmtN(num(b.a))} ${S.settings.unit} × ${fmtN(num(b.b))}`;
}

/* ---------- Son ---------- */
let actx;
function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} }
function beep() {
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  if (!actx) return; const t = actx.currentTime;
  [0, .25, .5].forEach(d => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.3, t + d + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d + .18); o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + .2); });
}

/* ---------- Feuilles (bottom sheets) ---------- */
function openSheet(html) { $('#sheet').innerHTML = html; $('#sheetWrap').hidden = false; }
function closeSheet() { $('#sheetWrap').hidden = true; $('#sheet').innerHTML = ''; }
const sheetHead = (title, left = '', right = `<button class="link" data-act="closeSheet">Fermer</button>`) => `<div class="sh-h">${left || '<span style="width:60px"></span>'}<h3>${title}</h3>${right}</div>`;

/* ---------- Vues ---------- */
function render() {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const v = { home: vHome, history: vHistory, exercises: vExercises, settings: vSettings }[tab]();
  const banner = S.active && tab !== 'home' ? `<button class="banner" data-tab="home"><span>▶ Entraînement en cours</span><span id="elapsed2"></span></button>` : '';
  $('#main').innerHTML = v.replace('<!--banner-->', banner);
  tick();
}

function vHome() {
  if (S.active) return vActive();
  return `<header class="top"><h1>Entraîner</h1></header>
  <button class="btn primary block" data-act="startEmpty">Commencer un entraînement vide</button>
  <div class="sec"><h2>Mes modèles</h2><button class="link" data-act="newTpl">+ Modèle</button></div>
  ${S.templates.length ? S.templates.map(t => `<div class="card" data-act="tplOpen" data-id="${t.id}">
    <div class="row"><b>${esc(t.name)}</b><button class="icon" data-act="tplEdit" data-id="${t.id}">✎</button></div>
    <div class="muted small">${t.items.map(i => `${i.sets} × ${esc(ex(i.exId).name)}`).join('<br>') || 'Vide'}</div></div>`).join('')
    : `<p class="empty">Aucun modèle pour l’instant.<br>Crée-en un, ou enregistre un entraînement terminé comme modèle depuis l’historique.</p>`}`;
}

function vActive() {
  const w = S.active;
  return `<header class="top"><button class="btn ghost small" data-act="cancelW">Annuler</button><span class="timer" id="elapsed"></span><button class="btn ok small" data-act="finishW">Terminer</button></header>
  <input class="wname" data-f="wname" value="${esc(w.name)}" autocomplete="off">
  <div class="muted small">${fmtDate(w.start)}</div>
  ${w.items.map((it, i) => exCard(it, i)).join('')}
  <button class="btn soft block" data-act="addEx">+ Ajouter un exercice</button>`;
}

function exCard(it, i) {
  const e = ex(it.exId), [la, lb] = labels(e), prev = prevSets(it.exId);
  return `<div class="card"><div class="row"><b class="accent" data-act="exInfo" data-id="${e.id}">${esc(e.name)}</b><button class="icon" data-act="exMenu" data-i="${i}">⋯</button></div>
  <div class="sets"><div class="sh"><span>Série</span><span>Précédent</span><span>${la}</span><span>${lb}</span><span>✓</span></div>
  ${it.sets.map((s, j) => {
    const p = prev && prev[j], h = ph(it, j, prev);
    return `<div class="set ${s.done ? 'done' : ''}">
      <button class="sn" data-act="setMenu" data-i="${i}" data-j="${j}">${j + 1}</button>
      <span class="prev">${p ? `${fmtN(num(p.a))} × ${fmtN(num(p.b))}` : '—'}</span>
      <input inputmode="decimal" data-f="a" data-i="${i}" data-j="${j}" value="${esc(s.a)}" placeholder="${h ? esc(h.a) : ''}">
      <input inputmode="${e.type === 'dt' ? 'decimal' : 'numeric'}" data-f="b" data-i="${i}" data-j="${j}" value="${esc(s.b)}" placeholder="${h ? esc(h.b) : ''}">
      <button class="chk" data-act="toggleSet" data-i="${i}" data-j="${j}">✓</button></div>`;
  }).join('')}</div>
  <button class="btn soft small block" data-act="addSet" data-i="${i}">+ Ajouter une série</button></div>`;
}

function weekStart(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
function weeksChart() {
  const now = weekStart(Date.now()), W = 7 * 864e5, c = Array(8).fill(0);
  for (const w of S.workouts) { const k = Math.round((now - weekStart(w.start)) / W); if (k >= 0 && k < 8) c[7 - k]++; }
  const mx = Math.max(1, ...c);
  return `<div class="card"><div class="muted small" style="margin:0">Séances par semaine (8 dernières)</div><div class="bars">${c.map(n => `<div class="bc"><span>${n || ''}</span><div class="b" style="height:${n / mx * 80}%"></div></div>`).join('')}</div></div>`;
}

function vHistory() {
  const ws = [...S.workouts].reverse();
  let month = '', out = '';
  for (const w of ws) {
    const m = new Date(w.start).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    if (m !== month) { month = m; out += `<div class="month">${m}</div>`; }
    const v = volume(w);
    out += `<div class="card" data-act="wOpen" data-id="${w.id}"><b>${esc(w.name)}</b>
      <div class="muted small">${fmtDate(w.start)} · ⏱ ${fmtDur(w.end - w.start)}${v ? ` · ${fmtN(v)} ${S.settings.unit}` : ''}</div>
      <div class="small" style="margin-top:8px">${w.items.map(it => `<div class="row"><span>${it.sets.length} × ${esc(ex(it.exId).name)}</span><span class="muted">${bestSetLabel(ex(it.exId), it.sets)}</span></div>`).join('')}</div></div>`;
  }
  return `<header class="top"><h1>Historique</h1><span class="muted small">${S.workouts.length} séance(s)</span></header><!--banner-->
  ${S.workouts.length ? weeksChart() + out : '<p class="empty">Aucun entraînement terminé pour l’instant.</p>'}`;
}

function exListHtml(q, act) {
  q = norm(q);
  const list = S.exercises.filter(e => !q || norm(e.name).includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  if (!list.length) return '<p class="empty">Aucun exercice trouvé.</p>';
  const by = {}; list.forEach(e => (by[CATS.includes(e.cat) ? e.cat : 'Autre'] ||= []).push(e));
  return CATS.filter(c => by[c]).map(c => `<div class="cat">${c}</div>` + by[c].map(e => { const n = countEx(e.id);
    return `<button class="li" data-act="${act}" data-id="${e.id}"><span>${esc(e.name)}</span><span class="muted small">${n ? n + '×' : ''}</span></button>`; }).join('')).join('');
}

function vExercises() {
  return `<header class="top"><h1>Exercices</h1><button class="link" data-act="newEx">+ Nouveau</button></header><!--banner-->
  <input class="search" data-f="exq" placeholder="Rechercher un exercice…" value="${esc(exQuery)}" autocomplete="off">
  <div id="exList">${exListHtml(exQuery, 'exInfo')}</div>`;
}

function vSettings() {
  const st = S.settings;
  const rests = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];
  return `<header class="top"><h1>Réglages</h1></header><!--banner-->
  <div class="card">
    <label class="fl">Unité de poids<select data-f="unit"><option value="kg" ${st.unit === 'kg' ? 'selected' : ''}>kg</option><option value="lb" ${st.unit === 'lb' ? 'selected' : ''}>lb</option></select></label>
    <label class="fl">Minuteur de repos après chaque série<select data-f="rest">${rests.map(r => `<option value="${r}" ${st.rest === r ? 'selected' : ''}>${r ? fmtClock(r) : 'Désactivé'}</option>`).join('')}</select></label>
  </div>
  <div class="sec"><h2>Sauvegarde</h2></div>
  <div class="card"><div class="muted small" style="margin:0 0 8px">Tes données sont stockées uniquement sur cet appareil. Exporte régulièrement une sauvegarde (iCloud Drive / Fichiers).</div>
    <button class="btn soft block" data-act="export">⬇︎ Exporter mes données (JSON)</button>
    <button class="btn ghost block" data-act="import">⬆︎ Importer une sauvegarde</button>
  </div>
  <div class="card small muted">${S.workouts.length} séance(s) · ${S.exercises.length} exercices · ${S.templates.length} modèle(s)</div>
  <button class="btn danger block" data-act="reset">Tout effacer</button>
  <p class="muted small" style="text-align:center">MyTrainingTracking · v1.0</p>`;
}

/* ---------- Feuilles spécifiques ---------- */
function pickEx(cb) {
  pickCb = cb;
  openSheet(sheetHead('Choisir un exercice') + `<input class="search" data-f="pickq" placeholder="Rechercher…" autocomplete="off">
  <button class="link" data-act="newEx" data-pick="1">+ Créer un exercice</button><div id="pickList">${exListHtml('', 'pick')}</div>`);
}

function exForm(id, cb) {
  exFormCb = cb;
  const e = id ? ex(id) : { name: '', cat: 'Autre', type: 'wr' };
  openSheet(sheetHead(id ? 'Modifier l’exercice' : 'Nouvel exercice', `<button class="link" data-act="closeSheet">Annuler</button>`, `<button class="link b" data-act="exSave" data-id="${id || ''}">OK</button>`) + `
  <label class="fl">Nom<input id="fName" value="${esc(e.name)}" autocomplete="off"></label>
  <label class="fl">Catégorie<select id="fCat">${CATS.map(c => `<option ${c === e.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
  <label class="fl">Type<select id="fType"><option value="wr" ${e.type === 'wr' ? 'selected' : ''}>Poids × répétitions</option><option value="dt" ${e.type === 'dt' ? 'selected' : ''}>Distance (km) × durée (min)</option></select></label>`);
}

function chart(pts, unit) {
  if (pts.length < 2) return '<p class="muted small">Le graphique de progression apparaîtra après 2 séances.</p>';
  const W = 320, H = 140, p = 22, vs = pts.map(q => q.v), mn = Math.min(...vs), mx = Math.max(...vs), r = mx - mn || 1;
  const x = i => p + (W - 2 * p) * i / (pts.length - 1), y = v => H - p - (H - 2 * p - 10) * (v - mn) / r;
  const d = pts.map((q, i) => `${x(i).toFixed(1)},${y(q.v).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart"><line x1="${p}" x2="${W - p}" y1="${H - p}" y2="${H - p}" class="ax"/>
  <polyline points="${d}" class="ln"/>${pts.map((q, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(q.v).toFixed(1)}" r="3" class="dt"/>`).join('')}
  <text x="${p}" y="16" class="tx">max ${fmtN(mx)} ${unit}</text><text x="${W - p}" y="${H - 6}" text-anchor="end" class="tx">${pts.length} séances</text></svg>`;
}

function exInfo(id) {
  const e = ex(id), hist = [];
  for (const w of S.workouts) { const it = w.items.find(x => x.exId === id); if (it) hist.push({ w, it }); }
  const pts = hist.map(h => ({ t: h.w.start, v: Math.max(0, ...h.it.sets.map(s => metric(e, s))) })).filter(q => q.v > 0);
  const allSets = hist.flatMap(h => h.it.sets);
  const u = S.settings.unit;
  const stats = e.type === 'dt'
    ? [['Séances', hist.length], ['Distance max', fmtN(Math.max(0, ...allSets.map(s => num(s.a)))) + ' km'], ['Total km', fmtN(allSets.reduce((a, s) => a + num(s.a), 0))]]
    : [['1RM estimé', fmtN(Math.max(0, ...allSets.map(s => metric(e, s)))) + ' ' + u], ['Charge max', fmtN(Math.max(0, ...allSets.map(s => num(s.a)))) + ' ' + u], ['Séries', allSets.length]];
  openSheet(sheetHead(esc(e.name)) + `<div class="muted small">${esc(e.cat)}${e.type === 'dt' ? ' · distance/durée' : ''}</div>
  <div class="stats">${stats.map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('')}</div>
  <div class="muted small">${e.type === 'dt' ? 'Distance max par séance' : 'Meilleur 1RM estimé par séance'}</div>
  ${chart(pts, e.type === 'dt' ? 'km' : u)}
  <div class="sec" style="margin-top:14px"><h2>Historique</h2></div>
  ${hist.length ? hist.slice(-15).reverse().map(h => `<div class="card" style="background:var(--card2)"><div class="muted small" style="margin:0 0 4px">${fmtDate(h.w.start)}</div>
    ${h.it.sets.map((s, j) => `<div class="hset"><span class="n">${j + 1}</span><span>${e.type === 'dt' ? `${fmtN(num(s.a))} km · ${fmtN(num(s.b))} min` : `${fmtN(num(s.a))} ${u} × ${fmtN(num(s.b))}`}</span></div>`).join('')}</div>`).join('')
    : '<p class="empty">Jamais réalisé.</p>'}
  <button class="btn ghost block" data-act="exEdit" data-id="${id}">Modifier</button>
  <button class="btn danger block" data-act="exDelete" data-id="${id}">Supprimer l’exercice</button>`);
}

function workoutSheet(w, title = '') {
  const v = volume(w), sets = w.items.reduce((n, it) => n + it.sets.length, 0);
  return sheetHead(title || esc(w.name)) + `<div class="muted small">${fmtDate(w.start)}</div>
  <div class="stats"><div class="stat"><b>${fmtDur(w.end - w.start)}</b><span>Durée</span></div><div class="stat"><b>${fmtN(v)}</b><span>Volume (${S.settings.unit})</span></div><div class="stat"><b>${sets}</b><span>Séries</span></div></div>
  ${w.items.map(it => { const e = ex(it.exId); return `<div class="card" style="background:var(--card2)"><b>${esc(e.name)}</b>
    ${it.sets.map((s, j) => `<div class="hset"><span class="n">${j + 1}</span><span>${e.type === 'dt' ? `${fmtN(num(s.a))} km · ${fmtN(num(s.b))} min` : `${fmtN(num(s.a))} ${S.settings.unit} × ${fmtN(num(s.b))}`}</span>${e.type === 'wr' && metric(e, s) ? `<span class="muted">· 1RM ≈ ${fmtN(metric(e, s))}</span>` : ''}</div>`).join('')}</div>`; }).join('')}`;
}

function tplEditor() {
  const t = tplDraft;
  openSheet(sheetHead(t.id ? 'Modifier le modèle' : 'Nouveau modèle', `<button class="link" data-act="closeSheet">Annuler</button>`, `<button class="link b" data-act="tplSave">OK</button>`) + `
  <input class="wname" data-f="tplname" value="${esc(t.name)}" placeholder="Nom du modèle" autocomplete="off">
  ${t.items.map((it, i) => `<div class="tpl-it"><span>${esc(ex(it.exId).name)}</span><div class="stepper"><button data-act="tplSets" data-i="${i}" data-d="-1">−</button><b>${it.sets}</b><button data-act="tplSets" data-i="${i}" data-d="1">+</button></div><button class="icon danger" data-act="tplDel" data-i="${i}">✕</button></div>`).join('') || '<p class="empty">Ajoute des exercices à ce modèle.</p>'}
  <button class="btn soft block" data-act="tplAddEx">+ Ajouter un exercice</button>
  ${t.id ? '<button class="btn danger block" data-act="tplRemove">Supprimer le modèle</button>' : ''}`);
}

function startWorkout(name, items) {
  if (S.active) { toast('Un entraînement est déjà en cours'); tab = 'home'; closeSheet(); render(); return; }
  S.active = { id: uid(), name, start: Date.now(), restEnd: 0, restTotal: 0, items: items.map(it => ({ exId: it.exId, sets: Array.from({ length: Math.max(1, it.sets) }, blankSet) })) };
  save(); closeSheet(); tab = 'home'; render(); scrollTo(0, 0);
}

/* ---------- Actions ---------- */
const A = {
  closeSheet,
  startEmpty: () => startWorkout(defaultName(), []),
  newTpl: () => { tplDraft = { id: null, name: '', items: [] }; tplEditor(); },
  tplEdit: d => { const t = S.templates.find(x => x.id === d.id); tplDraft = JSON.parse(JSON.stringify(t)); tplEditor(); },
  tplOpen: d => {
    const t = S.templates.find(x => x.id === d.id);
    openSheet(sheetHead(esc(t.name)) + t.items.map(i => `<div class="li"><span>${esc(ex(i.exId).name)}</span><span class="muted">${i.sets} série(s)</span></div>`).join('') +
      `<button class="btn primary block" data-act="tplStart" data-id="${t.id}">Démarrer l’entraînement</button><button class="btn ghost block" data-act="tplEdit" data-id="${t.id}">Modifier</button>`);
  },
  tplStart: d => { const t = S.templates.find(x => x.id === d.id); startWorkout(t.name, t.items); },
  tplSets: d => { const it = tplDraft.items[+d.i]; it.sets = Math.max(1, Math.min(20, it.sets + +d.d)); tplEditor(); },
  tplDel: d => { tplDraft.items.splice(+d.i, 1); tplEditor(); },
  tplAddEx: () => pickEx(id => { tplDraft.items.push({ exId: id, sets: 3 }); tplEditor(); }),
  tplSave: () => {
    const t = tplDraft; t.name = t.name.trim() || 'Mon modèle';
    if (!t.items.length) return toast('Ajoute au moins un exercice');
    if (t.id) S.templates = S.templates.map(x => x.id === t.id ? t : x); else { t.id = uid(); S.templates.push(t); }
    tplDraft = null; save(); closeSheet(); render();
  },
  tplRemove: () => { if (!confirm('Supprimer ce modèle ?')) return; S.templates = S.templates.filter(x => x.id !== tplDraft.id); tplDraft = null; save(); closeSheet(); render(); },

  addEx: () => pickEx(id => { const p = prevSets(id); S.active.items.push({ exId: id, sets: Array.from({ length: p ? p.length : 1 }, blankSet) }); save(); render(); }),
  addSet: d => { S.active.items[+d.i].sets.push(blankSet()); save(); render(); },
  toggleSet: d => {
    unlockAudio();
    const i = +d.i, j = +d.j, it = S.active.items[i], s = it.sets[j], e = ex(it.exId);
    if (!s.done) {
      const h = ph(it, j, prevSets(it.exId));
      if (s.a === '' && h) s.a = h.a; if (s.b === '' && h) s.b = h.b;
      if (e.type === 'wr' ? s.b === '' : (s.a === '' && s.b === '')) { toast('Saisis les valeurs de la série'); return; }
      s.done = true;
      if (S.settings.rest > 0 && e.type === 'wr') { S.active.restEnd = Date.now() + S.settings.rest * 1000; S.active.restTotal = S.settings.rest; }
    } else s.done = false;
    save(); render();
  },
  setMenu: d => openSheet(sheetHead(`Série ${+d.j + 1}`) + `<button class="li danger" data-act="setDel" data-i="${d.i}" data-j="${d.j}">Supprimer la série</button>`),
  setDel: d => { const it = S.active.items[+d.i]; it.sets.splice(+d.j, 1); if (!it.sets.length) S.active.items.splice(+d.i, 1); save(); closeSheet(); render(); },
  exMenu: d => openSheet(sheetHead(esc(ex(S.active.items[+d.i].exId).name)) + `
    <button class="li" data-act="exMove" data-i="${d.i}" data-d="-1">↑ Monter</button>
    <button class="li" data-act="exMove" data-i="${d.i}" data-d="1">↓ Descendre</button>
    <button class="li" data-act="exReplace" data-i="${d.i}">⇄ Remplacer l’exercice</button>
    <button class="li danger" data-act="exRemove" data-i="${d.i}">Retirer de la séance</button>`),
  exMove: d => { const a = S.active.items, i = +d.i, k = i + +d.d; if (k >= 0 && k < a.length) [a[i], a[k]] = [a[k], a[i]]; save(); closeSheet(); render(); },
  exReplace: d => pickEx(id => { S.active.items[+d.i].exId = id; save(); render(); }),
  exRemove: d => { S.active.items.splice(+d.i, 1); save(); closeSheet(); render(); },
  cancelW: () => { if (confirm('Annuler cet entraînement ? Les données de la séance seront perdues.')) { S.active = null; save(); render(); } },
  finishW: () => {
    const w = S.active;
    const items = w.items.map(it => ({ exId: it.exId, sets: it.sets.filter(s => s.done).map(s => ({ a: s.a, b: s.b, done: true })) })).filter(it => it.sets.length);
    if (!items.length) { if (confirm('Aucune série validée. Abandonner cet entraînement ?')) { S.active = null; save(); render(); } return; }
    const undone = w.items.reduce((n, it) => n + it.sets.filter(s => !s.done).length, 0);
    if (!confirm(undone ? `Terminer ? ${undone} série(s) non validée(s) seront ignorées.` : 'Terminer l’entraînement ?')) return;
    const prs = items.filter(it => { const e = ex(it.exId), before = bestOf(it.exId, S.workouts); return before > 0 && Math.max(...it.sets.map(s => metric(e, s))) > before; });
    const done = { id: w.id, name: w.name.trim() || 'Entraînement', start: w.start, end: Date.now(), items };
    S.workouts.push(done); S.workouts.sort((a, b) => a.start - b.start); S.active = null; save();
    tab = 'history'; render(); scrollTo(0, 0);
    openSheet(workoutSheet(done, 'Bravo ! 💪') + (prs.length ? `<div class="card pr" style="background:var(--card2)"><b>🏆 Nouveaux records</b>${prs.map(it => `<div>${esc(ex(it.exId).name)}</div>`).join('')}</div>` : ''));
  },
  restAdj: d => { if (!S.active) return; S.active.restEnd += +d.d * 1000; S.active.restTotal = Math.max(1, S.active.restTotal + +d.d); save(); tick(); },
  restSkip: () => { if (S.active) { S.active.restEnd = 0; save(); } tick(); },

  wOpen: d => { const w = S.workouts.find(x => x.id === d.id); openSheet(workoutSheet(w) + `
    <button class="btn primary block" data-act="wRedo" data-id="${w.id}">Refaire cette séance</button>
    <button class="btn soft block" data-act="wTpl" data-id="${w.id}">Enregistrer comme modèle</button>
    <button class="btn danger block" data-act="wDel" data-id="${w.id}">Supprimer la séance</button>`); },
  wRedo: d => { const w = S.workouts.find(x => x.id === d.id); startWorkout(w.name, w.items.map(it => ({ exId: it.exId, sets: it.sets.length }))); },
  wTpl: d => { const w = S.workouts.find(x => x.id === d.id); tplDraft = { id: null, name: w.name, items: w.items.map(it => ({ exId: it.exId, sets: it.sets.length })) }; tplEditor(); },
  wDel: d => { if (!confirm('Supprimer définitivement cette séance ?')) return; S.workouts = S.workouts.filter(x => x.id !== d.id); save(); closeSheet(); render(); },

  exInfo: d => exInfo(d.id),
  pick: d => { const cb = pickCb; pickCb = null; closeSheet(); if (cb) cb(d.id); },
  newEx: d => exForm(null, d.pick ? pickCb : null),
  exEdit: d => exForm(d.id, null),
  exSave: d => {
    const name = $('#fName').value.trim(); if (!name) return toast('Nom requis');
    const data = { name, cat: $('#fCat').value, type: $('#fType').value };
    let id = d.id;
    if (id) Object.assign(S.exercises.find(e => e.id === id), data); else { id = uid(); S.exercises.push({ id, ...data, custom: true }); }
    save(); const cb = exFormCb; exFormCb = null; closeSheet();
    if (cb) cb(id); else render();
  },
  exDelete: d => {
    const n = countEx(d.id);
    if (n) return toast(`Utilisé dans ${n} séance(s) : impossible de supprimer`);
    if (!confirm('Supprimer cet exercice ?')) return;
    S.exercises = S.exercises.filter(e => e.id !== d.id);
    S.templates.forEach(t => t.items = t.items.filter(i => i.exId !== d.id));
    save(); closeSheet(); render();
  },

  export: () => {
    const name = `MyTrainingTracking-${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: name }).catch(() => {});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  },
  import: () => $('#importFile').click(),
  reset: () => { if (confirm('Effacer TOUTES les données ?') && confirm('Vraiment ? Cette action est irréversible.')) { S = fresh(); save(); render(); toast('Données effacées'); } }
};

/* ---------- Évènements ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-act]'); if (!t) return;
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
  if (t.id === 'importFile' && t.files[0]) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!Array.isArray(d.exercises) || !Array.isArray(d.workouts)) throw 0;
        if (!confirm(`Importer ${d.workouts.length} séance(s) ? Les données actuelles seront remplacées.`)) return;
        S = Object.assign(fresh(), d); save(); render(); toast('Import réussi');
      } catch (err) { toast('Fichier invalide'); }
      t.value = '';
    };
    r.readAsText(t.files[0]);
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.set input')) e.target.blur(); });

/* ---------- Minuteurs ---------- */
function tick() {
  if (S.active) { const c = fmtClock((Date.now() - S.active.start) / 1000); const a = $('#elapsed'), b = $('#elapsed2'); if (a) a.textContent = c; if (b) b.textContent = c; }
  const bar = $('#restBar'), left = S.active && S.active.restEnd ? (S.active.restEnd - Date.now()) / 1000 : 0;
  if (left > 0) {
    if (bar.hidden) { bar.hidden = false; bar.innerHTML = `<button data-act="restAdj" data-d="-15">−15</button><div class="rt"><div id="restFill"></div><span id="restTime"></span></div><button data-act="restAdj" data-d="15">+15</button><button data-act="restSkip">Passer</button>`; }
    $('#restTime').textContent = fmtClock(left);
    $('#restFill').style.width = Math.min(100, left / S.active.restTotal * 100) + '%';
  } else if (!bar.hidden) {
    bar.hidden = true;
    if (S.active && S.active.restEnd) { S.active.restEnd = 0; save(); beep(); toast('Repos terminé 💪'); }
  }
  document.body.classList.toggle('resting', left > 0);
}
setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

/* ---------- Démarrage ---------- */
render();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
