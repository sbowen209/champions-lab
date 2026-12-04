{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const store = {
  get(k, d) { try { const v = localStorage.getItem('mhl:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mhl:' + k, JSON.stringify(v)); } catch {} }
};
const view = $('#view');
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 1800); };
async function copyText(txt) { try { await navigator.clipboard.writeText(txt); toast('Copied'); } catch { toast('Copy was blocked — select the text instead'); } }

/* ---------- names and chips ---------- */
function disp(n) {
  if (!n) return '';
  if (['Kommo-o','Porygon-Z'].includes(n)) return n;
  let m;
  if ((m = n.match(/^(.+)-Mega-([XYZ])$/))) return `Mega ${m[1]} ${m[2]}`;
  if ((m = n.match(/^(.+)-Mega$/))) return `Mega ${m[1]}`;
  if ((m = n.match(/^(.+)-(Alola|Hisui|Galar)$/))) return ({Alola:'Alolan ', Hisui:'Hisuian ', Galar:'Galarian '})[m[2]] + m[1];
  if ((m = n.match(/^(.+?)-(.+)$/))) return `${m[1]} (${m[2].replace(/-/g, ' ')})`;
  return n;
}
const tyChip = t => `<span class="ty" style="--c:${TYPE_COLORS[t] || '#888'}">${t}</span>`;
const types = sp => (DEX[sp]?.types || []).map(tyChip).join(' ');
const dot = sp => `<span class="dot" style="--c:${TYPE_COLORS[DEX[sp]?.types[0]] || '#999'}"></span>`;
const pill = (sp, cls = '') => `<span class="pill ${cls}">${dot(sp)}${esc(disp(sp))}</span>`;
const pct = r => r ? (r.immune ? 'immune' : r.blocked ? 'blocked' : `${r.minPct}–${r.maxPct}%`) : '—';
const baseName = n => n.replace(/-Mega(-[XYZ])?$/, '');

/* ---------- team state ---------- */
let team = store.get('team', null);
if (!Array.isArray(team) || team.length !== 6 || !team.every(s => DEX[s.species])) team = clone(TEAM_DEFAULT);
const saveTeam = () => { store.set('team', team); MX.cache.clear(); };
const teamMon = (s, megaOn = true) => {
  const mega = megaOn && s.mega;
  return { ...clone(s), species: mega ? s.mega : s.species, ability: mega ? (s.megaAbility || s.ability) : s.ability, boosts: clone(s.boosts || {}), hpPct: 100, status: '' };
};
const teamById = id => team.find(s => s.id === id);
const threatMon = k => ({ ...clone(THREATS[k]), boosts: clone(THREATS[k].boosts || {}), hpPct: 100, status: THREATS[k].status || '', key: k });
const usageOf = k => { const u = THREATS[k]?.u; const row = USAGE.find(x => x[0] === u); return row ? row[1] : 0; };
const KEYS = Object.keys(THREATS).sort((a, b) => usageOf(b) - usageOf(a));
const NEUTRAL = { weather: 'none', terrain: 'none', spread: true };

/* ---------- router ---------- */
const VIEWS = { team: renderTeam, speed: renderSpeed, calc: renderCalc, matchups: renderMatchups, preview: renderPreview, plan: renderPlan, meta: renderMeta, games: renderGames };
function route() {
  let h = location.hash.slice(1); if (!VIEWS[h]) h = 'team';
  $$('nav.tabs a').forEach(a => { if (a.getAttribute('href') !== '#' + h) a.removeAttribute('aria-current'); else a.setAttribute('aria-current', 'page'); });
  VIEWS[h]();
  store.set('tab', h);
}
window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });

/* ---------- datalists ---------- */
document.body.insertAdjacentHTML('beforeend',
  `<datalist id="dexlist">${Object.keys(DEX).sort().map(n => `<option value="${esc(n)}">`).join('')}</datalist>` +
  `<datalist id="movelist">${Object.keys(MOVES).sort().map(n => `<option value="${esc(n)}">`).join('')}</datalist>`);

/* =========================================================
   TEAM
   ========================================================= */
