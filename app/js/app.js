/*
 * Journal Tracker — main application script.
 * Plain JavaScript, no build step. Data lives in IndexedDB on this device
 * (with a localStorage fallback). AI features are optional and use the
 * user's own API key, sent only to the provider they configure.
 */
(function () {
  'use strict';

  // ---------- constants & helpers ----------
  const PRESETS = window.JT_PRESETS || [];
  const AFF = window.JT_AFFIRMATIONS || ['Today I do the next right thing.'];
  const COLORS = ['blue', 'green', 'coral', 'purple', 'teal', 'gold'];
  const FIELDS = ['highlights', 'notes', 'better', 'grateful', 'thoughts'];
  const VIEWS = ['today', 'insights', 'coach', 'customize'];
  const DEFAULT_MODELS = { anthropic: 'claude-sonnet-5-5', openai: '', compatible: '' };
  const IS_TAURI = !!(window.__TAURI_INTERNALS__ || window.__TAURI__);

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  const today = () => ymd(new Date());
  const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const P = (x) => Math.round(x * 100) + '%';
  const newId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const blank = (d) => ({ date: d, acts: {}, highlights: '', notes: '', better: '', grateful: '', thoughts: '', affirmation: '', doodle: '' });

  // ---------- storage (IndexedDB key/value, localStorage fallback) ----------
  const KV = (() => {
    let mode = 'idb', dbp = null;
    const open = () => new Promise((res, rej) => {
      if (!('indexedDB' in window)) return rej(new Error('no indexedDB'));
      const r = indexedDB.open('journal-tracker', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = (m, fn) => dbp.then((db) => new Promise((res, rej) => {
      const t = db.transaction('kv', m); const out = fn(t.objectStore('kv'));
      t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    }));
    async function all() {
      try {
        dbp = open(); await dbp;
        return await dbp.then((db) => new Promise((res, rej) => {
          const out = {}; const c = db.transaction('kv').objectStore('kv').openCursor();
          c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else res(out); };
          c.onerror = () => rej(c.error);
        }));
      } catch (e) {
        mode = 'ls'; const out = {};
        try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('jt:')) { try { out[k.slice(3)] = JSON.parse(localStorage.getItem(k)); } catch (_) { /* skip */ } } } } catch (_) { mode = 'none'; }
        return out;
      }
    }
    async function set(k, v) {
      if (mode === 'idb') return tx('readwrite', (s) => s.put(v, k));
      if (mode === 'ls') return localStorage.setItem('jt:' + k, JSON.stringify(v));
      throw new Error('storage unavailable');
    }
    async function del(k) {
      if (mode === 'idb') return tx('readwrite', (s) => s.delete(k));
      if (mode === 'ls') return localStorage.removeItem('jt:' + k);
    }
    async function clear() {
      if (mode === 'idb') return tx('readwrite', (s) => s.clear());
      if (mode === 'ls') Object.keys(localStorage).filter((k) => k.startsWith('jt:')).forEach((k) => localStorage.removeItem(k));
    }
    return { all, set, del, clear, get mode() { return mode; } };
  })();

  // ---------- state ----------
  let CATS = clone(PRESETS[0].cats), ACTS = [];
  let days = {}, mySets = [], aiCfg = { provider: '', model: '', key: '', baseUrl: '', auto: true };
  let date = today(), cur = blank(date), ready = false, timer = null, chain = Promise.resolve(), autoAff = {};
  let draft = clone(CATS), edDirty = false;

  const stepFor = (t) => (t >= 45 ? 15 : 5);
  function rebuild() { ACTS = CATS.flatMap((c) => c.items.map((a) => ({ ...a, cat: c.id, color: c.color, step: stepFor(a.t) }))); }
  rebuild();
  function cleanCats(raw) {
    if (!Array.isArray(raw)) return null;
    const seen = new Set();
    const out = raw.filter((c) => c && typeof c.id === 'string' && !seen.has(c.id) && seen.add(c.id)).map((c) => ({
      id: c.id, name: String(c.name || 'Untitled').slice(0, 60), color: COLORS.includes(c.color) ? c.color : 'blue',
      items: (Array.isArray(c.items) ? c.items : []).filter((a) => a && typeof a.id === 'string' && !seen.has(a.id) && seen.add(a.id))
        .map((a) => ({ id: a.id, name: String(a.name || 'Untitled').slice(0, 60), t: Math.max(1, Math.min(600, parseInt(a.t, 10) || 15)) }))
    }));
    return out.length ? out : null;
  }
  function cleanDay(x) {
    if (!x || !isDate(x.date)) return null;
    const d = blank(x.date);
    if (x.acts && typeof x.acts === 'object') for (const [k, v] of Object.entries(x.acts)) { const n = parseInt(v, 10); if (n > 0) d.acts[String(k)] = Math.min(600, n); }
    for (const f of [...FIELDS, 'affirmation']) d[f] = typeof x[f] === 'string' ? x[f].slice(0, 20000) : '';
    d.doodle = typeof x.doodle === 'string' && x.doodle.startsWith('data:image/png') ? x.doodle : '';
    d.updated = Number(x.updated) || 0;
    return d;
  }

  const load = (d) => (days[d] ? { ...blank(d), ...clone(days[d]) } : blank(d));
  const pct = (a, day) => Math.min(1, ((day.acts || {})[a.id] || 0) / a.t);
  const catScore = (c, day) => { const it = ACTS.filter((a) => a.cat === c.id); return it.length ? it.reduce((s, a) => s + pct(a, day), 0) / it.length : 0; };
  const dayScore = (day) => { const cs = CATS.filter((c) => c.items.length); return cs.length ? cs.reduce((s, c) => s + catScore(c, day), 0) / cs.length : 0; };
  const logged = (day) => !!day && Object.values(day.acts || {}).some((v) => v > 0);

  // ---------- Today view ----------
  const subFor = (c) => {
    if (!c.items.length) return 'No activities yet: add some on the Customize page';
    const ts = [...new Set(c.items.map((a) => a.t))];
    return ts.length === 1 ? `${ts[0]} min each` : `${c.items.reduce((s, a) => s + a.t, 0)} min in total`;
  };
  function renderCats() {
    $('#cats').innerHTML = CATS.map((c) => `<div class="cat" style="--c:var(--${c.color})"><div class="cathead"><h2>${esc(c.name)}</h2><span class="cpct" data-cp="${esc(c.id)}">0%</span></div><p class="sub">${esc(subFor(c))}</p>${c.items.map((a) => `<div class="row" data-id="${esc(a.id)}"><button type="button" class="chk" data-done="1" aria-label="Mark ${esc(a.name)} done"></button><div class="rn"><span>${esc(a.name)}</span><small>target ${a.t} min</small><i class="bar"><b></b></i></div><div class="stepper"><button type="button" data-step="-1" aria-label="Less time">−</button><input class="min" type="number" inputmode="numeric" min="0" max="600" aria-label="${esc(a.name)} minutes"><button type="button" data-step="1" aria-label="More time">+</button></div></div>`).join('')}</div>`).join('');
  }
  const rowOf = (id) => [...document.querySelectorAll('#cats .row')].find((r) => r.dataset.id === id);
  function paint() {
    for (const a of ACTS) {
      const row = rowOf(a.id); if (!row) continue;
      const m = cur.acts[a.id] || 0, inp = row.querySelector('input');
      if (document.activeElement !== inp) inp.value = m || '';
      row.querySelector('.bar b').style.width = P(pct(a, cur));
      row.classList.toggle('done', m >= a.t);
    }
    document.querySelectorAll('[data-cp]').forEach((el) => { const c = CATS.find((x) => x.id === el.dataset.cp); if (c) el.textContent = P(catScore(c, cur)); });
    const s = dayScore(cur);
    $('#scoreTxt').textContent = P(s);
    $('#ring').setAttribute('stroke-dasharray', `${(s * 113.1).toFixed(1)} 113.1`);
  }
  function renderDay() {
    $('#date').value = date; const t = today();
    $('#dayName').textContent = date === t ? 'Today' : date === addDays(t, -1) ? 'Yesterday' : parse(date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
    for (const f of FIELDS) { const el = document.querySelector(`[data-f="${f}"]`); if (document.activeElement !== el) el.value = cur[f] || ''; }
    $('#affText').textContent = cur.affirmation || (ready ? 'Tap “New affirmation” to draw today’s.' : 'Loading your journal…');
    drawPad(); paint();
  }
  function touch() { if (!ready) return; $('#saved').textContent = 'Saving…'; clearTimeout(timer); timer = setTimeout(flush, 600); paint(); }
  function flush() {
    clearTimeout(timer); timer = null;
    const d = cur.date, obj = { ...clone(cur), updated: Date.now() };
    days[d] = obj;
    chain = chain.then(() => KV.set('day:' + d, obj)).then(
      () => { if (!timer) $('#saved').textContent = 'Saved at ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); },
      (e) => { $('#saved').textContent = 'Not saved: ' + ((e && e.message) || 'storage error') + '. Download a backup from Customize → Your data.'; });
  }
  function go(d) { if (timer) flush(); date = d; cur = load(d); renderDay(); maybeAuto(); }

  $('#cats').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const row = b.closest('.row'), a = ACTS.find((x) => x.id === row.dataset.id); if (!a) return;
    const m = cur.acts[a.id] || 0;
    if (b.dataset.done) cur.acts[a.id] = m >= a.t ? 0 : a.t;
    else cur.acts[a.id] = Math.max(0, Math.min(600, m + a.step * Number(b.dataset.step)));
    touch();
  });
  $('#cats').addEventListener('input', (e) => { const row = e.target.closest('.row'); if (!row) return; cur.acts[row.dataset.id] = Math.max(0, Math.min(600, parseInt(e.target.value, 10) || 0)); touch(); });
  document.querySelectorAll('[data-f]').forEach((el) => el.addEventListener('input', () => { cur[el.dataset.f] = el.value; touch(); }));
  $('#prev').onclick = () => go(addDays(date, -1));
  $('#next').onclick = () => go(addDays(date, 1));
  $('#goToday').onclick = () => go(today());
  $('#date').onchange = (e) => { if (isDate(e.target.value)) go(e.target.value); };
  addEventListener('beforeunload', () => { if (timer) flush(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); });

  // doodle pad
  const pad = $('#pad'), ctx = pad.getContext('2d'); let drawing = false, last = null;
  function drawPad() {
    ctx.clearRect(0, 0, pad.width, pad.height);
    if (cur.doodle) { const im = new Image(), d = cur.date; im.onload = () => { if (cur.date === d) ctx.drawImage(im, 0, 0); }; im.src = cur.doodle; }
  }
  const pt = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
  pad.addEventListener('pointerdown', (e) => { if (!ready) return; drawing = true; last = pt(e); pad.setPointerCapture(e.pointerId); });
  pad.addEventListener('pointermove', (e) => {
    if (!drawing) return; const p = pt(e);
    ctx.strokeStyle = '#1b2a52'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); last = p;
  });
  const endDraw = () => { if (!drawing) return; drawing = false; cur.doodle = pad.toDataURL('image/png'); touch(); };
  pad.addEventListener('pointerup', endDraw); pad.addEventListener('pointercancel', endDraw);
  $('#clearPad').onclick = () => { cur.doodle = ''; drawPad(); touch(); };

  // ---------- AI (bring your own key) ----------
  const aiReady = () => !!(aiCfg.provider && aiCfg.model && (aiCfg.key || aiCfg.provider === 'compatible') && (aiCfg.provider !== 'compatible' || /^https?:\/\//.test(aiCfg.baseUrl)));
  async function askAI(prompt, cfg) {
    const c = cfg || aiCfg; let res, j;
    try {
      if (c.provider === 'anthropic') {
        res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
          body: JSON.stringify({ model: c.model, max_tokens: 1024, messages: [{ role: 'user', content: prompt }] })
        });
      } else {
        const base = (c.provider === 'openai' ? 'https://api.openai.com/v1' : c.baseUrl).replace(/\/+$/, '');
        const headers = { 'content-type': 'application/json' }; if (c.key) headers.authorization = 'Bearer ' + c.key;
        res = await fetch(base + '/chat/completions', { method: 'POST', headers, body: JSON.stringify({ model: c.model, messages: [{ role: 'user', content: prompt }] }) });
      }
    } catch (e) { throw new Error('Could not reach the AI provider (network or CORS). Check the base URL and your connection.'); }
    try { j = await res.json(); } catch (e) { j = null; }
    if (!res.ok) throw new Error((j && j.error && (j.error.message || j.error.type)) || ('HTTP ' + res.status));
    const text = c.provider === 'anthropic'
      ? (j.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('')
      : ((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '');
    if (!text.trim()) throw new Error('The AI returned an empty answer.');
    return text.trim();
  }

  // affirmation
  const fallbackAff = (random) => {
    const used = new Set(Object.values(days).map((d) => d.affirmation));
    const pool = AFF.filter((a) => !used.has(a)); const list = pool.length ? pool : AFF;
    const i = random ? Math.floor(Math.random() * list.length) : Math.floor(parse(date) / 864e5) % list.length;
    return list[i];
  };
  async function newAff(random) {
    if (!ready) return; const d = cur.date; let text = '';
    if (aiReady()) {
      $('#affText').textContent = 'Writing an affirmation for you…';
      const prev = Object.values(days).filter((x) => x.date !== d).sort((a, b) => (a.date < b.date ? 1 : -1)).map((x) => x.affirmation).filter(Boolean).slice(0, 20);
      const focus = CATS.map((c) => `${c.name} (${c.items.map((a) => a.name).join(', ')})`).join('; ');
      try {
        text = (await askAI(`Write one fresh, powerful daily affirmation for ${parse(d).toDateString()}. It is for someone whose daily focus areas are: ${focus}. First person, present tense, at most 25 words, original (not a famous quote), warm and energising. Do not repeat or closely paraphrase any of these earlier ones: ${prev.join(' | ') || 'none'}. Reply with the affirmation only, without quotation marks.`))
          .replace(/^["“']+|["”']+$/g, '');
      } catch (e) { $('#saved').textContent = 'AI affirmation failed (' + e.message + '); using a built-in one.'; }
    }
    if (!text) text = fallbackAff(random);
    if (cur.date !== d) return;
    cur.affirmation = text; $('#affText').textContent = text; touch();
  }
  $('#affNew').onclick = () => newAff(true);
  function maybeAuto() {
    if (!ready || date !== today() || cur.affirmation || autoAff[date]) return;
    autoAff[date] = 1;
    if (aiReady() && aiCfg.auto) newAff(false);
    else { cur.affirmation = fallbackAff(false); $('#affText').textContent = cur.affirmation; touch(); }
  }

  // ---------- Insights ----------
  function renderInsights() {
    const t = today(), last = (n) => Array.from({ length: n }, (_, i) => addDays(t, i - n + 1));
    const d30 = last(30), d28 = last(28), d14 = last(14), d7 = last(7), get = (d) => days[d] || blank(d);
    let streak = 0;
    for (let d = dayScore(get(t)) >= 0.5 ? t : addDays(t, -1); dayScore(get(d)) >= 0.5 && streak < 3650; d = addDays(d, -1)) streak++;
    const avg7 = d7.reduce((s, d) => s + dayScore(get(d)), 0) / 7;
    const mins7 = d7.reduce((s, d) => s + Object.values(get(d).acts || {}).reduce((x, v) => x + v, 0), 0) / 60;
    const nLogged = Object.values(days).filter(logged).length;
    $('#tiles').innerHTML = [[streak + ' day' + (streak === 1 ? '' : 's'), 'Streak at 50%+ day score'], [P(avg7), 'Average day score, 7 days'], [mins7.toFixed(1) + ' h', 'Hours logged, 7 days'], [nLogged, 'Days logged in total']]
      .map(([b, s]) => `<div class="tile"><b>${esc(b)}</b><span>${s}</span></div>`).join('');
    $('#trend').innerHTML = d30.map((d) => { const s = dayScore(get(d)); return `<i class="${s ? '' : 'zero'}" style="height:${Math.max(1.5, s * 100)}%" title="${d}: ${P(s)}"></i>`; }).join('');
    const fmt = (d) => parse(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    $('#axis').innerHTML = `<span>${esc(fmt(d30[0]))}</span><span>today</span>`;
    $('#heat').innerHTML = ACTS.map((a) => `<span class="n" title="${esc(a.name)}">${esc(a.name)}</span>` + d28.map((d) => {
      const p = pct(a, get(d));
      return `<i title="${esc(a.name)}, ${d}: ${(get(d).acts || {})[a.id] || 0} min" style="--c:var(--${a.color})"><b style="opacity:${p ? (0.25 + 0.75 * p).toFixed(2) : 0}"></b></i>`;
    }).join('')).join('');
    const rate = ACTS.map((a) => ({ a, r: d14.reduce((s, d) => s + pct(a, get(d)), 0) / 14 })).sort((x, y) => y.r - x.r);
    const li = (x) => `<li>${esc(x.a.name)}<small class="empty">${esc((CATS.find((c) => c.id === x.a.cat) || {}).name || '')}</small><span>${P(x.r)}</span></li>`;
    const any = d14.some((d) => logged(days[d]));
    $('#working').innerHTML = any ? rate.slice(0, 4).map(li).join('') : '<li class="empty">Log a few days to see what’s working.</li>';
    $('#attention').innerHTML = any ? rate.slice(-4).reverse().map(li).join('') : '<li class="empty">Nothing yet.</li>';
    const best = d30.filter((d) => logged(days[d])).map((d) => ({ d, s: dayScore(get(d)) })).sort((a, b) => b.s - a.s).slice(0, 3);
    const ul = $('#bestDays'); ul.innerHTML = best.length ? '' : '<li class="empty">Your strongest days will show here with their highlights.</li>';
    for (const b of best) {
      const l = document.createElement('li'), w = document.createElement('div'), h = document.createElement('strong'), p = document.createElement('p'), sp = document.createElement('span');
      h.textContent = parse(b.d).toDateString(); p.textContent = (get(b.d).highlights || 'No highlights written.').slice(0, 220); sp.textContent = P(b.s);
      w.append(h, p); l.append(w, sp); ul.append(l);
    }
  }

  // ---------- Coach ----------
  function summary(n) {
    const t = today(), out = [], cut = (s) => (s || '').replace(/\s+/g, ' ').slice(0, 200);
    for (let i = n - 1; i >= 0; i--) {
      const d = addDays(t, -i), x = days[d]; if (!x) continue;
      const acts = ACTS.map((a) => `${a.name} ${(x.acts || {})[a.id] || 0}/${a.t}`).join(', ');
      out.push(`${d} (${parse(d).toLocaleDateString('en', { weekday: 'short' })}) day score ${P(dayScore(x))} | ${CATS.map((c) => `${c.name} ${P(catScore(c, x))}`).join(', ')} | minutes logged/target: ${acts} | highlights: ${cut(x.highlights)} | learned: ${cut(x.notes)} | could be better: ${cut(x.better)} | grateful: ${cut(x.grateful)}`);
    }
    return out.length ? out.join('\n') : '(no entries yet)';
  }
  const STYLE = 'Plain text only: short headings on their own line, hyphen bullets, no markdown symbols like ** or #. Be specific, cite my own days and numbers, warm but direct.';
  const targets = () => CATS.map((c) => `${c.name}: ${c.items.map((a) => a.name + ' ' + a.t + ' min').join(', ')}`).join('; ');
  const ASKS = {
    stuck: () => `Today is ${parse(today()).toDateString()} and I feel stuck. Using my journal below, tell me: what worked on my strongest days (which activities came first, what conditions); one small "start here" action for the next 30 minutes; a realistic plan for the rest of today across ${CATS.map((c) => c.name).join(', ')}; and one line of encouragement. Under 230 words. ${STYLE}\n\nDAILY TARGETS: ${targets()}\n\nJOURNAL (last 30 days):\n${summary(30)}`,
    week: () => `Review my last 7 days of journaling. Cover: progress per category against targets; consistency and streaks; what improved and what slipped; patterns in my "could be better" answers; the best things that worked; and my top 3 changes for next week. Under 320 words. ${STYLE}\n\nDAILY TARGETS: ${targets()}\n\nJOURNAL:\n${summary(7)}`,
    month: () => `Review my last 30 days of journaling. Cover: overall trend; strongest and weakest activities; day-of-week patterns; recurring themes in what I learned and what could be better; what consistently works for me; and a focused plan for the next 2 weeks. Under 380 words. ${STYLE}\n\nDAILY TARGETS: ${targets()}\n\nJOURNAL:\n${summary(30)}`
  };
  let coachBusy = false;
  async function coach(prompt) {
    const out = $('#coachOut');
    if (!aiReady()) { out.textContent = 'Set up an AI provider first: Customize → AI assistant.'; return; }
    if (coachBusy) return; coachBusy = true; out.textContent = 'Reading your journal…';
    try { out.textContent = await askAI(prompt); } catch (e) { out.textContent = 'Couldn’t get an answer: ' + e.message; } finally { coachBusy = false; }
  }
  $('#coachBtns').onclick = (e) => { const b = e.target.closest('[data-q]'); if (b) coach(ASKS[b.dataset.q]()); };
  $('#askForm').onsubmit = (e) => { e.preventDefault(); const q = $('#askIn').value.trim(); if (q) coach(`Answer my question using my journal. Question: ${q}\nUnder 250 words. ${STYLE}\n\nDAILY TARGETS: ${targets()}\n\nJOURNAL (last 30 days):\n${summary(30)}`); };
  function renderCoach() {
    const on = aiReady();
    $('#coachUi').hidden = !on;
    $('#coachIntro').textContent = on ? 'Your AI coach reads your recent entries and answers from your own data.' : 'The Coach needs an AI provider. Add your own API key under Customize → AI assistant (Anthropic, OpenAI, or any OpenAI-compatible service, including local models).';
  }

  // ---------- Customize: editor ----------
  function applyCats(c) { CATS = c; rebuild(); renderCats(); paint(); if (!$('#v-insights').hidden) renderInsights(); if (!edDirty) openEditor(); }
  function openEditor() { draft = clone(CATS); edDirty = false; drawEditor(); $('#edMsg').textContent = ''; }
  function drawEditor() {
    $('#editor').innerHTML = draft.map((c, ci) => `<div class="ed-cat" style="--c:var(--${c.color})">
      <div class="ed-head"><input data-ci="${ci}" data-k="name" value="${esc(c.name)}" maxlength="60" aria-label="Category name">
       <select data-ci="${ci}" data-k="color" aria-label="Category colour">${COLORS.map((k) => `<option value="${k}"${k === c.color ? ' selected' : ''}>${k[0].toUpperCase() + k.slice(1)}</option>`).join('')}</select>
       <button data-op="cup" data-ci="${ci}" aria-label="Move category up"${ci ? '' : ' disabled'}>↑</button><button data-op="cdown" data-ci="${ci}" aria-label="Move category down"${ci < draft.length - 1 ? '' : ' disabled'}>↓</button>
       <button data-op="cdel" data-ci="${ci}">Remove category</button></div>
      ${c.items.map((a, ai) => `<div class="ed-row"><input data-ci="${ci}" data-ai="${ai}" data-k="name" value="${esc(a.name)}" maxlength="60" aria-label="Activity name">
       <label>Target <input data-ci="${ci}" data-ai="${ai}" data-k="t" type="number" inputmode="numeric" min="1" max="600" value="${a.t}" aria-label="Target minutes"> min</label>
       <button data-op="up" data-ci="${ci}" data-ai="${ai}" aria-label="Move up"${ai ? '' : ' disabled'}>↑</button><button data-op="down" data-ci="${ci}" data-ai="${ai}" aria-label="Move down"${ai < c.items.length - 1 ? '' : ' disabled'}>↓</button>
       <button data-op="del" data-ci="${ci}" data-ai="${ai}" aria-label="Remove ${esc(a.name)}">✕</button></div>`).join('')}
      <div class="ed-row"><button data-op="add" data-ci="${ci}">+ Add activity</button></div></div>`).join('');
    $('#edSave').disabled = !(edDirty && ready);
  }
  const mark = () => { edDirty = true; $('#edSave').disabled = !ready; $('#edMsg').textContent = 'Unsaved changes'; };
  $('#editor').addEventListener('input', (e) => {
    const el = e.target, ci = +el.dataset.ci; if (isNaN(ci)) return;
    const k = el.dataset.k, tgt = el.dataset.ai !== undefined ? draft[ci].items[+el.dataset.ai] : draft[ci];
    if (k === 't') tgt.t = parseInt(el.value, 10) || 0; else tgt[k] = el.value;
    mark(); if (k === 'color') drawEditor();
  });
  $('#editor').addEventListener('click', (e) => {
    const b = e.target.closest('[data-op]'); if (!b) return;
    const ci = +b.dataset.ci, ai = +b.dataset.ai, c = draft[ci], sw = (arr, i, j) => { [arr[i], arr[j]] = [arr[j], arr[i]]; };
    switch (b.dataset.op) {
      case 'add': c.items.push({ id: newId('a'), name: 'New activity', t: 15 }); break;
      case 'del': c.items.splice(ai, 1); break;
      case 'up': sw(c.items, ai, ai - 1); break;
      case 'down': sw(c.items, ai, ai + 1); break;
      case 'cup': sw(draft, ci, ci - 1); break;
      case 'cdown': sw(draft, ci, ci + 1); break;
      case 'cdel': draft.splice(ci, 1); break;
    }
    mark(); drawEditor();
    if (b.dataset.op === 'add') { const ins = document.querySelectorAll(`#editor .ed-cat:nth-child(${ci + 1}) .ed-row input[data-k=name]`); const l = ins[ins.length - 1]; if (l) { l.focus(); l.select(); } }
  });
  $('#edAddCat').onclick = () => {
    draft.push({ id: newId('c'), name: 'New category', color: COLORS[draft.length % COLORS.length], items: [{ id: newId('a'), name: 'New activity', t: 15 }] });
    mark(); drawEditor(); const ins = document.querySelectorAll('#editor .ed-head input'); ins[ins.length - 1].focus(); ins[ins.length - 1].select();
  };
  $('#edCancel').onclick = () => { openEditor(); $('#edMsg').textContent = 'Changes discarded'; };
  $('#edSave').onclick = async () => {
    for (const c of draft) { c.name = c.name.trim(); c.items.forEach((a) => { a.name = a.name.trim(); }); }
    const items = draft.flatMap((c) => c.items);
    const bad = !draft.length ? 'Keep at least one category.' : draft.find((c) => !c.name) ? 'Every category needs a name.' : items.find((a) => !a.name) ? 'Every activity needs a name.' : items.find((a) => !(a.t >= 1 && a.t <= 600)) ? 'Targets must be between 1 and 600 minutes.' : '';
    if (bad) { $('#edMsg').textContent = bad; return; }
    const cats = cleanCats(draft); $('#edSave').disabled = true; $('#edMsg').textContent = 'Saving…';
    try { await KV.set('config', cats); edDirty = false; applyCats(cats); $('#edMsg').textContent = 'Saved. Your Today page is updated.'; }
    catch (e) { $('#edSave').disabled = false; $('#edMsg').textContent = 'Not saved: ' + e.message; }
  };

  // ---------- Customize: activity sets ----------
  function allSets() { return [...PRESETS.map((s) => ({ ...s, builtIn: true })), ...mySets]; }
  function renderSets() {
    const pick = $('#setPick'), keep = pick.value;
    pick.innerHTML = `<optgroup label="Built-in sets">${PRESETS.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</optgroup>` +
      (mySets.length ? `<optgroup label="My sets">${mySets.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</optgroup>` : '');
    if (allSets().some((s) => s.id === keep)) pick.value = keep;
    showSetDesc();
    $('#mySets').innerHTML = mySets.length ? mySets.map((s) => `<li><div><b>${esc(s.name)}</b><small>${s.cats.length} categories · ${s.cats.reduce((n, c) => n + c.items.length, 0)} activities</small></div><div class="actions"><button data-set-del="${esc(s.id)}" class="danger">Delete</button></div></li>`).join('') : '<li class="empty">Sets you save will appear here.</li>';
  }
  function showSetDesc() {
    const s = allSets().find((x) => x.id === $('#setPick').value);
    $('#setDesc').textContent = s ? (s.description || '') + ' ' + s.cats.map((c) => `${c.name}: ${c.items.map((a) => a.name).join(', ')}`).join(' · ') : '';
  }
  $('#setPick').onchange = showSetDesc;
  $('#setLoad').onclick = () => {
    const s = allSets().find((x) => x.id === $('#setPick').value); if (!s) return;
    draft = clone(s.cats); mark(); drawEditor(); $('#edMsg').textContent = `“${s.name}” loaded. Press Save changes to use it.`;
    $('#editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  $('#setSave').onclick = async () => {
    const name = $('#setName').value.trim(); if (!name) { $('#setMsg').textContent = 'Give your set a name first.'; return; }
    const set = { id: newId('set-'), name: name.slice(0, 60), description: 'My saved set.', cats: clone(CATS) };
    const next = [...mySets, set];
    try { await KV.set('sets', next); mySets = next; $('#setName').value = ''; $('#setMsg').textContent = 'Saved.'; renderSets(); }
    catch (e) { $('#setMsg').textContent = 'Not saved: ' + e.message; }
  };
  $('#mySets').onclick = async (e) => {
    const b = e.target.closest('[data-set-del]'); if (!b) return;
    if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Click again to delete'; return; }
    const next = mySets.filter((s) => s.id !== b.dataset.setDel);
    try { await KV.set('sets', next); mySets = next; renderSets(); } catch (err) { $('#setMsg').textContent = 'Not deleted: ' + err.message; }
  };

  // ---------- Customize: AI settings ----------
  function renderAI() {
    $('#aiProvider').value = aiCfg.provider; $('#aiModel').value = aiCfg.model; $('#aiBase').value = aiCfg.baseUrl;
    $('#aiKey').value = ''; $('#aiKey').placeholder = aiCfg.key ? 'Key saved on this device (hidden). Paste to replace.' : 'Paste your key';
    $('#aiAuto').checked = aiCfg.auto !== false; syncAIForm(); renderCoach();
  }
  function syncAIForm() {
    const p = $('#aiProvider').value;
    $('#aiBaseWrap').hidden = p !== 'compatible';
    $('#aiModel').placeholder = p === 'anthropic' ? 'e.g. claude-sonnet-5-5' : p === 'openai' ? 'e.g. a current OpenAI chat model' : p === 'compatible' ? 'e.g. gemini-2.5-flash or llama3.1' : 'Model name';
    if (p && !$('#aiModel').value && DEFAULT_MODELS[p]) $('#aiModel').value = DEFAULT_MODELS[p];
  }
  const formAI = () => ({ provider: $('#aiProvider').value, model: $('#aiModel').value.trim(), baseUrl: $('#aiBase').value.trim(), key: $('#aiKey').value.trim() || aiCfg.key, auto: $('#aiAuto').checked });
  $('#aiProvider').onchange = () => { $('#aiModel').value = ''; syncAIForm(); };
  $('#aiSave').onclick = async () => {
    const c = formAI();
    if (c.provider === 'compatible' && !/^https?:\/\//.test(c.baseUrl)) { $('#aiMsg').textContent = 'Enter a base URL starting with http:// or https://'; return; }
    if (c.provider && !c.model) { $('#aiMsg').textContent = 'Enter a model name.'; return; }
    if (!c.provider) c.key = '';
    try { await KV.set('ai', c); aiCfg = c; renderAI(); $('#aiMsg').textContent = c.provider ? 'Saved on this device.' : 'AI turned off.'; }
    catch (e) { $('#aiMsg').textContent = 'Not saved: ' + e.message; }
  };
  $('#aiTest').onclick = async () => {
    const c = formAI(); if (!c.provider) { $('#aiMsg').textContent = 'Choose a provider first.'; return; }
    $('#aiMsg').textContent = 'Testing…';
    try { const r = await askAI('Reply with exactly: OK', c); $('#aiMsg').textContent = 'Connected. The model replied: ' + r.slice(0, 40); }
    catch (e) { $('#aiMsg').textContent = 'Test failed: ' + e.message; }
  };
  $('#aiForget').onclick = async () => {
    const c = { ...aiCfg, key: '' };
    try { await KV.set('ai', c); aiCfg = c; renderAI(); $('#aiMsg').textContent = 'Key removed from this device.'; } catch (e) { $('#aiMsg').textContent = e.message; }
  };

  // ---------- Customize: data ----------
  const backup = () => JSON.stringify({ app: 'journal-tracker', version: 1, exported: new Date().toISOString(), config: CATS, sets: mySets, days: Object.values(days).sort((a, b) => (a.date < b.date ? -1 : 1)) }, null, 1);
  $('#exportBtn').onclick = () => {
    if (timer) flush();
    const url = URL.createObjectURL(new Blob([backup()], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `journal-tracker-backup-${today()}.json`; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    $('#dataMsg').textContent = 'Backup downloaded. If nothing was saved, use Copy backup instead.';
  };
  $('#copyBtn').onclick = async () => {
    if (timer) flush();
    try { await navigator.clipboard.writeText(backup()); $('#dataMsg').textContent = 'Backup copied. Paste it into a .json file to keep it.'; }
    catch (e) { $('#dataMsg').textContent = 'Copying was blocked; use Download backup.'; }
  };
  $('#importFile').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!j || j.app !== 'journal-tracker' || !Array.isArray(j.days)) throw new Error('not a Journal Tracker backup');
      let n = 0;
      for (const raw of j.days) { const d = cleanDay(raw); if (!d) continue; await KV.set('day:' + d.date, d); days[d.date] = d; n++; }
      const cats = cleanCats(j.config); if (cats) { await KV.set('config', cats); applyCats(cats); }
      if (Array.isArray(j.sets)) {
        const ok = j.sets.map((s) => (s && cleanCats(s.cats) ? { id: String(s.id || newId('set-')), name: String(s.name || 'Imported set').slice(0, 60), description: 'Imported set.', cats: cleanCats(s.cats) } : null)).filter(Boolean);
        const merged = [...mySets.filter((s) => !ok.some((o) => o.id === s.id)), ...ok]; await KV.set('sets', merged); mySets = merged; renderSets();
      }
      cur = load(date); renderDay(); $('#dataMsg').textContent = `Imported ${n} day${n === 1 ? '' : 's'}.`;
    } catch (err) { $('#dataMsg').textContent = 'Import failed: ' + err.message; }
  };
  $('#eraseBtn').onclick = async (e) => {
    const b = e.currentTarget;
    if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Click again to erase everything'; $('#dataMsg').textContent = 'This deletes every entry, your setup, sets and AI key from this device. Download a backup first.'; return; }
    clearTimeout(timer); timer = null;
    try { await KV.clear(); days = {}; mySets = []; aiCfg = { provider: '', model: '', key: '', baseUrl: '', auto: true }; applyCats(clone(PRESETS[0].cats)); cur = blank(date); autoAff = {}; renderDay(); renderSets(); renderAI(); $('#dataMsg').textContent = 'All data erased.'; }
    catch (err) { $('#dataMsg').textContent = 'Erase failed: ' + err.message; }
    b.dataset.armed = ''; b.textContent = 'Erase all data';
  };

  // ---------- routing ----------
  function route() {
    const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
    for (const n of VIEWS) document.getElementById('v-' + n).hidden = n !== v;
    document.querySelectorAll('.tabs a').forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + v));
    if (v === 'insights') renderInsights();
    if (v === 'coach') renderCoach();
    if (v === 'customize' && !edDirty) openEditor();
  }
  addEventListener('hashchange', route);

  // ---------- install (PWA) & offline ----------
  let deferredPrompt = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; if (!IS_TAURI) $('#installBtn').hidden = false; });
  $('#installBtn').onclick = async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); try { await deferredPrompt.userChoice; } catch (_) { /* ignore */ } deferredPrompt = null; $('#installBtn').hidden = true; };
  addEventListener('appinstalled', () => { $('#installBtn').hidden = true; });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !IS_TAURI && !/tauri\.localhost$/.test(location.hostname)) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* offline support unavailable */ }));
  }

  // ---------- boot ----------
  renderCats(); route(); renderDay();
  (async () => {
    const all = await KV.all();
    for (const [k, v] of Object.entries(all)) { if (k.startsWith('day:')) { const d = cleanDay(v); if (d) days[d.date] = d; } }
    const cats = cleanCats(all.config); if (cats) { CATS = cats; rebuild(); renderCats(); }
    if (Array.isArray(all.sets)) mySets = all.sets.filter((s) => s && s.id && cleanCats(s.cats)).map((s) => ({ ...s, cats: cleanCats(s.cats) }));
    if (all.ai && typeof all.ai === 'object') aiCfg = { provider: '', model: '', key: '', baseUrl: '', auto: true, ...all.ai };
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    $('#status').textContent = KV.mode === 'idb' ? 'Private · stored on this device' : KV.mode === 'ls' ? 'Stored in browser storage' : 'Storage unavailable: entries won’t be kept';
    ready = true; $('#log').disabled = false; cur = load(date);
    renderDay(); renderSets(); renderAI(); route(); maybeAuto();
  })();
})();