let teamMode = store.get('teamMode', 'moves'), megaShow = true, editing = false;
function statRows(s, mon) {
  const st = Calc.statsOf(mon), nat = NATURES[s.nature] || [];
  return STATS.map((k, i) => `<span>${STAT_LABEL[k]}</span><span class="v">${st[k]}</span><span class="b"><i style="width:${(s.sp[i] / 32 * 100).toFixed(0)}%"></i></span><span class="s">${s.sp[i]}</span><span>${nat[0] === k ? '<b class="up" title="Nature boosts">▲</b>' : nat[1] === k ? '<b class="dn" title="Nature lowers">▼</b>' : ''}</span>`).join('');
}
function card(s, i) {
  const mon = teamMon(s, megaShow);
  if (editing) return editCard(s, i);
  const body = teamMode === 'moves'
    ? `<div class="kv"><div class="meta">${esc(mon.ability)}<br>${esc(s.item === 'Mega Stone' ? 'Heatranite' : s.item)}</div><div>${s.moves.map(m => `<div class="mv"><span class="dot" style="--c:${TYPE_COLORS[MOVES[m]?.type] || '#999'}"></span>${esc(m)}</div>`).join('')}</div></div>`
    : `<div class="st">${statRows(s, mon)}</div>`;
  return `<article class="card"><div class="hd"><span class="nm">${esc(disp(mon.species))}</span>${types(mon.species)}</div>${body}<span class="slot" aria-hidden="true">${i + 1}</span></article>`;
}
function opts(list, cur) { return list.map(v => `<option${v === cur ? ' selected' : ''}>${esc(v)}</option>`).join(''); }
function abilityList(sp, cur) { const l = [...new Set([...(ABIL[sp] || []), cur, ...CALC_ABILITIES].filter(Boolean))]; return l; }
function editCard(s, i) {
  const tot = s.sp.reduce((a, b) => a + b, 0);
  return `<article class="card edit" data-i="${i}">
   <div class="hd"><span class="nm">${esc(disp(s.species))}</span>${types(s.species)}</div>
   <div class="row" style="gap:6px">
     <select data-e="nature" aria-label="Nature">${opts(Object.keys(NATURES), s.nature)}</select>
     <select data-e="item" aria-label="Item">${opts(ITEMS, s.item)}</select>
     <select data-e="ability" aria-label="Ability">${opts(abilityList(s.species, s.ability), s.ability)}</select>
   </div>
   <div class="edit-grid">${STATS.map((k, j) => `<label class="f" style="color:#d9d1ff">${STAT_LABEL[k]}<input type="number" min="0" max="32" data-e="sp${j}" value="${s.sp[j]}"></label>`).join('')}</div>
   <div class="meta" style="margin:4px 0">${tot}/66 stat points${tot > 66 ? ' — over the limit' : ''}</div>
   <div class="grid2" style="gap:6px">${s.moves.map((m, j) => `<input list="movelist" data-e="m${j}" value="${esc(m)}" aria-label="Move ${j + 1}">`).join('')}</div>
  </article>`;
}
function speedNeighbours(v) {
  const list = KEYS.map(k => ({ k, v: Calc.speedOf(threatMon(k)) }));
  const below = list.filter(x => x.v < v).sort((a, b) => b.v - a.v)[0];
  const above = list.filter(x => x.v > v).sort((a, b) => a.v - b.v)[0];
  const ties = list.filter(x => x.v === v);
  return { below, above, ties };
}
function roleCard(s) {
  const mon = teamMon(s, true), r = ROLES[s.id] || { role: '', notes: [] };
  const v = Calc.speedOf(mon), nb = speedNeighbours(v);
  const threats = KEYS.map(k => Calc.best(threatMon(k), mon, NEUTRAL)).filter(Boolean).sort((a, b) => b.maxPct - a.maxPct).slice(0, 3);
  const targets = KEYS.map(k => Calc.best(mon, threatMon(k), NEUTRAL)).filter(x => x && !x.immune).sort((a, b) => b.minPct - a.minPct).slice(0, 3);
  const sp = n => `${disp(THREATS[n.k].species)} (${n.v})`;
  return `<div class="panel"><h3>${esc(disp(mon.species))}</h3><p style="margin:6px 0">${esc(r.role)}</p>
   <ul class="clean">${r.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
   <p style="margin:10px 0 2px"><strong>Speed ${v}</strong> <span class="tag">at estimated meta spreads</span></p>
   <p style="margin:0;font-size:15px;color:var(--muted)">${nb.below ? 'Outspeeds ' + esc(sp(nb.below)) : 'Slowest of the meta sets'}${nb.ties.length ? ' · ties ' + esc(nb.ties.map(sp).join(', ')) : ''}${nb.above ? ' · outsped by ' + esc(sp(nb.above)) : ''}</p>
   <p style="margin:10px 0 2px"><strong>Hits hardest</strong></p>
   <ul class="clean">${targets.map(t => `<li>${esc(t.move)} → ${esc(disp(t.D.species))}: ${pct(t)} <span class="tag ${/OHKO/.test(t.ko) ? 'ok' : ''}">${esc(t.ko)}</span></li>`).join('')}</ul>
   <p style="margin:10px 0 2px"><strong>Biggest hits it takes</strong></p>
   <ul class="clean">${threats.map(t => `<li>${esc(disp(t.A.species))} ${esc(t.move)}: ${pct(t)} <span class="tag ${/OHKO/.test(t.ko) ? 'hot' : ''}">${esc(t.ko)}</span></li>`).join('')}</ul></div>`;
}
function teamText() {
  const st = ['HP','Atk','Def','SpA','SpD','Spe'];
  return team.map(s => `${disp(s.species)} @ ${s.item === 'Mega Stone' ? (s.species + 'ite') : s.item}\nAbility: ${s.ability}\nStat Points: ${s.sp.map((v, i) => v ? `${v} ${st[i]}` : '').filter(Boolean).join(' / ')}\n${s.nature} Nature\n${s.moves.map(m => '- ' + m).join('\n')}`).join('\n\n');
}
function renderTeam() {
  view.innerHTML = `
  <h2>Six Pokémon, one Mega</h2>
  <p class="lede">Cybertron's exact sets from the in-game sheet. Flip between moves and stats like the game's L/R toggle; edit any set and every calc in the app follows.</p>
  <div class="sheet">
    <div class="bar"><span class="id">Team ID W9GY2UQ8G6 · CybertronVGC</span><span class="sp"></span>
      <div class="seg" role="group" aria-label="Sheet view"><button data-mode="moves" aria-pressed="${teamMode === 'moves'}">Moves &amp; More</button><button data-mode="stats" aria-pressed="${teamMode === 'stats'}">Stats</button></div>
      <label class="chk" style="color:#fff;background:transparent;border-color:rgba(255,255,255,.35)"><input type="checkbox" id="megaShow" ${megaShow ? 'checked' : ''}> Show Mega Heatran</label>
      <button id="editBtn" class="${editing ? 'pri' : ''}">${editing ? 'Done editing' : 'Edit sets'}</button>
    </div>
    <div class="cards">${team.map(card).join('')}</div>
  </div>
  <section><h2>What each set is doing</h2><p class="lede">Roles from the video, plus live numbers: speed against the meta sets, the biggest hits each Pokémon deals and takes (no weather or terrain, spread moves hitting two targets).</p>
    <div class="grid3">${team.map(roleCard).join('')}</div></section>
  <section class="row"><button id="copyTeam">Copy team as text</button><button id="resetTeam">Reset to Cybertron's sets</button></section>`;
  $$('.seg button', view).forEach(b => b.onclick = () => { teamMode = b.dataset.mode; store.set('teamMode', teamMode); renderTeam(); });
  $('#megaShow').onchange = e => { megaShow = e.target.checked; renderTeam(); };
  $('#editBtn').onclick = () => { editing = !editing; renderTeam(); };
  $('#copyTeam').onclick = () => copyText(teamText());
  $('#resetTeam').onclick = () => { team = clone(TEAM_DEFAULT); saveTeam(); editing = false; renderTeam(); toast('Sets reset'); };
  $$('.card.edit', view).forEach(c => c.addEventListener('change', e => {
    const s = team[+c.dataset.i], k = e.target.dataset.e, v = e.target.value;
    if (k === 'nature' || k === 'item' || k === 'ability') s[k] = v;
    else if (k.startsWith('sp')) s.sp[+k[2]] = Math.max(0, Math.min(32, +v || 0));
    else if (k[0] === 'm' && MOVES[v]) s.moves[+k[1]] = v;
    saveTeam(); renderTeam();
  }));
}

/* =========================================================
   SPEED
   ========================================================= */
const SPD = store.get('spd', { ourTW: false, theirTW: false, tr: false, icy: false, all: false, custom: null });
function speedEntries() {
  const out = [];
  team.forEach(s => {
    const b = teamMon(s, false), o = { tailwind: SPD.ourTW };
    out.push({ side: 'us', name: disp(s.species), sp: s.species, label: `${s.nature}, ${s.sp[5]} Spe SP`, v: Calc.speedOf(b, o) });
    if (s.mega) out.push({ side: 'us', name: disp(s.mega), sp: s.mega, label: 'after Mega Evolving', v: Calc.speedOf(teamMon(s, true), o) });
    if (s.ability === 'Unburden') out.push({ side: 'us', name: disp(s.species), sp: s.species, label: 'Unburden active (Seed consumed)', v: Calc.speedOf(b, { ...o, unburden: true }) });
    if (s.ability === 'Battle Bond') out.push({ side: 'us', name: disp(s.species), sp: s.species, label: '+1 after a Battle Bond KO', v: Calc.speedOf({ ...b, boosts: { spe: 1 } }, o) });
  });
  const o = { tailwind: SPD.theirTW, stage: SPD.icy ? -1 : 0 };
  KEYS.forEach(k => {
    const t = THREATS[k], m = threatMon(k), u = usageOf(k);
    out.push({ side: 'them', name: disp(t.species), sp: t.species, label: `${t.nature}, ${t.sp[5]} Spe SP (est.)${u ? ' · ' + u.toFixed(1) + '% usage' : ''}`, v: Calc.speedOf(m, o), key: k });
    if (SPD.all) {
      const est = Calc.speedOf(m, o);
      [['Timid', 32, 'max speed, + nature'], ['Hardy', 32, 'max speed, neutral'], ['Hardy', 0, 'no speed investment'], ['Brave', 0, 'minimum speed (Trick Room)']].forEach(([nat, sp, lbl]) => {
        const mm = { ...m, nature: nat, sp: [...m.sp.slice(0, 5), sp], item: m.item === 'Choice Scarf' ? '(none)' : m.item };
        const v = Calc.speedOf(mm, o); if (v !== est) out.push({ side: 'them', name: disp(t.species), sp: t.species, label: lbl, v, bench: true });
      });
    }
  });
  if (SPD.custom && DEX[SPD.custom.species]) {
    const c = SPD.custom, m = { species: c.species, nature: c.nature, sp: [0, 0, 0, 0, 0, +c.spe || 0], item: c.scarf ? 'Choice Scarf' : '', boosts: {} };
    out.push({ side: 'custom', name: disp(c.species), sp: c.species, label: `custom: ${c.nature}, ${c.spe} SP${c.scarf ? ', Scarf' : ''}${c.tw ? ', Tailwind' : ''}`, v: Calc.speedOf(m, { tailwind: c.tw }) });
  }
  out.sort((a, b) => SPD.tr ? a.v - b.v : b.v - a.v);
  return out;
}
function renderSpeed() {
  const list = speedEntries(), top = Math.max(...list.map(x => x.v));
  const usSpeeds = new Set(list.filter(x => x.side === 'us').map(x => x.v));
  const chk = (k, l) => `<label class="chk"><input type="checkbox" data-s="${k}" ${SPD[k] ? 'checked' : ''}> ${l}</label>`;
  const c = SPD.custom || { species: 'Garchomp', nature: 'Jolly', spe: 32, scarf: false, tw: false };
  view.innerHTML = `
  <h2>Speed tiers</h2>
  <p class="lede">Your Pokémon (violet) against every meta set at its estimated spread. Toggle Tailwind, Icy Wind and Trick Room to see turn order flip. Priority moves (Fake Out, Water Shuriken, Grassy Glide, Sucker Punch, Prankster Tailwind) skip this order entirely.</p>
  <div class="fieldbar">${chk('ourTW', 'Your Tailwind')}${chk('theirTW', 'Their Tailwind')}${chk('icy', 'Icy Wind hit them (−1)')}${chk('tr', 'Trick Room (slowest first)')}${chk('all', 'Show all speed benchmarks')}</div>
  <div class="panel" style="margin-bottom:14px"><div class="row" style="align-items:flex-end">
    <label class="f">Check a Pokémon<input list="dexlist" id="cSp" value="${esc(c.species)}"></label>
    <label class="f">Nature<select id="cNat">${opts(Object.keys(NATURES), c.nature)}</select></label>
    <label class="f">Spe SP<input type="number" id="cSpe" min="0" max="32" value="${c.spe}"></label>
    <label class="chk"><input type="checkbox" id="cScarf" ${c.scarf ? 'checked' : ''}> Choice Scarf</label>
    <label class="chk"><input type="checkbox" id="cTw" ${c.tw ? 'checked' : ''}> Tailwind</label>
    <button id="cAdd" class="pri">Place on ladder</button>${SPD.custom ? '<button id="cClr">Clear</button>' : ''}
  </div></div>
  <div class="ladder">${list.map(x => {
    const tie = x.side !== 'us' && usSpeeds.has(x.v);
    return `<div class="lr ${x.side === 'us' ? 'ours' : ''} ${tie ? 'tie' : ''} ${x.side === 'custom' ? 'hit' : ''}">
      <span class="spd">${x.v}</span>
      <div><div class="mon">${dot(x.sp)}<strong>${esc(x.name)}</strong></div><div class="lbl">${esc(x.label)}${tie ? ' · speed tie with you' : ''}</div><div class="sb"><i style="width:${(x.v / top * 100).toFixed(1)}%"></i></div></div>
      <span class="tag">${x.side === 'us' ? 'You' : x.side === 'custom' ? 'Check' : x.bench ? 'Benchmark' : 'Meta'}</span></div>`;
  }).join('')}</div>`;
  $$('[data-s]', view).forEach(i => i.onchange = () => { SPD[i.dataset.s] = i.checked; store.set('spd', SPD); renderSpeed(); });
  $('#cAdd').onclick = () => {
    const sp = $('#cSp').value.trim(); if (!DEX[sp]) { toast('Pick a Pokémon from the list'); return; }
    SPD.custom = { species: sp, nature: $('#cNat').value, spe: Math.max(0, Math.min(32, +$('#cSpe').value || 0)), scarf: $('#cScarf').checked, tw: $('#cTw').checked };
    store.set('spd', SPD); renderSpeed(); $('.lr.hit')?.scrollIntoView({ block: 'center' });
  };
  if ($('#cClr')) $('#cClr').onclick = () => { SPD.custom = null; store.set('spd', SPD); renderSpeed(); };
}

/* =========================================================
   DAMAGE CALC
   ========================================================= */
const CS = store.get('calc', null) || { a: teamMon(teamById('heatran'), true), d: threatMon('drago'), sel: 0, presetA: 't1m', presetD: 'm:drago',
  field: { weather: 'none', terrain: 'none', screenA: 'none', screenD: 'none', crit: false, spread: true, helpingHand: false, fainted: 0, bp: '' } };
const saveCalc = () => store.set('calc', CS);
function presetOptions(cur) {
  const t = team.map((s, i) => `<option value="t${i}"${cur === 't' + i ? ' selected' : ''}>${esc(disp(s.species))}</option>` + (s.mega ? `<option value="t${i}m"${cur === 't' + i + 'm' ? ' selected' : ''}>${esc(disp(s.mega))}</option>` : '')).join('');
  const m = KEYS.map(k => `<option value="m:${k}"${cur === 'm:' + k ? ' selected' : ''}>${esc(disp(THREATS[k].species))} · ${esc(THREATS[k].item === 'Mega Stone' ? 'Mega' : THREATS[k].item)}</option>`).join('');
  return `<option value="">Custom</option><optgroup label="Your team">${t}</optgroup><optgroup label="Meta sets, by usage">${m}</optgroup>`;
}
function loadPreset(v) {
  if (!v) return null;
  if (v[0] === 't') { const s = team[+v[1]]; return s ? teamMon(s, v.endsWith('m')) : null; }
  if (v.startsWith('m:')) return THREATS[v.slice(2)] ? threatMon(v.slice(2)) : null;
  return null;
}
function sidePanel(side) {
  const m = CS[side], st = Calc.statsOf(m) || {}, tot = (m.sp || []).reduce((a, b) => a + b, 0);
  const bo = k => `<select data-k="boost-${k}" aria-label="${STAT_LABEL[k]} boost">${[6,5,4,3,2,1,0,-1,-2,-3,-4,-5,-6].map(n => `<option value="${n}"${(m.boosts?.[k] || 0) === n ? ' selected' : ''}>${n > 0 ? '+' + n : n}</option>`).join('')}</select>`;
  return `<div class="panel side" data-side="${side}">
   <h3>${dot(m.species)}${side === 'a' ? 'Attacker' : 'Defender'} <span class="sp"></span><span class="tag">Speed ${Calc.speedOf(m)}</span></h3>
   <div class="fields">
    <label class="f wide">Preset<select data-k="preset">${presetOptions(CS['preset' + side.toUpperCase()])}</select></label>
    <label class="f wide">Pokémon<input list="dexlist" data-k="species" value="${esc(m.species)}"></label>
    <div class="wide">${types(m.species)}</div>
    <label class="f">Nature<select data-k="nature">${opts(Object.keys(NATURES), m.nature)}</select></label>
    <label class="f">Item<select data-k="item">${opts(ITEMS, m.item || '(none)')}</select></label>
    <label class="f">Ability<select data-k="ability">${opts(abilityList(m.species, m.ability), m.ability)}</select></label>
    <label class="f">Status<select data-k="status">${[['', 'Healthy'], ['brn', 'Burned'], ['psn', 'Poisoned'], ['par', 'Paralysed']].map(([v, l]) => `<option value="${v}"${(m.status || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="f">Current HP %<input type="number" data-k="hpPct" min="1" max="100" value="${m.hpPct ?? 100}"></label>
   </div>
   <div class="sptab"><span class="tag">Stat</span><span class="tag">SP</span><span class="tag">Value</span><span class="tag">Boost</span>
    ${STATS.map((k, i) => `<strong>${STAT_LABEL[k]}</strong><input type="number" min="0" max="32" data-k="sp${i}" value="${m.sp[i]}" aria-label="${STAT_LABEL[k]} stat points"><span class="num" data-stat="${side}${k}">${st[k] ?? ''}</span>${k === 'hp' ? '<span></span>' : bo(k)}`).join('')}
    <span class="tot" data-tot="${side}">${tot}/66 SP${tot > 66 ? ' — over 66' : ''}</span></div>
   <div class="fields">${[0, 1, 2, 3].map(j => `<input list="movelist" data-k="move${j}" value="${esc(m.moves?.[j] || '')}" aria-label="Move ${j + 1}" placeholder="Move ${j + 1}">`).join('')}</div>
  </div>`;
}
function fieldFor(dir) { // dir 'ad' = a attacks d
  const f = CS.field;
  return { weather: f.weather, terrain: f.terrain, crit: f.crit, spread: f.spread, helpingHand: f.helpingHand, fainted: +f.fainted || 0, bp: f.bp ? +f.bp : 0, screen: dir === 'ad' ? f.screenD : f.screenA };
}
function descLine(r) {
  if (!r || r.immune || r.blocked) return '';
  const A = r.A, D = r.D, mv = MOVES[r.move], phys = mv.cat === 'P';
  const ak = r.move === 'Body Press' ? 'def' : phys ? 'atk' : 'spa', dk = (phys || r.move === 'Psyshock') ? 'def' : 'spd', ai = STATS.indexOf(ak), di = STATS.indexOf(dk);
  const b = n => n ? (n > 0 ? '+' + n + ' ' : n + ' ') : '';
  const nat = (m, k) => { const n = NATURES[m.nature] || []; return n[0] === k ? '+' : n[1] === k ? '−' : ''; };
  const it = m => m.item && !['(none)', 'Mega Stone'].includes(m.item) ? m.item + ' ' : '';
  return `${b(A.boosts?.[ak] || 0)}${A.sp[ai]}${nat(A, ak)} ${STAT_LABEL[ak]} ${it(A)}${disp(A.species)} ${r.move}${r.isSpread ? ' (spread)' : ''} vs. ${b(D.boosts?.[dk] || 0)}${D.sp[0]} HP / ${D.sp[di]}${nat(D, dk)} ${STAT_LABEL[dk]} ${it(D)}${disp(D.species)}${r.crit ? ' on a critical hit' : ''}: ${r.min}–${r.max} (${r.minPct}–${r.maxPct}%) — ${r.ko}`;
}
function moveButtons(A, D, dir) {
  return (A.moves || []).map((m, j) => {
    const r = Calc.damage(A, D, m, fieldFor(dir));
    if (!r) return MOVES[m] ? `<button class="mvb" disabled><span>${esc(m)}</span><span class="pct">status</span></button>` : '';
    return `<button class="mvb" data-dir="${dir}" data-j="${j}" aria-pressed="${dir === 'ad' && CS.sel === j}"><span><span class="dot" style="--c:${TYPE_COLORS[r.type] || '#999'}"></span> ${esc(m)}</span><span class="pct">${pct(r)}</span><span class="ko">${esc(r.ko)}${r.notes.length ? ' · ' + esc(r.notes[0]) : ''}</span></button>`;
  }).join('');
}
function resultsHTML() {
  const A = CS.a, D = CS.d;
  if (!DEX[A.species] || !DEX[D.species]) return '<div class="empty">Pick two Pokémon from the list.</div>';
  const selMove = A.moves?.[CS.sel];
  const r = selMove ? Calc.damage(A, D, selMove, fieldFor('ad')) : null;
  const detail = r ? `
    <div class="big num">${r.immune ? 'No effect' : r.blocked ? 'Blocked' : `${r.minPct}–${r.maxPct}<small>%</small>`}</div>
    <div class="koline">${esc(r.ko)}${r.immune || r.blocked ? '' : ` · ${r.min}–${r.max} of ${r.hp} HP`}</div>
    <p class="desc">${esc(descLine(r))}</p>
    ${r.hitDist && r.hitDist.length > 1 ? `<p class="desc">Hits: ${r.hitDist.map(([n]) => { const lo = r.hitRolls.slice(0, n).reduce((s, x) => s + x[0], 0), hi = r.hitRolls.slice(0, n).reduce((s, x) => s + x[15], 0); return `${n} hits ${(lo / r.hp * 100).toFixed(1)}–${(hi / r.hp * 100).toFixed(1)}%`; }).join(' · ')}</p>` : ''}
    ${r.immune || r.blocked ? '' : `<p class="rolls">Rolls${r.hitRolls?.length > 1 ? ' (per hit)' : ''}: ${r.rolls.join(', ')}</p>`}
    ${r.notes.length ? `<ul class="clean" style="font-size:14px">${r.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}` : '<p class="desc">Pick one of the attacker\'s moves.</p>';
  const sa = Calc.speedOf(A, { tailwind: false }), sd = Calc.speedOf(D);
  return `<div class="row"><strong>${esc(disp(A.species))} → ${esc(disp(D.species))}</strong><span class="sp"></span><button id="swap">Swap sides</button></div>
   <div class="mvlist">${moveButtons(A, D, 'ad')}</div>
   <div style="margin-top:14px">${detail}</div>
   <h3 style="margin-top:18px">${esc(disp(D.species))} → ${esc(disp(A.species))}</h3>
   <div class="mvlist">${moveButtons(D, A, 'da')}</div>
   <p class="desc">Speed: ${esc(disp(A.species))} ${sa} vs ${esc(disp(D.species))} ${sd} — ${sa > sd ? 'attacker moves first' : sa < sd ? 'defender moves first' : 'speed tie'} (same priority, no Trick Room).</p>`;
}
function refreshCalc() {
  ['a', 'd'].forEach(s => {
    const st = Calc.statsOf(CS[s]) || {};
    STATS.forEach(k => { const el = $(`[data-stat="${s}${k}"]`); if (el) el.textContent = st[k] ?? ''; });
    const tot = CS[s].sp.reduce((a, b) => a + b, 0), t = $(`[data-tot="${s}"]`); if (t) t.textContent = `${tot}/66 SP${tot > 66 ? ' — over 66' : ''}`;
  });
  $('#res').innerHTML = resultsHTML(); bindResults(); saveCalc();
}
function bindResults() {
  $('#swap').onclick = () => { [CS.a, CS.d] = [CS.d, CS.a]; [CS.presetA, CS.presetD] = [CS.presetD, CS.presetA]; [CS.field.screenA, CS.field.screenD] = [CS.field.screenD, CS.field.screenA]; CS.sel = 0; renderCalc(); };
  $$('#res .mvb[data-dir]').forEach(b => b.onclick = () => {
    if (b.dataset.dir === 'ad') { CS.sel = +b.dataset.j; }
    else { [CS.a, CS.d] = [CS.d, CS.a]; [CS.presetA, CS.presetD] = [CS.presetD, CS.presetA]; [CS.field.screenA, CS.field.screenD] = [CS.field.screenD, CS.field.screenA]; CS.sel = +b.dataset.j; renderCalc(); return; }
    refreshCalc();
  });
}
function renderCalc() {
  const f = CS.field, sel = (k, list) => `<select data-f="${k}" aria-label="${k}">${list.map(([v, l]) => `<option value="${v}"${f[k] === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
  const scr = [['none', 'No screens'], ['reflect', 'Reflect'], ['light', 'Light Screen'], ['veil', 'Aurora Veil']];
  view.innerHTML = `
  <h2>Damage calculator</h2>
  <p class="lede">Champions stat points, level 50, doubles. Load any of your sets or a meta set, then change anything. Click a move on the defender's side to calc it the other way round.</p>
  <div class="fieldbar">
   <label class="f">Weather${sel('weather', [['none', 'None'], ['sun', 'Sun'], ['rain', 'Rain'], ['sand', 'Sand'], ['snow', 'Snow']])}</label>
   <label class="f">Terrain${sel('terrain', [['none', 'None'], ['grassy', 'Grassy'], ['psychic', 'Psychic'], ['electric', 'Electric'], ['misty', 'Misty']])}</label>
   <label class="f">Attacker's side${sel('screenA', scr)}</label>
   <label class="f">Defender's side${sel('screenD', scr)}</label>
   <label class="f">Fainted allies (Last Respects)<input type="number" min="0" max="5" data-f="fainted" value="${f.fainted || 0}"></label>
   <label class="f">BP override<input type="number" min="0" max="300" data-f="bp" value="${f.bp || ''}" placeholder="—"></label>
   <label class="chk"><input type="checkbox" data-f="spread" ${f.spread ? 'checked' : ''}> Spread move hits 2</label>
   <label class="chk"><input type="checkbox" data-f="crit" ${f.crit ? 'checked' : ''}> Critical hit</label>
   <label class="chk"><input type="checkbox" data-f="helpingHand" ${f.helpingHand ? 'checked' : ''}> Helping Hand</label>
  </div>
  <div class="calc">${sidePanel('a')}<div class="panel res" id="res"></div>${sidePanel('d')}</div>`;
  $('#res').innerHTML = resultsHTML(); bindResults();
  $$('[data-f]', view).forEach(el => el.addEventListener(el.type === 'number' ? 'input' : 'change', () => {
    CS.field[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; refreshCalc();
  }));
  $$('.side', view).forEach(p => {
    const side = p.dataset.side;
    const handler = e => {
      const k = e.target.dataset.k; if (!k) return; const v = e.target.value, m = CS[side];
      if (k === 'preset') { const n = loadPreset(v); if (n) { CS[side] = n; CS['preset' + side.toUpperCase()] = v; if (side === 'a') CS.sel = 0; renderCalc(); } return; }
      CS['preset' + side.toUpperCase()] = '';
      if (k === 'species') { if (!DEX[v]) return; m.species = v; m.ability = (ABIL[v] || [m.ability])[0] || ''; renderCalc(); return; }
      if (k.startsWith('sp')) m.sp[+k[2]] = Math.max(0, Math.min(32, +v || 0));
      else if (k.startsWith('boost-')) { m.boosts = m.boosts || {}; m.boosts[k.slice(6)] = +v; }
      else if (k.startsWith('move')) { if (v && !MOVES[v]) return; m.moves = m.moves || []; m.moves[+k[4]] = v; }
      else if (k === 'hpPct') m.hpPct = Math.max(1, Math.min(100, +v || 100));
      else m[k] = v;
      refreshCalc();
    };
    p.addEventListener('change', handler);
    p.addEventListener('input', e => { if (e.target.type === 'number') handler(e); });
  });
}
function openCalc(a, d, presetA, presetD, moveName) {
  CS.a = a; CS.d = d; CS.presetA = presetA || ''; CS.presetD = presetD || '';
  CS.sel = Math.max(0, (a.moves || []).indexOf(moveName)); saveCalc(); location.hash = '#calc';
}

/* =========================================================
   MATCHUPS
   ========================================================= */
const MX = { cache: new Map(), s: store.get('mx', { grassy: false, snow: false, veil: false, mega: true, mode: 'they', sort: 'usage' }) };
function matrix() {
  const s = MX.s, key = JSON.stringify([s.grassy, s.snow, s.veil, s.mega]);
  if (MX.cache.has(key)) return MX.cache.get(key);
  const F = { weather: s.snow ? 'snow' : 'none', terrain: s.grassy ? 'grassy' : 'none', spread: true };
  const ours = team.map(t => teamMon(t, s.mega));
  const rows = KEYS.map(k => {
    const t = threatMon(k);
    const they = ours.map(o => Calc.best(t, o, { ...F, screen: s.veil ? 'veil' : 'none' }));
    const we = ours.map(o => Calc.best(o, t, F));
    const press = they.reduce((a, r) => a + Math.min(150, r ? r.maxPct : 0), 0) / 6;
    const ans = Math.max(...we.map(r => r && !r.immune ? r.maxPct : 0));
    return { k, t, they, we, press, ans, spe: Calc.speedOf(t), u: usageOf(k) };
  });
  const out = { rows, ours }; MX.cache.set(key, out); return out;
}
function heat(p, mode) {
  const x = Math.min(100, p) / 100, col = mode === 'they' ? 'var(--fire)' : 'var(--violet)';
  return `background:color-mix(in srgb,${col} ${Math.round(x * 88)}%,var(--panel));color:${x > .55 ? '#fff' : 'var(--ink)'}`;
}
function renderMatchups() {
  const s = MX.s, { rows, ours } = matrix();
  const sorted = [...rows].sort((a, b) => s.sort === 'usage' ? b.u - a.u : s.sort === 'threat' ? (b.press - b.ans / 2) - (a.press - a.ans / 2) : b.spe - a.spe);
  const chk = (k, l) => `<label class="chk"><input type="checkbox" data-m="${k}" ${s[k] ? 'checked' : ''}> ${l}</label>`;
  const ourSpe = ours.map(o => Calc.speedOf(o));
  view.innerHTML = `
  <h2>Matchup matrix</h2>
  <p class="lede">Every meta set against your six, best move per cell. Spread moves assume two targets. Click any cell to open that exact calc.</p>
  <div class="fieldbar">
   <div class="seg" role="group" aria-label="Direction"><button data-mode="they" aria-pressed="${s.mode === 'they'}">How hard they hit you</button><button data-mode="we" aria-pressed="${s.mode === 'we'}">How hard you hit them</button></div>
   ${chk('mega', 'Mega Heatran')}${chk('grassy', 'Grassy Terrain')}${chk('snow', 'Snow')}${chk('veil', 'Aurora Veil on your side')}
   <label class="f">Sort<select id="mxSort">${[['usage', 'By usage'], ['threat', 'By threat to you'], ['speed', 'By speed']].map(([v, l]) => `<option value="${v}"${s.sort === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
  </div>
  <div class="legend"><span><i style="${heat(30, s.mode)}"></i>30%</span><span><i style="${heat(60, s.mode)}"></i>60%</span><span><i style="${heat(100, s.mode)}"></i>100%+</span><span>KO = guaranteed OHKO · ✱ = possible OHKO · Sash = would KO, Focus Sash holds · shade = max roll</span></div>
  <div class="scroll panel" style="margin-top:10px;padding:6px"><table class="hm">
   <thead><tr><th>Meta set</th><th class="r">Speed</th>${ours.map((o, i) => `<th class="oc">${esc(disp(o.species))}<br><span class="tag">${ourSpe[i]}</span></th>`).join('')}<th class="r">Hits you (avg)</th><th class="r">Your best</th></tr></thead>
   <tbody>${sorted.map(r => `<tr><td><div class="mon">${dot(r.t.species)}<strong>${esc(disp(r.t.species))}</strong></div><span class="tag">${r.u ? r.u.toFixed(1) + '%' : 'match log'}</span> <span class="tag">${esc(r.t.item === 'Mega Stone' ? 'Mega' : r.t.item)}</span></td>
     <td class="r num">${r.spe}</td>
     ${(s.mode === 'they' ? r.they : r.we).map((c, i) => {
       if (!c) return '<td class="c" style="background:var(--panel2)">—</td>';
       const mark = c.immune ? '' : /Focus Sash/.test(c.ko) ? ' Sash' : /guaranteed OHKO/.test(c.ko) ? ' KO' : /OHKO/.test(c.ko) ? ' ✱' : '';
       return `<td class="c" data-k="${r.k}" data-i="${i}" title="${esc(c.move + ': ' + pct(c) + ' — ' + c.ko)}" style="${heat(c.maxPct, s.mode)}">${c.immune ? 'immune' : Math.round(c.maxPct) + '%' + mark}<small>${esc(c.move)}</small></td>`;
     }).join('')}
     <td class="r num">${Math.round(r.press)}%</td><td class="r num">${Math.round(r.ans)}%</td></tr>`).join('')}</tbody></table></div>`;
  $$('.seg button', view).forEach(b => b.onclick = () => { s.mode = b.dataset.mode; store.set('mx', s); renderMatchups(); });
  $$('[data-m]', view).forEach(i => i.onchange = () => { s[i.dataset.m] = i.checked; store.set('mx', s); renderMatchups(); });
  $('#mxSort').onchange = e => { s.sort = e.target.value; store.set('mx', s); renderMatchups(); };
  $$('td.c[data-k]', view).forEach(td => td.onclick = () => {
    const r = rows.find(x => x.k === td.dataset.k), i = +td.dataset.i, c = (s.mode === 'they' ? r.they : r.we)[i];
    const ourI = team.indexOf(team[i]), oursPreset = 't' + ourI + (s.mega && team[i].mega ? 'm' : '');
    CS.field = { ...CS.field, weather: s.snow ? 'snow' : 'none', terrain: s.grassy ? 'grassy' : 'none', spread: true, screenA: 'none', screenD: s.mode === 'they' && s.veil ? 'veil' : 'none' };
    if (s.mode === 'they') openCalc(threatMon(r.k), teamMon(team[i], s.mega), 'm:' + r.k, oursPreset, c.move);
    else openCalc(teamMon(team[i], s.mega), threatMon(r.k), oursPreset, 'm:' + r.k, c.move);
  });
}

/* =========================================================
   TEAM PREVIEW
   ========================================================= */
let PV = store.get('pv', ['', '', '', '', '', '']);
function oppSet(name) {
  const n = (name || '').trim(); if (!n) return null;
  const k = SPECIES_TO_THREAT[n] || SPECIES_TO_THREAT[baseName(n)];
  if (k) return threatMon(k);
  if (DEX[n]) return { species: n, item: '(none)', ability: (ABIL[n] || [''])[0], nature: 'Hardy', sp: [32, 0, 17, 0, 17, 0], moves: [], boosts: {}, hpPct: 100, generic: true };
  return null;
}
function analyse(names) {
  const sets = names.map(oppSet).filter(Boolean);
  const megaTran = teamMon(teamById('heatran'), true);
  const typed = sets.map(s => ({ s, t: DEX[s.species].types, n: s.species }));
  const inList = (list) => typed.filter(x => list.includes(x.n) || list.includes(baseName(x.n)) || list.includes(x.s.u));
  const F = { ...NEUTRAL };
  const flags = [];
  const sun = inList(DETECT.sun), rain = inList(DETECT.rain), sand = inList(DETECT.sand), snow = inList(DETECT.snow);
  const weather = [...sun, ...rain, ...sand];
  const ghosts = typed.filter(x => x.t.includes('Ghost'));
  const dragons = typed.filter(x => x.t.includes('Dragon'));
  const steels = typed.filter(x => x.t.includes('Steel'));
  const flyers = typed.filter(x => x.t.includes('Flying'));
  const tr = inList(DETECT.trickRoom), tw = inList(DETECT.tailwind), intim = typed.filter(x => x.s.ability === 'Intimidate' || DETECT.intimidate.includes(baseName(x.n)));
  const blockers = typed.filter(x => ['Armor Tail', 'Queenly Majesty'].includes(x.s.ability)), psyT = inList(DETECT.psychicTerrain);
  const zozo = inList(DETECT.dondozo), oppTran = typed.filter(x => baseName(x.n) === 'Heatran');
  const tranAnswers = sets.filter(s => { const r = Calc.best(s, megaTran, F); return r && r.minPct >= 100; });
  const sneasMon = teamMon(teamById('sneasler'), true);
  const sneasWalls = sets.filter(s => DEX[s.species].types.includes('Ghost') || s.ability === 'Unaware');
  if (sun.length) flags.push(['hot', 'Sun: ' + sun.map(x => disp(x.n)).join(', ')]);
  if (rain.length) flags.push(['hot', 'Rain: ' + rain.map(x => disp(x.n)).join(', ')]);
  if (sand.length) flags.push(['hot', 'Sand: ' + sand.map(x => disp(x.n)).join(', ')]);
  if (snow.length) flags.push(['', 'Their snow: ' + snow.map(x => disp(x.n)).join(', ')]);
  if (tr.length) flags.push(['hot', 'Trick Room: ' + tr.map(x => disp(x.n)).join(', ')]);
  if (tw.length) flags.push(['', 'Tailwind: ' + tw.map(x => disp(x.n)).join(', ')]);
  if (blockers.length) flags.push(['hot', 'Blocks priority (Fake Out, Water Shuriken, Grassy Glide): ' + blockers.map(x => disp(x.n)).join(', ')]);
  if (psyT.length) flags.push(['hot', 'Psychic Terrain blocks your priority: ' + psyT.map(x => disp(x.n)).join(', ')]);
  if (intim.length) flags.push(['', `Intimidate ×${intim.length}`]);
  flags.push([ghosts.length ? 'hot' : 'ok', ghosts.length ? 'Ghosts wall Sneasler: ' + ghosts.map(x => disp(x.n)).join(', ') : 'No Ghost types — Sneasler is free to sweep']);
  if (zozo.length) flags.push(['hot', 'Dondozo: bring Ninetales over Heatran']);
  if (oppTran.length) flags.push(['ok', 'Opposing Heatran: Sneasler and High Horsepower pressure it']);
  flags.push([tranAnswers.length >= 3 ? 'hot' : '', `Guaranteed OHKO on Mega Heatran: ${tranAnswers.length ? tranAnswers.map(s => disp(s.species)).join(', ') : 'none'}`]);
  if (dragons.length) flags.push(['', 'Dragons (Latias Draco Meteor targets): ' + dragons.map(x => disp(x.n)).join(', ')]);
  if (steels.length) flags.push(['', 'Steel types wall Latias: ' + steels.map(x => disp(x.n)).join(', ')]);
  if (flyers.length) flags.push(['', 'Flying types (Rillaboom weakness, immune to ground): ' + flyers.map(x => disp(x.n)).join(', ')]);

  // Matchup value of a group of four of ours vs their six
  const value = ids => {
    const ours = ids.map(id => teamMon(teamById(id), true));
    let off = 0, def = 0;
    for (const s of sets) {
      off += Math.min(1, Math.max(...ours.map(o => { const r = Calc.best(o, s, F); return r && !r.immune ? r.maxPct : 0; })) / 100);
      if (!s.generic) def += ours.reduce((a, o) => { const r = Calc.best(s, o, F); return a + Math.min(1, r ? r.maxPct / 100 : 0); }, 0) / ours.length;
    }
    const n = Math.max(1, sets.length);
    return 10 * off / n - 3 * def / n;
  };
  const pickBest = (fixed, choices) => choices.map(c => ({ c, v: value([...fixed, c]) })).sort((a, b) => b.v - a.v)[0].c;
  const res = [];
  // Combo 1
  { const last = pickBest(['greninja', 'heatran', 'rillaboom'], ['latias', 'sneasler']); const ids = ['greninja', 'heatran', 'rillaboom', last];
    const why = ['His default mode: fast Icy Wind + Heat Wave pressure from turn 1']; let sc = 2.5;
    if (!weather.length) { sc += 1; why.push('No opposing weather to fight'); }
    if (tranAnswers.length >= 3) { sc -= 1.5; why.push('Several of their Pokémon hit Heatran hard — consider Heatran in the back'); }
    if (blockers.length) { sc -= 1; why.push('Priority blockers stop Water Shuriken / Fake Out'); }
    why.push(last === 'latias' ? 'Latias in the back for speed control' : 'Sneasler in the back for burst damage');
    res.push({ c: COMBOS[0], ids, lead: ['greninja', 'heatran'], sc: sc + value(ids), why }); }
  // Combo 2
  { const ids = ['greninja', 'heatran', 'latias', 'ninetales'], why = []; let sc = 0;
    if (weather.length) { sc += 4; why.push('They have weather (' + weather.map(x => disp(x.n)).join(', ') + ') — Ninetales takes it back'); }
    else if (snow.length) { sc += 2; why.push('Their snow (' + snow.map(x => disp(x.n)).join(', ') + '): Ninetales re-sets it last and keeps Veil up'); }
    else { sc -= 1; why.push('No weather to steal'); }
    if (tr.length) { sc += 0.5; why.push('Aurora Veil helps you survive a Trick Room turn'); }
    res.push({ c: COMBOS[1], ids, lead: ['greninja', 'heatran'], sc: sc + value(ids), why }); }
  // Combo 3
  { const lead1 = pickBest(['latias', 'sneasler'], ['greninja', 'rillaboom']); const swap = zozo.length;
    const ids = [lead1, 'latias', swap ? 'ninetales' : 'heatran', 'sneasler'], why = []; let sc = 0;
    if (dragons.length) { sc += Math.min(2, dragons.length * 0.8); why.push('Latias can pressure their Dragons'); }
    if (tranAnswers.length >= 3) { sc += 1.5; why.push('Heatran stays in the back until their answers are gone'); }
    if (tw.length || tr.length) { sc += 0.5; why.push('Early Tailwind contests their speed control'); }
    if (swap) { sc += 3.5; why.push('Dondozo present: his rule is Ninetales in for Heatran'); }
    if (steels.length >= 2) { sc -= 1; why.push('Steel types wall Latias'); }
    res.push({ c: COMBOS[2], ids, lead: [lead1, 'latias'], sc: sc + value(ids), why }); }
  // Combo 4
  { const last = pickBest(['rillaboom', 'sneasler', 'heatran'], ['greninja', 'latias', 'ninetales']); const ids = ['rillaboom', 'sneasler', 'heatran', last], why = []; let sc = 0;
    if (!ghosts.length) { sc += 3; why.push('No Ghost types to wall a +2 Sneasler'); } else { sc -= 1.5 * ghosts.length; why.push('Ghost types wall Sneasler (' + ghosts.map(x => disp(x.n)).join(', ') + ')'); }
    if (oppTran.length) { sc += 2; why.push('Lots of pressure on their Heatran'); }
    if (intim.length) { sc -= intim.length; why.push('Intimidate blunts Sneasler'); }
    if (blockers.length) { sc -= 2; why.push('Armor Tail / Queenly Majesty stop Fake Out'); }
    if (sneasWalls.some(s => s.ability === 'Unaware')) { sc -= 1; why.push('Unaware ignores Swords Dance boosts'); }
    res.push({ c: COMBOS[3], ids, lead: ['rillaboom', 'sneasler'], sc: sc + value(ids), why }); }
  res.sort((a, b) => b.sc - a.sc);

  // Per-opponent table
  const ours = team.map(t => teamMon(t, true));
  const table = sets.map(s => {
    const ans = ours.map(o => Calc.best(o, s, F)).filter(r => r && !r.immune).sort((a, b) => b.maxPct - a.maxPct)[0];
    const dang = s.generic ? null : ours.map(o => Calc.best(s, o, F)).filter(Boolean).sort((a, b) => b.maxPct - a.maxPct)[0];
    return { s, ans, dang, spe: Calc.speedOf(s) };
  });
  const bases = new Set(sets.map(s => baseName(s.species)));
  const similar = GAMES.map(g => ({ g, n: g.opp.filter(o => bases.has(baseName((oppSet(o) || {}).species || o))).length })).filter(x => x.n >= 3).sort((a, b) => b.n - a.n);
  return { sets, flags, res, table, similar };
}
function renderPreview() {
  const ex = [...GAMES.map(g => [`g${g.n}`, `His game ${g.n}: ${g.label}`]), ...TOP_TEAMS.map((t, i) => [`t${i}`, `Top team: ${t[0]} (${t[1]})`])];
  view.innerHTML = `
  <h2>Team preview advisor</h2>
  <p class="lede">Type their six (or load one of his games). The advisor scores Cybertron's four common leads against them using his rules plus live damage calcs, then shows who answers what.</p>
  <div class="panel">
   <div class="slots">${PV.map((v, i) => `<input list="pvlist" data-p="${i}" value="${esc(v)}" placeholder="Pokémon ${i + 1}" aria-label="Opponent ${i + 1}">`).join('')}</div>
   <div class="row" style="margin-top:10px"><select id="pvEx" aria-label="Load an example"><option value="">Load an example team…</option>${ex.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select><button id="pvClear">Clear</button><span class="sp"></span><span class="tag">Unknown sets use a bulky placeholder spread</span></div>
  </div>
  <datalist id="pvlist">${[...new Set([...USAGE.map(u => u[0]), ...Object.keys(DEX)])].map(n => `<option value="${esc(n)}">`).join('')}</datalist>
  <div id="pvOut"></div>`;
  $$('[data-p]', view).forEach(i => i.addEventListener('change', () => { PV[+i.dataset.p] = i.value.trim(); store.set('pv', PV); renderPvOut(); }));
  $('#pvEx').onchange = e => {
    const v = e.target.value; if (!v) return;
    const list = v[0] === 'g' ? GAMES.find(g => 'g' + g.n === v).opp : TOP_TEAMS[+v.slice(1)][2].split(', ');
    PV = [...list, '', '', '', '', '', ''].slice(0, 6); store.set('pv', PV); renderPreview();
  };
  $('#pvClear').onclick = () => { PV = ['', '', '', '', '', '']; store.set('pv', PV); renderPreview(); };
  renderPvOut();
}
function renderPvOut() {
  const out = $('#pvOut'), names = PV.filter(Boolean);
  if (!names.length) { out.innerHTML = '<div class="empty" style="margin-top:14px">Enter at least one opposing Pokémon.</div>'; return; }
  const bad = names.filter(n => !oppSet(n));
  const A = analyse(names), top = A.res[0], max = Math.max(...A.res.map(r => r.sc)), min = Math.min(...A.res.map(r => r.sc));
  const nm = id => disp(teamMon(teamById(id), true).species);
  out.innerHTML = `
  ${bad.length ? `<p class="desc">Not recognised: ${esc(bad.join(', '))}</p>` : ''}
  <section><h3>What stands out</h3><div class="flags" style="margin-top:8px">${A.flags.map(([c, t]) => `<span class="tag ${c}">${esc(t)}</span>`).join('')}</div></section>
  <section><h2>Bring ${top.ids.map(nm).join(', ')}</h2>
   <p class="lede">Lead ${top.lead.map(nm).join(' + ')} — combination ${top.c.id}, “${esc(top.c.name)}”. ${esc(top.c.plan)}</p>
   <div class="grid2">${A.res.map((r, i) => `<div class="combo ${i === 0 ? 'top' : ''}"><div class="row"><strong>${r.c.id}. ${esc(r.c.name)}</strong><span class="sp"></span><span class="sc num">${r.sc.toFixed(1)}</span></div>
     <div class="meter"><i style="width:${max === min ? 100 : ((r.sc - min) / (max - min) * 100).toFixed(0)}%"></i></div>
     <div class="row" style="margin-top:8px;gap:6px">${r.lead.map(id => pill(teamMon(teamById(id), true).species, 'ours')).join('')}<span class="tag">lead</span>${r.ids.filter(id => !r.lead.includes(id)).map(id => pill(teamMon(teamById(id), true).species)).join('')}<span class="tag">back</span></div>
     <ul>${r.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>`).join('')}</div>
   <p class="desc">Score = his lead rules + how hard your four hit their six minus how hard they hit you (best move each, no field). A guide, not an oracle: ${esc(COMBO_TIP)}</p></section>
  <section><h3>Who answers what</h3><div class="scroll"><table class="stack"><thead><tr><th>Their Pokémon</th><th class="r">Speed</th><th>Your best answer</th><th>Their biggest hit on you</th></tr></thead><tbody>
   ${A.table.map(r => `<tr><td>${pill(r.s.species)}${r.s.generic ? ' <span class="tag">set unknown</span>' : ''}</td><td class="r num">${r.spe}</td>
    <td>${r.ans ? `${esc(disp(r.ans.A.species))} ${esc(r.ans.move)}: ${pct(r.ans)} <span class="tag ${/OHKO/.test(r.ans.ko) ? 'ok' : ''}">${esc(r.ans.ko)}</span>` : '—'}</td>
    <td>${r.dang ? `${esc(r.dang.move)} → ${esc(disp(r.dang.D.species))}: ${pct(r.dang)} <span class="tag ${/OHKO/.test(r.dang.ko) ? 'hot' : ''}">${esc(r.dang.ko)}</span>` : '—'}</td></tr>`).join('')}
  </tbody></table></div></section>
  ${A.similar.length ? `<section><h3>Similar teams in his 11 games</h3><ul class="clean">${A.similar.map(x => `<li>Game ${x.g.n} (${esc(x.g.label)}, ${x.n} of 6 shared): he brought ${x.g.picks.map(nm).join(', ')} <span class="tag ${x.g.picks.filter(p => top.ids.includes(p)).length === 4 ? 'ok' : ''}">advisor matches ${x.g.picks.filter(p => top.ids.includes(p)).length}/4</span></li>`).join('')}</ul></section>` : ''}`;
}

/* =========================================================
   GAME PLAN
   ========================================================= */
function bringCounts() { const c = {}; GAMES.forEach(g => g.picks.forEach(p => c[p] = (c[p] || 0) + 1)); return c; }
function renderPlan() {
  const nm = id => id.split('|').map(x => x === '+1' ? 'any 1' : disp(teamMon(teamById(x), true).species)).join(' / ');
  const counts = bringCounts();
  view.innerHTML = `
  <h2>Game plan</h2>
  <p class="lede">Cybertron's four common leads and his warnings, in plain words. The team-preview tab applies these rules for you.</p>
  <div class="grid2">${COMBOS.map(c => `<div class="combo"><div class="row"><span class="sc num">${c.id}</span><strong style="font-size:19px">${esc(c.name)}</strong></div>
    <div class="row" style="margin:8px 0;gap:6px">${c.lead.map(id => `<span class="pill ours">${esc(nm(id))}</span>`).join('')}<span class="tag">lead</span>${c.back.map(id => `<span class="pill">${esc(nm(id))}</span>`).join('')}<span class="tag">back</span></div>
    <p style="margin:0">${esc(c.plan)}</p></div>`).join('')}</div>
  <p class="desc"><strong>${esc(COMBO_TIP)}</strong></p>
  <section class="grid2">
   <div class="panel"><h3>Heatran struggles against</h3><ul class="clean">${WATCHOUTS.heatranStruggles.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <h3 style="margin-top:14px">Other watchouts</h3><ul class="clean">${WATCHOUTS.other.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
   <div class="panel"><h3>Individual weaknesses</h3><ul class="clean">${team.map(s => `<li><strong>${esc(disp(s.species))}:</strong> ${esc((ROLES[s.id]?.notes || []).slice(-1)[0]?.replace(/^Watch out: /, '') || '')}</li>`).join('')}</ul></div>
  </section>
  <section class="grid2">
   <div class="panel"><h3>First impressions of Mega Heatran</h3><ul class="clean">${WATCHOUTS.impressions.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
   <div class="panel"><h3>How often he brought each one</h3><p class="desc">Out of his 11 games in the video.</p>
    ${team.map(s => { const n = counts[s.id] || 0; return `<div style="margin:8px 0"><div class="row"><span>${esc(disp(s.species))}</span><span class="sp"></span><span class="num">${n}/11</span></div><div class="ubar"><i style="width:${(n / 11 * 100).toFixed(0)}%"></i></div></div>`; }).join('')}</div>
  </section>`;
}

/* =========================================================
   META
   ========================================================= */
function renderMeta() {
  const topU = USAGE[0][1];
  view.innerHTML = `
  <h2>Reg M-D meta, two days in</h2>
  <p class="lede">${esc(REG.dates)} · ${esc(REG.season)}. Pikalytics tournament data, read ${META_DATE}. Rillaboom + Heatran is already the most common pair (25.6% of teams). Click a row to calc it against Mega Heatran.</p>
  <div class="grid2">
   <div class="panel"><h3>Most common pairs</h3>${CORES.two.map(([c, p]) => `<div style="margin:8px 0"><div class="row"><span>${esc(c)}</span><span class="sp"></span><span class="num">${p}%</span></div><div class="ubar"><i style="width:${p / 30 * 100}%"></i></div></div>`).join('')}</div>
   <div class="panel"><h3>Most common fours</h3>${CORES.four.map(([c, p]) => `<div style="margin:8px 0"><div class="row"><span>${esc(c)}</span><span class="sp"></span><span class="num">${p}%</span></div><div class="ubar"><i style="width:${p / 10 * 100}%"></i></div></div>`).join('')}</div>
  </div>
  <section><h3>Top 50 by usage</h3><div class="scroll panel" style="margin-top:8px;padding:6px"><table class="stack"><thead><tr><th class="r">#</th><th>Pokémon</th><th class="r">Usage</th><th class="r">Win</th><th>Top moves</th><th>Items</th><th>Partners</th></tr></thead><tbody>
   ${USAGE.map(([n, u, w], i) => { const [mv, it, tm] = (USAGE_DETAIL[n] || '||').split('|'); const k = SPECIES_TO_THREAT[n];
     return `<tr ${k ? `data-k="${k}" style="cursor:pointer"` : ''}><td class="r num">${i + 1}</td><td>${pill(k ? THREATS[k].species : n)}</td><td class="r num">${u.toFixed(1)}%<div class="ubar"><i style="width:${(u / topU * 100).toFixed(0)}%"></i></div></td><td class="r num">${w.toFixed(1)}%</td><td style="font-size:14px">${esc(mv)}</td><td style="font-size:14px">${esc(it)}</td><td style="font-size:14px">${esc(tm)}</td></tr>`; }).join('')}
  </tbody></table></div></section>
  <section class="grid2">
   <div class="panel"><h3>Recent winning teams</h3><ul class="clean">${TOP_TEAMS.map(([a, r, t]) => `<li><strong>${esc(a)}</strong> ${esc(r)}: ${esc(t.split(', ').map(disp).join(', '))}</li>`).join('')}</ul></div>
   <div class="panel"><h3>New in Reg M-D</h3><p style="margin:6px 0 0">${esc(NEW_IN_MD)}</p></div>
  </section>`;
  $$('tr[data-k]', view).forEach(tr => tr.onclick = () => openCalc(teamMon(teamById('heatran'), true), threatMon(tr.dataset.k), 't1m', 'm:' + tr.dataset.k, 'Heat Wave'));
}

/* =========================================================
   GAMES
   ========================================================= */
function renderGames() {
  view.innerHTML = `
  <h2>His 11 games</h2>
  <p class="lede">What he brought into each team in the video (from the summary you pasted — it calls Latias “Latios”; his sheet runs Latias). No results were listed, so none are shown. Load any game into the advisor to compare its pick with his.</p>
  <div class="grid2">${GAMES.map(g => `<div class="panel"><div class="row"><strong style="font-size:19px">Game ${g.n}</strong><span class="tag">${esc(g.label)}</span><span class="sp"></span><span class="tag">at ${esc(g.t)}</span></div>
    <p class="desc" style="margin:10px 0 4px">Their team</p><div class="row" style="gap:6px">${g.opp.map(o => pill((oppSet(o) || { species: o }).species)).join('')}</div>
    <p class="desc" style="margin:10px 0 4px">He brought</p><div class="row" style="gap:6px">${g.picks.map(id => pill(teamMon(teamById(id), true).species, 'ours')).join('')}</div>
    ${g.flag ? `<p class="desc">${esc(g.flag)}</p>` : ''}
    <button data-g="${g.n}" style="margin-top:10px">Run this team through the advisor</button></div>`).join('')}</div>`;
  $$('[data-g]', view).forEach(b => b.onclick = () => { PV = [...GAMES.find(g => g.n === +b.dataset.g).opp, '', '', '', '', '', ''].slice(0, 6); store.set('pv', PV); location.hash = '#preview'; });
}

if (!location.hash) { const t = store.get('tab', 'team'); if (t !== 'team' && VIEWS[t]) location.hash = '#' + t; }
route();
}
