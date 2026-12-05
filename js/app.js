{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clone = o => JSON.parse(JSON.stringify(o));
const store = {
  get(k, d) { try { const v = localStorage.getItem('mhl:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mhl:' + k, JSON.stringify(v)); } catch {} }
};
const view = $('#view');
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 1900); };
async function copyText(txt) { try { await navigator.clipboard.writeText(txt); toast('Copied'); } catch { toast('Copy was blocked — select the text instead'); } }

/* ---------- small renderers ---------- */
const tyChip = t => `<span class="ty" style="--c:${TYPE_COLORS[t] || '#888'}">${t}</span>`;
const types = sp => (DEX[sp]?.types || []).map(tyChip).join(' ');
const pill = (sp, cls = '') => `<span class="pill ${cls}">${spr(sp, 30, { align: 'center' })}<span>${esc(disp(sp))}</span></span>`;
const pct = r => r ? (r.immune ? 'immune' : r.blocked ? 'blocked' : `${r.minPct}–${r.maxPct}%`) : '—';
const opts = (list, cur) => list.map(v => `<option${v === cur ? ' selected' : ''}>${esc(v)}</option>`).join('');
const natLabel = n => { const x = NATURES[n]; return x.length ? `${n} (+${STAT_LABEL[x[0]]} −${STAT_LABEL[x[1]]})` : `${n} (neutral)`; };
const NAT_ORDER = ['Adamant','Jolly','Modest','Timid','Brave','Quiet','Bold','Impish','Calm','Careful','Sassy','Relaxed','Hasty','Naive','Lonely','Mild','Rash','Gentle','Lax','Naughty','Hardy','Docile','Serious','Bashful','Quirky'];
const natOpts = cur => NAT_ORDER.map(n => `<option value="${n}"${n === cur ? ' selected' : ''}>${natLabel(n)}</option>`).join('');
const abilityList = (sp, cur) => [...new Set([...(ABIL[sp] || []), cur, ...CALC_ABILITIES].filter(Boolean))];
const koTag = (ko, good) => `<span class="tag ${/OHKO/.test(ko) && !/Sash/.test(ko) ? (good ? 'ok' : 'hot') : ''}">${esc(ko)}</span>`;
const dbar = r => r && !r.immune && !r.blocked ? `<span class="dbar"><b style="width:${Math.min(100, r.minPct)}%"></b><i style="left:${Math.min(100, r.minPct)}%;width:${Math.max(0, Math.min(100, r.maxPct) - Math.min(100, r.minPct))}%"></i></span>` : '<span class="dbar"></span>';

/* ---------- team state ---------- */
let team = store.get('team', null);
if (!Array.isArray(team) || team.length !== 6 || !team.every(s => DEX[s.species])) team = clone(TEAM_DEFAULT);
const MX = { cache: new Map(), s: store.get('mx', { grassy: false, snow: false, veil: false, mega: true, mode: 'they', sort: 'usage' }) };
const saveTeam = () => { store.set('team', team); MX.cache.clear(); strip(); };
const teamMon = (s, megaOn = true) => {
  const mega = megaOn && s.mega;
  return { ...clone(s), species: mega ? s.mega : s.species, ability: mega ? (s.megaAbility || s.ability) : s.ability, boosts: clone(s.boosts || {}), hpPct: 100, status: '' };
};
const teamById = id => team.find(s => s.id === id);
const threatMon = k => ({ ...clone(THREATS[k]), boosts: clone(THREATS[k].boosts || {}), hpPct: 100, status: THREATS[k].status || '', key: k });
const usageOf = k => { const u = THREATS[k]?.u; const row = USAGE.find(x => x[0] === u); return row ? row[1] : 0; };
const KEYS = Object.keys(THREATS).sort((a, b) => usageOf(b) - usageOf(a));
const NEUTRAL = { weather: 'none', terrain: 'none', spread: true };
const exactThreat = sp => { const k = SPECIES_TO_THREAT[sp]; return k && THREATS[k].species === sp ? k : (KEYS.find(k2 => THREATS[k2].species === sp) || null); };
function strip() { const el = $('#strip'); if (el) el.innerHTML = team.map(s => spr(teamMon(s, true).species, 46, { align: 'center' })).join(''); }

/* ---------- autocomplete hookups ---------- */
function acSpecies(el, onPick, o = {}) {
  return AC.attach(el, {
    max: 12,
    source: q => Search.speciesSearch(q, { exclude: o.exclude ? o.exclude() : undefined }).map(s => ({ ...AC_ROWS.species(s, q), value: disp(s.name) })),
    onPick: it => onPick(it.name),
    onBlur: (e, c) => { const v = e.value.trim(), b = v && Search.bestSpecies(v); if (b) { e.value = disp(b); c.last = e.value; onPick(b); } else if (!v && o.allowEmpty) { c.last = ''; onPick(''); } else e.value = c.last; },
    onPaste: o.onPaste
  });
}
function acMove(el, spFn, onPick) {
  return AC.attach(el, {
    source: q => Search.moveSearch(q, spFn()).map(m => AC_ROWS.move(m, q)),
    onPick: it => onPick(it.name),
    onBlur: (e, c) => { const v = e.value.trim(); if (!v) { c.last = ''; onPick(''); return; } const r = Search.moveSearch(v, spFn())[0]; if (r && r.score >= 500) { e.value = r.name; c.last = r.name; onPick(r.name); } else e.value = c.last; }
  });
}
function acItem(el, spFn, onPick) {
  return AC.attach(el, {
    source: q => Search.itemSearch(q, spFn()).map(it => AC_ROWS.item(it, q)),
    onPick: it => onPick(it.name),
    onBlur: (e, c) => { const v = e.value.trim(); if (!v) { e.value = '(none)'; c.last = '(none)'; onPick('(none)'); return; } const r = Search.itemSearch(v, spFn())[0]; if (r && r.score >= 500) { e.value = r.name; c.last = r.name; onPick(r.name); } else e.value = c.last; }
  });
}

/* ---------- router ---------- */
const VIEWS = { team: renderTeam, speed: renderSpeed, calc: renderCalc, matchups: renderMatchups, preview: renderPreview, plan: renderPlan, meta: renderMeta, games: renderGames };
function route() {
  let h = location.hash.slice(1); if (!VIEWS[h]) h = 'team';
  $$('nav.tabs a').forEach(a => { if (a.getAttribute('href') === '#' + h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  AC.close(); VIEWS[h](); store.set('tab', h);
}
window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });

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
  if (editing) return editCard(s, i, mon);
  const body = teamMode === 'moves'
    ? `<div class="kv"><div class="meta">${esc(mon.ability)}<br>${esc(s.item === 'Mega Stone' ? s.species + 'ite' : s.item)}</div><div>${s.moves.map(m => `<div class="mv"><span class="dot" style="--c:${TYPE_COLORS[MOVES[m]?.type] || '#999'}"></span>${esc(m)}</div>`).join('')}</div></div>`
    : `<div class="st">${statRows(s, mon)}</div>`;
  return `<article class="card"><div class="cimg">${spr(mon.species, 104)}</div><div class="cbody"><div class="hd"><span class="nm">${esc(disp(mon.species))}</span>${types(mon.species)}</div>${body}</div><span class="slot" aria-hidden="true">${i + 1}</span></article>`;
}
function editCard(s, i, mon) {
  const tot = s.sp.reduce((a, b) => a + b, 0);
  return `<article class="card edit" data-i="${i}"><div class="cimg">${spr(mon.species, 80)}</div><div class="cbody">
   <div class="hd"><span class="nm">${esc(disp(s.species))}</span>${types(s.species)}</div>
   <div class="egrid">
     <label class="f">Nature<select data-e="nature">${natOpts(s.nature)}</select></label>
     <label class="f">Ability<select data-e="ability">${opts(abilityList(s.species, s.ability), s.ability)}</select></label>
     <label class="f wide">Item<input data-ac="item" value="${esc(s.item)}"></label>
   </div>
   <div class="edit-grid">${STATS.map((k, j) => `<label class="f">${STAT_LABEL[k]}<input type="number" min="0" max="32" data-e="sp${j}" value="${s.sp[j]}"></label>`).join('')}</div>
   <div class="meta" style="margin:4px 0">${tot}/66 stat points${tot > 66 ? ' — over the limit' : ''}</div>
   <div class="egrid">${s.moves.map((m, j) => `<input data-ac="move" data-j="${j}" value="${esc(m)}" aria-label="Move ${j + 1}">`).join('')}</div>
  </div></article>`;
}
function defMult(mon, t) {
  let e = Calc.effectiveness(t, DEX[mon.species].types); const ab = mon.ability;
  if (t === 'Ground' && (['Levitate','Eelevate'].includes(ab) || mon.item === 'Air Balloon')) e = 0;
  if (t === 'Fire' && ['Flash Fire','Well-Baked Body'].includes(ab)) e = 0;
  if (t === 'Water' && ['Water Absorb','Storm Drain','Dry Skin'].includes(ab)) e = 0;
  if (t === 'Electric' && ['Volt Absorb','Lightning Rod','Motor Drive'].includes(ab)) e = 0;
  if (t === 'Grass' && ab === 'Sap Sipper') e = 0;
  if ((t === 'Fire' || t === 'Ice') && ab === 'Thick Fat') e *= 0.5;
  return e;
}
const multTxt = m => m === 0 ? '0' : m === 0.25 ? '¼' : m === 0.5 ? '½' : m === 1 ? '' : m + '×';
function typeChart() {
  const ours = team.map(s => teamMon(s, megaShow));
  const rows = TYPES.map(t => { const ms = ours.map(o => defMult(o, t)); return { t, ms, weak: ms.filter(m => m > 1).length, res: ms.filter(m => m < 1).length }; });
  return `<div class="scroll"><table class="tc"><thead><tr><th>Attack</th>${ours.map(o => `<th class="c">${spr(o.species, 34, { align: 'center' })}</th>`).join('')}<th class="r">Weak</th><th class="r">Resist</th></tr></thead><tbody>
   ${rows.map(r => `<tr class="${r.weak >= 3 && r.res <= 1 ? 'shared' : ''}"><td>${tyChip(r.t)}</td>${r.ms.map(m => `<td class="c m${String(m).replace('.', '')}">${multTxt(m)}</td>`).join('')}<td class="r num">${r.weak || ''}</td><td class="r num">${r.res || ''}</td></tr>`).join('')}
  </tbody></table></div>`;
}
function coverage() {
  const ours = team.map(s => teamMon(s, megaShow));
  return `<div class="cov">${TYPES.map(T => {
    let best = 0, who = [];
    ours.forEach(o => o.moves.forEach(m => { const mv = MOVES[m]; if (!mv || mv.cat === 'St') return; let e = (CHART[mv.type] || {})[T]; if (e === undefined) e = 1; if (m === 'Freeze-Dry' && T === 'Water') e = 2; if (e > best) { best = e; who = [m]; } else if (e === best && !who.includes(m)) who.push(m); }));
    return `<div class="cv ${best > 1 ? 'se' : best < 1 ? 'nve' : ''}">${tyChip(T)}<b class="num">${best}×</b><small>${esc(best > 1 ? who.slice(0, 3).join(', ') : best < 1 ? 'nothing hits it neutrally' : 'neutral only')}</small></div>`;
  }).join('')}</div>`;
}
function speedNeighbours(v) {
  const list = KEYS.map(k => ({ k, v: Calc.speedOf(threatMon(k)) }));
  return { below: list.filter(x => x.v < v).sort((a, b) => b.v - a.v)[0], above: list.filter(x => x.v > v).sort((a, b) => a.v - b.v)[0], ties: list.filter(x => x.v === v) };
}
function roleCard(s) {
  const mon = teamMon(s, true), r = ROLES[s.id] || { role: '', notes: [] };
  const v = Calc.speedOf(mon), nb = speedNeighbours(v);
  const threats = KEYS.map(k => Calc.best(threatMon(k), mon, NEUTRAL)).filter(Boolean).sort((a, b) => b.maxPct - a.maxPct).slice(0, 3);
  const targets = KEYS.map(k => Calc.best(mon, threatMon(k), NEUTRAL)).filter(x => x && !x.immune).sort((a, b) => b.minPct - a.minPct).slice(0, 3);
  const sp = n => `${disp(THREATS[n.k].species)} (${n.v})`;
  const li = (who, txt, r2, good) => `<li class="hit">${spr(who, 34, { align: 'center' })}<span>${txt}<br><span class="num">${pct(r2)}</span> ${koTag(r2.ko, good)}</span></li>`;
  return `<div class="panel role"><div class="rhd">${spr(mon.species, 72)}<div><h3>${esc(disp(mon.species))}</h3><p>${esc(r.role)}</p></div></div>
   <ul class="clean">${r.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
   <div class="spdline"><b class="num">${v}</b><span>Speed — ${nb.below ? 'outspeeds ' + esc(sp(nb.below)) : 'slowest of the meta sets'}${nb.ties.length ? ', ties ' + esc(nb.ties.map(sp).join(', ')) : ''}${nb.above ? ', outsped by ' + esc(sp(nb.above)) : ''}</span></div>
   <h4>Hits hardest</h4><ul class="hits">${targets.map(t => li(t.D.species, `${esc(t.move)} → ${esc(disp(t.D.species))}`, t, true)).join('')}</ul>
   <h4>Biggest hits it takes</h4><ul class="hits">${threats.map(t => li(t.A.species, `${esc(disp(t.A.species))} ${esc(t.move)}`, t, false)).join('')}</ul></div>`;
}
function teamText() {
  const st = ['HP','Atk','Def','SpA','SpD','Spe'];
  return team.map(s => `${disp(s.species)} @ ${s.item === 'Mega Stone' ? s.species + 'ite' : s.item}\nAbility: ${s.ability}\nStat Points: ${s.sp.map((v, i) => v ? `${v} ${st[i]}` : '').filter(Boolean).join(' / ')}\n${s.nature} Nature\n${s.moves.map(m => '- ' + m).join('\n')}`).join('\n\n');
}
function renderTeam() {
  view.innerHTML = `
  <div class="lead-in"><h2>Six Pokémon, one Mega</h2><p class="lede">Cybertron's exact sets from the in-game sheet. Flip between moves and stats like the game's L/R toggle; edit a set and every calc in the app follows.</p></div>
  <div class="sheet">
    <div class="bar"><span class="id">Team ID W9GY2UQ8G6 · CybertronVGC</span><span class="sp"></span>
      <div class="seg" role="group" aria-label="Sheet view"><button data-mode="moves" aria-pressed="${teamMode === 'moves'}">Moves &amp; More</button><button data-mode="stats" aria-pressed="${teamMode === 'stats'}">Stats</button></div>
      <label class="chk inv"><input type="checkbox" id="megaShow" ${megaShow ? 'checked' : ''}> Mega Heatran</label>
      <button id="editBtn" class="inv ${editing ? 'pri' : ''}">${editing ? 'Done editing' : 'Edit sets'}</button>
    </div>
    <div class="cards">${team.map(card).join('')}</div>
  </div>
  <section class="grid2 tight">
    <div class="panel"><h3>Defensive type chart</h3><p class="desc">Abilities included (Levitate, Flash Fire on regular Heatran). Rows tinted where three or more share a weakness.</p>${typeChart()}</div>
    <div class="panel"><h3>Offensive coverage</h3><p class="desc">Best multiplier your 24 moves get on each type.</p>${coverage()}</div>
  </section>
  <section><h2>What each set is doing</h2><p class="lede">Roles from the video plus live numbers against the meta sets (no weather or terrain; spread moves hit two).</p>
    <div class="grid3">${team.map(roleCard).join('')}</div></section>
  <section class="row"><button id="copyTeam">Copy team as text</button><button id="resetTeam">Reset to Cybertron's sets</button></section>`;
  $$('.seg button', view).forEach(b => b.onclick = () => { teamMode = b.dataset.mode; store.set('teamMode', teamMode); renderTeam(); });
  $('#megaShow').onchange = e => { megaShow = e.target.checked; renderTeam(); };
  $('#editBtn').onclick = () => { editing = !editing; renderTeam(); };
  $('#copyTeam').onclick = () => copyText(teamText());
  $('#resetTeam').onclick = () => { team = clone(TEAM_DEFAULT); saveTeam(); editing = false; renderTeam(); toast('Sets reset'); };
  $$('.card.edit', view).forEach(c => {
    const s = team[+c.dataset.i];
    c.addEventListener('change', e => {
      const k = e.target.dataset.e; if (!k) return; const v = e.target.value;
      if (k === 'nature' || k === 'ability') s[k] = v;
      else if (k.startsWith('sp')) s.sp[+k[2]] = Math.max(0, Math.min(32, +v || 0));
      saveTeam(); renderTeam();
    });
    acItem($('[data-ac="item"]', c), () => s.mega || s.species, v => { s.item = v; saveTeam(); });
    $$('[data-ac="move"]', c).forEach(inp => acMove(inp, () => s.mega || s.species, v => { if (v) { s.moves[+inp.dataset.j] = v; saveTeam(); } }));
  });
}

/* =========================================================
   SPEED
   ========================================================= */
const SPD = { ourTW: false, theirTW: false, tr: false, icy: false, all: false, custom: null, weather: 'none', theirBase: false, ...store.get('spd', {}) };
// Speed states of your team that you can show or hide. Speed tiers and the Team preview speed order share them.
SPD.show = { pre: true, mega: true, unburden: true, bond: true, ...(SPD.show || {}) };
const saveSPD = () => store.set('spd', SPD);
const WEATHER_SPEED = { 'Swift Swim': 'rain', Chlorophyll: 'sun', 'Sand Rush': 'sand', 'Slush Rush': 'snow' };
// What changed a Pokémon's speed. o: the Calc.speedOf options it was measured with.
function speedNotes(m, o = {}) {
  const n = [];
  if (m.item === 'Choice Scarf') n.push('Scarf');
  if (o.weather && WEATHER_SPEED[m.ability] === o.weather) n.push(m.ability);
  if (o.unburden) n.push(`Unburden (${m.item} used)`);
  if (o.stage) n.push(`${o.stage > 0 ? '+' : '−'}${Math.abs(o.stage)} Icy Wind`);
  if (o.tailwind) n.push('Tailwind');
  if (m.guess) n.push('guessed set, rough speed');
  return n;
}
// Every speed state of one of your Pokémon: before and after Mega, Unburden once its Seed is used, +1 from a Battle Bond KO.
// mega: 'both' lists both forms (Speed tiers); true / false puts that form first (Team preview's "Your Mega" switch)
// and the other form as an extra row ("Heatran before Mega" or "Mega Heatran") that its own switch can hide.
const STATE_HAS = { pre: s => !!s.mega, mega: s => !!s.mega, unburden: s => s.ability === 'Unburden', bond: s => s.ability === 'Battle Bond' };
const STATE_LABEL = { pre: s => `${disp(s.species)} before Mega`, mega: s => disp(s.mega), unburden: s => `Unburden ${disp(s.species)}`, bond: s => `Battle Bond ${disp(s.species)}` };
function teamStates(s, mega = 'both') {
  const b = teamMon(s, false), on = k => SPD.show[k] !== false, out = [];
  if (!s.mega) out.push({ m: b, line: '' });
  else if (mega === 'both') { if (on('pre')) out.push({ m: b, line: 'before Mega Evolving' }); if (on('mega')) out.push({ m: teamMon(s, true), line: '' }); }
  else { out.push({ m: teamMon(s, mega), line: '' }); const k = mega ? 'pre' : 'mega'; if (on(k)) out.push({ m: teamMon(s, !mega), line: mega ? 'before Mega Evolving' : '', extra: STATE_LABEL[k](s) }); }
  if (STATE_HAS.unburden(s) && on('unburden')) out.push({ m: b, line: '', unburden: true, extra: STATE_LABEL.unburden(s) });
  if (STATE_HAS.bond(s) && on('bond')) out.push({ m: { ...b, boosts: { ...b.boosts, spe: (b.boosts?.spe || 0) + 1 } }, line: '+1 after a Battle Bond KO', extra: STATE_LABEL.bond(s) });
  return out;
}
const stateChips = keys => keys.filter(k => team.some(STATE_HAS[k])).map(k => `<button class="tgl sm" data-sv="${k}" aria-pressed="${SPD.show[k] !== false}">${esc(STATE_LABEL[k](team.find(STATE_HAS[k])))}</button>`).join('');
// "outspeeds 4 of yours": how many of the other side's speeds this one moves before. Trick Room flips it.
function vsLine(v, others, tr, noun) {
  if (!others.length) return '';
  const n = others.filter(x => tr ? v < x : v > x).length, t = others.filter(x => x === v).length, meta = noun === 'meta sets';
  if (n === others.length) return `${tr ? 'moves before' : 'outspeeds'} ${meta ? 'all meta sets' : 'all of ' + noun}`;
  if (!n && !t) return `${tr ? 'moves after' : 'slower than'} ${meta ? 'all meta sets' : 'all of ' + noun}`;
  return `${tr ? 'moves before' : 'outspeeds'} ${n} of ${meta ? others.length + ' meta sets' : noun}${t ? `, ties ${t}` : ''}`;
}
// The speed order both tabs draw: yours left (violet), theirs right (orange edge), one move order from the top.
// Equal speeds share a row, so a tie between the sides sits side by side. Entry: { side, sp, v, line, cls, est }.
function speedLanes(list, tr) {
  const vs = [...new Set(list.map(e => e.v))].sort((a, b) => tr ? a - b : b - a);
  const ent = e => `<div class="so-m ${e.side}${e.cls ? ' ' + e.cls : ''}">${spr(e.sp, 34, { align: 'center' })}<span><b>${esc(disp(e.sp))}</b><span class="vh"> (${e.side === 'us' ? 'yours' : 'theirs'}), Speed ${e.v}${e.est ? ', estimated' : ''}.</span>${e.line ? `<small>${esc(e.line)}</small>` : ''}</span></div>`;
  const rows = vs.map(v => { const u = list.filter(e => e.v === v && e.side === 'us'), t = list.filter(e => e.v === v && e.side !== 'us'), tie = u.length && t.length;
    return `<div class="so-r${tie ? ' tie' : ''}"><div class="so-l us">${u.map(ent).join('')}</div><div class="so-v num" aria-hidden="true">${v}${tie ? '<small>tie</small>' : ''}</div><div class="so-l them">${t.map(ent).join('')}</div></div>`; }).join('');
  return `<div class="so"><div class="so-r so-hd" aria-hidden="true"><span>Yours</span><span>Speed</span><span>Theirs</span></div>${rows}</div>`;
}
function speedEntries() {
  const w = SPD.weather, oUs = { tailwind: SPD.ourTW, weather: w }, oThem = { tailwind: SPD.theirTW, stage: SPD.icy ? -1 : 0, weather: w };
  const us = team.flatMap(s => teamStates(s, 'both').map(st => { const o = { ...oUs, unburden: !!st.unburden }; return { m: st.m, v: Calc.speedOf(st.m, o), o, pre: st.line }; }));
  const them = [];
  KEYS.forEach(k => {
    const t = THREATS[k], m = threatMon(k), u = usageOf(k), est = Calc.speedOf(m, oThem);
    them.push({ m, v: est, o: oThem, meta: true, pre: `${t.nature}, ${t.sp[5]} Spe SP (est.)${u ? ' · ' + u.toFixed(1) + '% usage' : ''}` });
    if (SPD.all) [['Timid', 32, 'max speed, + nature'], ['Hardy', 32, 'max speed, neutral'], ['Hardy', 0, 'no speed investment'], ['Brave', 0, 'minimum speed (Trick Room)']].forEach(([nat, sp, lbl]) => {
      const bm = { ...m, nature: nat, sp: [...m.sp.slice(0, 5), sp], item: m.item === 'Choice Scarf' ? '(none)' : m.item }, v = Calc.speedOf(bm, oThem);
      if (v !== est) them.push({ m: bm, v, o: oThem, pre: 'benchmark: ' + lbl, cls: 'bench' });
    });
  });
  if (SPD.theirBase) { // the base form of each Mega meta set, for when they don't Mega Evolve
    const have = new Set(KEYS.map(k => THREATS[k].species));
    KEYS.forEach(k => { const sp = THREATS[k].species, b = megaBase(sp); if (!isMega(sp) || have.has(b)) return; have.add(b); const m = formSet(b); if (m) them.push({ m, v: Calc.speedOf(m, oThem), o: oThem, pre: `no Mega: ${m.nature}, ${m.sp[5]} Spe SP (est.)`, cls: 'bench' }); });
  }
  if (SPD.custom && DEX[SPD.custom.species]) {
    const c = SPD.custom, m = { species: c.species, nature: c.nature, sp: [0, 0, 0, 0, 0, +c.spe || 0], item: c.scarf ? 'Choice Scarf' : '', boosts: {} }, o = { tailwind: c.tw };
    them.push({ m, v: Calc.speedOf(m, o), o, pre: `your check: ${c.nature}, ${c.spe} Spe SP`, cls: 'hit' });
  }
  const metaV = them.filter(e => e.meta).map(e => e.v);
  return [...us.map(e => ({ side: 'us', sp: e.m.species, v: e.v, line: [e.pre, ...speedNotes(e.m, e.o), vsLine(e.v, metaV, SPD.tr, 'meta sets')].filter(Boolean).join(' · ') })),
    ...them.map(e => ({ side: 'them', sp: e.m.species, v: e.v, cls: e.cls, est: e.m.guess, line: [e.pre, ...speedNotes(e.m, e.o)].filter(Boolean).join(' · ') }))];
}
function renderSpeed(focusSel) {
  const tg = (k, l, t) => `<button class="tgl" data-s="${k}" aria-pressed="${!!SPD[k]}"${t ? ` title="${esc(t)}"` : ''}>${l}</button>`;
  const c = SPD.custom || { species: 'Garchomp', nature: 'Jolly', spe: 32, scarf: false, tw: false };
  view.innerHTML = `
  <div class="lead-in"><h2>Speed tiers</h2><p class="lede">Your team (left, violet) against every meta set (right) in one move order, ${SPD.tr ? '<b>slowest first under Trick Room</b>' : 'fastest first'}. Equal speeds share a row. Priority moves (Fake Out, Water Shuriken, Grassy Glide, Sucker Punch, Prankster Tailwind) skip this order. Meta spreads are estimates.</p></div>
  <div class="fieldbar">${tg('ourTW', 'Your Tailwind', 'Doubles your side\'s Speed')}${tg('theirTW', 'Their Tailwind', 'Doubles their side\'s Speed')}${tg('icy', 'Icy Wind hit them (−1)')}${tg('tr', 'Trick Room', 'Slowest moves first')}
   <label class="f">Weather<select id="spW">${[['none', 'None'], ['sun', 'Sun'], ['rain', 'Rain'], ['sand', 'Sand'], ['snow', 'Snow']].map(([v, l]) => `<option value="${v}"${SPD.weather === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
  <div class="megabar spopts"><div class="qp"><span class="qpl">Your speed states (each is its own row)</span><div class="qprow">${stateChips(['pre', 'mega', 'unburden', 'bond'])}</div></div>
   <div class="qp"><span class="qpl">Extra rows for them</span><div class="qprow">${tg('theirBase', 'Non-Mega forms', 'The base form of each Mega meta set, for when they don\'t Mega Evolve')}${tg('all', 'Speed benchmarks', 'Max speed, neutral, no investment and minimum speed for every meta set')}</div></div></div>
  <div class="panel checker"><div class="ck-spr" id="ckSpr">${spr(c.species, 64, { align: 'center' })}</div>
    <label class="f grow">Check any Pokémon<input id="cSp" value="${esc(disp(c.species))}"></label>
    <label class="f">Nature<select id="cNat">${natOpts(c.nature)}</select></label>
    <label class="f">Spe SP<input type="number" id="cSpe" min="0" max="32" value="${c.spe}"></label>
    <label class="chk"><input type="checkbox" id="cScarf" ${c.scarf ? 'checked' : ''}> Scarf</label>
    <label class="chk"><input type="checkbox" id="cTw" ${c.tw ? 'checked' : ''}> Tailwind</label>
    <button id="cAdd" class="pri">Place in the order</button>${SPD.custom ? '<button id="cClr">Clear</button>' : ''}
  </div>
  <div class="panel sopanel">${speedLanes(speedEntries(), SPD.tr)}</div>`;
  $$('[data-s]', view).forEach(b => b.onclick = () => { SPD[b.dataset.s] = !SPD[b.dataset.s]; saveSPD(); renderSpeed(`[data-s="${b.dataset.s}"]`); });
  $$('[data-sv]', view).forEach(b => b.onclick = () => { SPD.show[b.dataset.sv] = SPD.show[b.dataset.sv] === false; saveSPD(); renderSpeed(`[data-sv="${b.dataset.sv}"]`); });
  $('#spW').onchange = e => { SPD.weather = e.target.value; saveSPD(); renderSpeed('#spW'); };
  let picked = c.species;
  acSpecies($('#cSp'), n => { picked = n; $('#ckSpr').innerHTML = spr(n, 64, { align: 'center' }); const k = exactThreat(n); if (k) { $('#cNat').value = THREATS[k].nature; $('#cSpe').value = THREATS[k].sp[5]; } });
  $('#cAdd').onclick = () => {
    SPD.custom = { species: picked, nature: $('#cNat').value, spe: Math.max(0, Math.min(32, +$('#cSpe').value || 0)), scarf: $('#cScarf').checked, tw: $('#cTw').checked };
    saveSPD(); renderSpeed(); $('.so-m.hit')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  if ($('#cClr')) $('#cClr').onclick = () => { SPD.custom = null; saveSPD(); renderSpeed(); };
  if (focusSel) $(focusSel)?.focus({ preventScroll: true });
}

/* =========================================================
   DAMAGE CALC
   ========================================================= */
const CS = store.get('calc2', null) || { a: teamMon(teamById('heatran'), true), d: threatMon('drago'), sel: 0, presetA: 't1m', presetD: 'm:drago',
  field: { weather: 'none', terrain: 'none', screenA: 'none', screenD: 'none', crit: false, spread: true, helpingHand: false, fainted: 0, bp: '' } };
const saveCalc = () => store.set('calc2', CS);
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
function loadSpecies(side, name) {
  const P = 'preset' + side.toUpperCase();
  const ti = team.findIndex(s => s.species === name || s.mega === name);
  if (ti >= 0) { CS[side] = teamMon(team[ti], team[ti].mega === name); CS[P] = 't' + ti + (team[ti].mega === name ? 'm' : ''); toast(`Loaded your ${disp(name)}`); return; }
  const k = exactThreat(name);
  if (k) { CS[side] = threatMon(k); CS[P] = 'm:' + k; toast(`Loaded the common ${disp(name)} set`); return; }
  const m = CS[side]; m.species = name; m.ability = (ABIL[name] || [''])[0]; if (m.item === 'Mega Stone' && !/-Mega/.test(name)) m.item = '(none)';
  const known = [...Search.knownMoves(name).keys()]; m.moves = known.length ? known.slice(0, 4) : m.moves;
  CS[P] = '';
}
// One-click rows: your six (your Mega as the "Your Mega" switch in Team preview has it) and the opponents entered in Team preview.
function quickPicks(side) {
  const P = CS['preset' + side.toUpperCase()] || '', cur = CS[side].species;
  const mine = team.map((s, i) => { const sp = myMon(s).species; return `<button class="sprb" data-qp="t${i}" aria-pressed="${P.startsWith('t' + i)}" aria-label="Load your ${esc(disp(sp))}" title="Your ${esc(disp(sp))}">${spr(sp, 36, { align: 'center' })}</button>`; }).join('');
  const theirs = PV.map((n, i) => { const m = n ? pvMon(i) : null; return m ? `<button class="sprb" data-qp="p${i}" aria-pressed="${!P.startsWith('t') && m.species === cur}" aria-label="Load their ${esc(disp(m.species))}" title="Their ${esc(disp(m.species))}${m.guess ? ' (guessed set)' : ''}">${spr(m.species, 36, { align: 'center' })}</button>` : ''; }).join('');
  return `<div class="qps"><div class="qp"><span class="qpl">Your team</span><div class="qprow">${mine}</div></div>
    <div class="qp"><span class="qpl">Their team</span><div class="qprow">${theirs || '<a class="desc" href="#preview">Enter it in Team preview first</a>'}</div></div></div>`;
}
// Mega on/off for whatever is loaded on one side: one lime button per Mega form; pressing the lit one goes back to the base form.
function calcMegaBtns(m) {
  const b = megaBase(m.species), fs = megaForms(b); if (!fs.length) return '';
  return `<div class="mtog l cm">${fs.map(f => `<button class="tgl sm" data-cm="${esc(f)}" aria-pressed="${m.species === f}" aria-label="${esc(disp(f))}" title="${esc(m.species === f ? `Mega Evolved. Click for ${disp(b)}.` : `Mega Evolve into ${disp(f)}`)}">${esc(megaLbl(f))}</button>`).join('')}<span class="desc">${isMega(m.species) ? 'Mega Evolved' : 'Base form'}</span></div>`;
}
// Switch one side between base form and a Mega, keeping its boosts, HP and status.
// Your team uses its own set (and moves the "Your Mega" switch); a meta or guessed set uses that form's set; a custom one keeps its moves and spread.
function calcMega(side, form) {
  const P = 'preset' + side.toUpperCase(), m = CS[side], to = form || megaBase(m.species), pr = CS[P] || '';
  if (to === m.species || !DEX[to]) return;
  let n, np = '';
  const ti = pr[0] === 't' ? +pr[1] : -1, s = team[ti];
  if (s && (s.mega === to || s.species === to)) { const on = s.mega === to; n = teamMon(s, on); np = 't' + ti + (on ? 'm' : ''); PQ.myMega = on; savePQ(); }
  else if (pr.startsWith('m:') || m.guess || m.from) { n = formSet(to); np = n.key ? 'm:' + n.key : ''; }
  else {
    n = clone(m); n.species = to; n.ability = (ABIL[to] || [m.ability])[0];
    if (isMega(to)) n.item = 'Mega Stone'; else if (n.item === 'Mega Stone') n.item = [...Search.commonItems(to).keys()].find(x => x !== 'Mega Stone') || '(none)';
  }
  n.boosts = clone(m.boosts || {}); n.hpPct = m.hpPct ?? 100; n.status = m.status || '';
  CS[side] = n; CS[P] = np; saveCalc();
}
function sidePanel(side) {
  const m = CS[side], st = Calc.statsOf(m) || {}, tot = (m.sp || []).reduce((a, b) => a + b, 0);
  const bo = k => `<select data-k="boost-${k}" aria-label="${STAT_LABEL[k]} boost">${[6,5,4,3,2,1,0,-1,-2,-3,-4,-5,-6].map(n => `<option value="${n}"${(m.boosts?.[k] || 0) === n ? ' selected' : ''}>${n > 0 ? '+' + n : n}</option>`).join('')}</select>`;
  return `<div class="panel side" data-side="${side}">
   <div class="sidehd">${spr(m.species, 64, { align: 'center' })}<div class="grow"><label class="f">${side === 'a' ? 'Attacker' : 'Defender'}<input data-ac="species" value="${esc(disp(m.species))}"></label><div class="tys">${types(m.species)} <span class="tag">Speed ${Calc.speedOf(m)}</span></div></div></div>
   ${calcMegaBtns(m)}
   ${quickPicks(side)}
   <label class="f">Load a set<select data-k="preset">${presetOptions(CS['preset' + side.toUpperCase()])}</select></label>
   <div class="fields">
    <label class="f wide">Nature<select data-k="nature">${natOpts(m.nature)}</select></label>
    <label class="f wide">Item<input data-ac="item" value="${esc(m.item || '(none)')}"></label>
    <label class="f wide">Ability<select data-k="ability">${opts(abilityList(m.species, m.ability), m.ability)}</select></label>
    <label class="f">Status<select data-k="status">${[['', 'Healthy'], ['brn', 'Burned'], ['psn', 'Poisoned'], ['par', 'Paralysed']].map(([v, l]) => `<option value="${v}"${(m.status || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="f">HP %<input type="number" data-k="hpPct" min="1" max="100" value="${m.hpPct ?? 100}"></label>
   </div>
   <div class="sptab"><span class="tag">Stat</span><span class="tag">SP</span><span class="tag">Value</span><span class="tag">Boost</span>
    ${STATS.map((k, i) => `<strong>${STAT_LABEL[k]}</strong><input type="number" min="0" max="32" data-k="sp${i}" value="${m.sp[i]}" aria-label="${STAT_LABEL[k]} stat points"><span class="num" data-stat="${side}${k}">${st[k] ?? ''}</span>${k === 'hp' ? '<span></span>' : bo(k)}`).join('')}
    <span class="tot" data-tot="${side}">${tot}/66 SP${tot > 66 ? ' — over 66' : ''}</span></div>
   <div class="fields mvin">${[0, 1, 2, 3].map(j => `<input data-ac="move" data-j="${j}" value="${esc(m.moves?.[j] || '')}" aria-label="Move ${j + 1}" placeholder="Move ${j + 1}">`).join('')}</div>
  </div>`;
}
function fieldFor(dir) {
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
const hpCol = p => p > 50 ? 'var(--hp-g)' : p > 20 ? 'var(--hp-y)' : 'var(--hp-r)';
function scene(A, D, r) {
  const dHP = D.hpPct ?? 100, aHP = A.hpPct ?? 100;
  let lo = dHP, hi = dHP;
  if (r && !r.immune && !r.blocked) { lo = Math.max(0, dHP - r.maxPct); hi = Math.max(0, dHP - r.minPct); }
  const txt = !r ? '' : r.immune ? 'No effect' : r.blocked ? 'Blocked' : hi <= 0 ? 'Knocked out by every roll' : lo <= 0 ? `KO on some rolls · up to ${hi.toFixed(1)}% left` : `${lo.toFixed(1)}–${hi.toFixed(1)}% HP left`;
  return `<div class="scene" aria-label="Battle preview">
    <div class="pad pf"></div><div class="pad pa"></div>
    <div class="mon-f">${spr(D.species, 118)}</div>
    <div class="mon-a">${spr(A.species, 140, { back: true })}</div>
    <div class="hpbox hf"><div class="hpn"><b>${esc(disp(D.species))}</b><span>Lv50</span></div><div class="hp"><i class="left" style="width:${lo}%;background:${hpCol(lo)}"></i><i class="rng" style="left:${lo}%;width:${hi - lo}%;--hc:${hpCol(hi)}"></i></div><div class="hpt">${esc(txt)}</div></div>
    <div class="hpbox ha"><div class="hpn"><b>${esc(disp(A.species))}</b><span>Lv50</span></div><div class="hp"><i class="left" style="width:${aHP}%;background:${hpCol(aHP)}"></i></div><div class="hpt">${Calc.statsOf(A).hp} HP${aHP < 100 ? ' · at ' + aHP + '%' : ''}</div></div>
  </div>`;
}
// F: optional field (the Team preview quick calc passes its own); without it the calc tab's field and selection apply.
function moveButtons(A, D, dir, F) {
  return (A.moves || []).filter(Boolean).map((m, j) => {
    const mv = MOVES[m]; if (!mv) return '';
    const r = Calc.damage(A, D, m, F || fieldFor(dir));
    const dotc = `<span class="mvdot sm" style="--c:${TYPE_COLORS[mv.type]}">${mv.cat === 'P' ? 'P' : mv.cat === 'S' ? 'S' : '·'}</span>`;
    if (!r) return `<button class="mvb" disabled><span class="mvn">${dotc}${esc(m)}</span><span class="pct">status</span></button>`;
    const j2 = (A.moves || []).indexOf(m);
    return `<button class="mvb" data-dir="${dir}" data-j="${j2}"${F ? '' : ` aria-pressed="${dir === 'ad' && CS.sel === j2}"`}><span class="mvn">${dotc}${esc(m)}</span><span class="pct">${pct(r)}</span>${dbar(r)}<span class="ko">${esc(r.ko)}${r.notes.length ? ' · ' + esc(r.notes[0]) : ''}</span></button>`;
  }).join('');
}
function resultsHTML() {
  const A = CS.a, D = CS.d;
  if (!DEX[A.species] || !DEX[D.species]) return '<div class="empty">Pick two Pokémon.</div>';
  if (!A.moves?.[CS.sel] || !MOVES[A.moves[CS.sel]] || MOVES[A.moves[CS.sel]].cat === 'St') CS.sel = Math.max(0, (A.moves || []).findIndex(m => MOVES[m] && MOVES[m].cat !== 'St'));
  const selMove = A.moves?.[CS.sel];
  const r = selMove ? Calc.damage(A, D, selMove, fieldFor('ad')) : null;
  const detail = r ? `
    <div class="rowb"><div class="big num">${r.immune ? 'No effect' : r.blocked ? 'Blocked' : `${r.minPct}–${r.maxPct}<small>%</small>`}</div><div class="koline">${esc(r.ko)}${r.immune || r.blocked ? '' : `<br><span class="desc">${r.min}–${r.max} of ${r.hp} HP</span>`}</div></div>
    <p class="desc">${esc(descLine(r))}</p>
    ${r.hitDist && r.hitDist.length > 1 ? `<p class="desc">${r.hitDist.map(([n]) => { const lo = r.hitRolls.slice(0, n).reduce((s, x) => s + x[0], 0), hi = r.hitRolls.slice(0, n).reduce((s, x) => s + x[15], 0); return `${n} hits ${(lo / r.hp * 100).toFixed(1)}–${(hi / r.hp * 100).toFixed(1)}%`; }).join(' · ')}</p>` : ''}
    ${r.immune || r.blocked ? '' : `<details class="rolls"><summary>All 16 damage rolls${r.hitRolls?.length > 1 ? ' (per hit)' : ''}</summary>${r.rolls.join(', ')}</details>`}
    ${r.notes.length ? `<ul class="clean notes">${r.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}` : '<p class="desc">Give the attacker a damaging move.</p>';
  const sa = Calc.speedOf(A), sd = Calc.speedOf(D);
  return `${scene(A, D, r)}
   <div class="row"><strong>${esc(disp(A.species))} → ${esc(disp(D.species))}</strong><span class="sp"></span><button id="swap" title="Swap attacker and defender">⇄ Swap</button></div>
   <div class="mvlist">${moveButtons(A, D, 'ad')}</div>
   <div class="detail">${detail}</div>
   <h3 class="rev">${spr(D.species, 32, { align: 'center' })} ${esc(disp(D.species))} hits back</h3>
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
function swapSides(sel) { [CS.a, CS.d] = [CS.d, CS.a]; [CS.presetA, CS.presetD] = [CS.presetD, CS.presetA]; [CS.field.screenA, CS.field.screenD] = [CS.field.screenD, CS.field.screenA]; CS.sel = sel; renderCalc(); }
function bindResults() {
  $('#swap').onclick = () => swapSides(0);
  $$('#res .mvb[data-dir]').forEach(b => b.onclick = () => { if (b.dataset.dir === 'ad') { CS.sel = +b.dataset.j; refreshCalc(); } else swapSides(+b.dataset.j); });
}
function renderCalc() {
  const f = CS.field, sel = (k, list) => `<select data-f="${k}" aria-label="${k}">${list.map(([v, l]) => `<option value="${v}"${f[k] === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
  const scr = [['none', 'No screens'], ['reflect', 'Reflect'], ['light', 'Light Screen'], ['veil', 'Aurora Veil']];
  view.innerHTML = `
  <div class="lead-in"><h2>Damage calculator</h2><p class="lede">Type any Pokémon — “zard y”, “m heatran”, “chomp” all work — and its common set loads. Move and item boxes suggest what that Pokémon actually runs first.</p></div>
  <div class="fieldbar">
   <label class="f">Weather${sel('weather', [['none', 'None'], ['sun', 'Sun'], ['rain', 'Rain'], ['sand', 'Sand'], ['snow', 'Snow']])}</label>
   <label class="f">Terrain${sel('terrain', [['none', 'None'], ['grassy', 'Grassy'], ['psychic', 'Psychic'], ['electric', 'Electric'], ['misty', 'Misty']])}</label>
   <label class="f">Attacker's side${sel('screenA', scr)}</label>
   <label class="f">Defender's side${sel('screenD', scr)}</label>
   <label class="f">Fainted allies<input type="number" min="0" max="5" data-f="fainted" value="${f.fainted || 0}" title="For Last Respects"></label>
   <label class="f">BP override<input type="number" min="0" max="300" data-f="bp" value="${f.bp || ''}" placeholder="—"></label>
   <label class="chk"><input type="checkbox" data-f="spread" ${f.spread ? 'checked' : ''}> Spread hits 2</label>
   <label class="chk"><input type="checkbox" data-f="crit" ${f.crit ? 'checked' : ''}> Crit</label>
   <label class="chk"><input type="checkbox" data-f="helpingHand" ${f.helpingHand ? 'checked' : ''}> Helping Hand</label>
  </div>
  <div class="calc">${sidePanel('a')}<div class="panel res" id="res"></div>${sidePanel('d')}</div>`;
  $('#res').innerHTML = resultsHTML(); bindResults();
  $$('[data-f]', view).forEach(el => el.addEventListener(el.type === 'number' ? 'input' : 'change', () => { CS.field[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; refreshCalc(); }));
  $$('.side', view).forEach(p => {
    const side = p.dataset.side, P = 'preset' + side.toUpperCase();
    acSpecies($('[data-ac="species"]', p), name => { loadSpecies(side, name); if (side === 'a') CS.sel = 0; renderCalc(); });
    $$('[data-qp]', p).forEach(b => b.onclick = () => {
      const v = b.dataset.qp, i = +v.slice(1);
      if (v[0] === 't') { CS[side] = myMon(team[i]); CS[P] = myPreset(i); toast(`Loaded your ${disp(CS[side].species)}`); }
      else { const m = pvMon(i); if (!m) return; CS[side] = m; CS[P] = pvPreset(m); toast(`Loaded their ${disp(m.species)}${m.guess ? ' (guessed set)' : ''}`); }
      if (side === 'a') CS.sel = 0; saveCalc(); renderCalc();
    });
    $$('[data-cm]', p).forEach(b => b.onclick = () => { calcMega(side, b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.cm); renderCalc(); $(`.side[data-side="${side}"] [data-cm="${CSS.escape(b.dataset.cm)}"]`)?.focus({ preventScroll: true }); });
    acItem($('[data-ac="item"]', p), () => CS[side].species, v => { CS[side].item = v; CS[P] = ''; refreshCalc(); });
    $$('[data-ac="move"]', p).forEach(inp => acMove(inp, () => CS[side].species, v => { const m = CS[side]; m.moves = m.moves || []; m.moves[+inp.dataset.j] = v; CS[P] = ''; refreshCalc(); }));
    const handler = e => {
      const k = e.target.dataset.k; if (!k) return; const v = e.target.value, m = CS[side];
      if (k === 'preset') { const n = loadPreset(v); if (n) { CS[side] = n; CS[P] = v; if (side === 'a') CS.sel = 0; renderCalc(); } return; }
      CS[P] = '';
      if (k.startsWith('sp')) m.sp[+k[2]] = Math.max(0, Math.min(32, +v || 0));
      else if (k.startsWith('boost-')) { m.boosts = m.boosts || {}; m.boosts[k.slice(6)] = +v; }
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
function matrix() {
  const s = MX.s, key = JSON.stringify([s.grassy, s.snow, s.veil, s.mega]);
  if (MX.cache.has(key)) return MX.cache.get(key);
  const F = { weather: s.snow ? 'snow' : 'none', terrain: s.grassy ? 'grassy' : 'none', spread: true };
  const ours = team.map(t => teamMon(t, s.mega));
  const rows = KEYS.map(k => {
    const t = threatMon(k);
    const they = ours.map(o => Calc.best(t, o, { ...F, screen: s.veil ? 'veil' : 'none' }));
    const we = ours.map(o => Calc.best(o, t, F));
    return { k, t, they, we, press: they.reduce((a, r) => a + Math.min(150, r ? r.maxPct : 0), 0) / 6, ans: Math.max(...we.map(r => r && !r.immune ? r.maxPct : 0)), spe: Calc.speedOf(t), u: usageOf(k) };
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
  view.innerHTML = `
  <div class="lead-in"><h2>Matchup matrix</h2><p class="lede">Every meta set against your six, best move per cell; spread moves assume two targets. Click a cell to open that exact calc.</p></div>
  <div class="fieldbar">
   <div class="seg" role="group" aria-label="Direction"><button data-mode="they" aria-pressed="${s.mode === 'they'}">How hard they hit you</button><button data-mode="we" aria-pressed="${s.mode === 'we'}">How hard you hit them</button></div>
   ${chk('mega', 'Mega Heatran')}${chk('grassy', 'Grassy Terrain')}${chk('snow', 'Snow')}${chk('veil', 'Aurora Veil on your side')}
   <label class="f">Sort<select id="mxSort">${[['usage', 'By usage'], ['threat', 'By threat to you'], ['speed', 'By speed']].map(([v, l]) => `<option value="${v}"${s.sort === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
  </div>
  <div class="legend"><span><i style="${heat(30, s.mode)}"></i>30%</span><span><i style="${heat(60, s.mode)}"></i>60%</span><span><i style="${heat(100, s.mode)}"></i>100%+</span><span>KO = guaranteed OHKO · ✱ = possible OHKO · Sash = Focus Sash holds</span></div>
  <div class="scroll panel mxwrap"><table class="hm">
   <thead><tr><th class="stick">Meta set</th><th class="r">Spe</th>${ours.map(o => `<th class="oc">${spr(o.species, 44, { align: 'center' })}<br>${esc(disp(o.species).replace('Alolan ', 'A-'))}<br><span class="tag">${Calc.speedOf(o)}</span></th>`).join('')}<th class="r">Hits you<br>(avg)</th><th class="r">Your<br>best</th></tr></thead>
   <tbody>${sorted.map(r => `<tr><td class="stick"><div class="mrow">${spr(r.t.species, 40, { align: 'center' })}<div><strong>${esc(disp(r.t.species))}</strong><br><span class="tag">${r.u ? r.u.toFixed(1) + '%' : 'match log'}</span> <span class="tag">${esc(r.t.item === 'Mega Stone' ? 'Mega' : r.t.item)}</span></div></div></td>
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
    const oursPreset = 't' + i + (s.mega && team[i].mega ? 'm' : '');
    CS.field = { ...CS.field, weather: s.snow ? 'snow' : 'none', terrain: s.grassy ? 'grassy' : 'none', spread: true, screenA: 'none', screenD: s.mode === 'they' && s.veil ? 'veil' : 'none' };
    if (s.mode === 'they') openCalc(threatMon(r.k), teamMon(team[i], s.mega), 'm:' + r.k, oursPreset, c.move);
    else openCalc(teamMon(team[i], s.mega), threatMon(r.k), oursPreset, 'm:' + r.k, c.move);
  });
}

/* =========================================================
   TEAM PREVIEW
   ========================================================= */
let PV = store.get('pv', ['', '', '', '', '', '']);
if (!Array.isArray(PV) || PV.length !== 6) PV = ['', '', '', '', '', ''];

/* ---------- Mega forms ----------
   Team preview shows base forms, and a team Mega Evolves at most one Pokémon.
   MEGA_BASE: Mega form -> the species shown at team preview. MEGA_FORMS: that species -> its Mega forms. */
const MEGA_BASE = {}, MEGA_FORMS = {};
Object.keys(DEX).forEach(n => {
  if (!/-Mega/.test(n)) return;
  let b = baseName(n);
  if (!DEX[b]) b = Object.keys(DEX).find(k => k.startsWith(b + '-') && !/-Mega/.test(k)); // Floette-Mega -> Floette-Eternal
  if (b) { MEGA_BASE[n] = b; (MEGA_FORMS[b] = MEGA_FORMS[b] || []).push(n); }
});
['Tatsugiri-Droopy', 'Tatsugiri-Stretchy'].forEach(n => { if (DEX[n] && MEGA_FORMS.Tatsugiri) MEGA_FORMS[n] = MEGA_FORMS.Tatsugiri; });
const isMega = n => !!MEGA_BASE[n];
const megaBase = n => MEGA_BASE[n] || n;
const megaForms = n => MEGA_FORMS[megaBase(n)] || [];
const megaLbl = f => { const m = f.match(/-Mega-([XYZ])$/); return m ? 'Mega ' + m[1] : 'Mega'; };
// The Mega form a species most likely uses: its meta set's form, else a form with a meta set, else the first.
const likelyForm = b => { const fs = megaForms(b), k = SPECIES_TO_THREAT[b]; return fs.find(f => k && THREATS[k].species === f) || fs.find(f => exactThreat(f)) || fs[0]; };
// How often it holds its Mega Stone (Pikalytics item %); 50 when there is no item data but its meta set is the Mega.
const megaChance = b => { if (!megaForms(b).length) return 0; const c = Search.commonItems(b).get('Mega Stone'); if (c != null) return c; const k = SPECIES_TO_THREAT[b]; return k && isMega(THREATS[k].species) ? 50 : 0; };
// The set for exactly this form: its own meta set; else the base <-> Mega meta set switched to this form; else a guessed set.
function formSet(sp) {
  if (!DEX[sp]) return null;
  const k = exactThreat(sp); if (k) return threatMon(k);
  const k2 = SPECIES_TO_THREAT[sp] || SPECIES_TO_THREAT[megaBase(sp)];
  if (k2 && !(isMega(sp) && isMega(THREATS[k2].species))) {
    const m = threatMon(k2); delete m.key;
    m.from = m.species; m.species = sp; m.ability = (ABIL[sp] || [m.ability])[0]; m.boosts = {};
    if (isMega(sp)) m.item = 'Mega Stone';
    else if (m.item === 'Mega Stone') m.item = [...Search.commonItems(sp).keys()].find(x => x !== 'Mega Stone') || '(none)';
    return m;
  }
  return guessSet(sp);
}
// The most likely set for a typed name: a base name maps to its meta set, which may be the Mega. A named Mega form is exactly that form.
function oppSet(name) {
  const n = (name || '').trim(); if (!n) return null;
  if (isMega(n)) return formSet(n);
  const k = SPECIES_TO_THREAT[n] || SPECIES_TO_THREAT[baseName(n)];
  if (k) return threatMon(k);
  if (DEX[n]) return guessSet(n);
  const b = Search.bestSpecies(n); return b ? oppSet(b) : null;
}
// Their Mega: { slot, form, user }. slot -1 = none. user = chosen by hand, so it stays put while you type the rest.
let PVM = store.get('pvm', null);
const savePV = () => { store.set('pv', PV); store.set('pvm', PVM); };
const pvMegaValid = () => PVM.slot >= 0 && !!PV[PVM.slot] && megaForms(PV[PVM.slot]).includes(PVM.form);
const pvForm = i => !PV[i] ? '' : PVM.slot === i && pvMegaValid() ? PVM.form : PV[i];
// Until you pick by hand, their Mega is the entered Pokémon that most often holds its stone (at least half the time).
function pvAutoMega() {
  if (PVM.user && (PVM.slot < 0 || pvMegaValid())) return;
  let best = -1, bc = 49;
  PV.forEach((b, i) => { const c = b ? megaChance(b) : 0; if (c > bc) { bc = c; best = i; } });
  PVM = best >= 0 ? { slot: best, form: likelyForm(PV[best]), user: false } : { slot: -1, form: '', user: false };
}
// Put a typed or pasted name in slot i. A Mega form ("m zard y") is stored as its base form and becomes their Mega.
function pvPut(i, name) {
  PV[i] = name ? megaBase(name) : '';
  if (isMega(name)) PVM = { slot: i, form: name, user: true };
  pvAutoMega();
}
// Load a whole list. For his games, their Mega is the one the game label names ("Mega Salamence").
function pvLoad(list, label) {
  PV = [...list.map(megaBase), '', '', '', '', '', ''].slice(0, 6);
  PVM = { slot: -1, form: '', user: false };
  list.forEach((n, i) => { if (i < 6 && isMega(n) && PVM.slot < 0) PVM = { slot: i, form: n, user: true }; });
  const lm = label && label.match(/Mega ([A-Z][\w-]*(?: [XYZ](?![\w]))?)/);
  if (lm && PVM.slot < 0) { const f = Search.bestSpecies('Mega ' + lm[1]), i = f && isMega(f) ? PV.indexOf(megaBase(f)) : -1; if (i >= 0) PVM = { slot: i, form: f, user: true }; }
  pvAutoMega(); savePV();
}
const pvSetMega = (i, f) => { PVM = PVM.slot === i && PVM.form === f ? { slot: -1, form: '', user: true } : { slot: i, form: f, user: true }; savePV(); };
{ // older saves stored Mega names in the slots ("Charizard-Mega-Y"); keep them as base form + their Mega
  const fresh = !PVM || typeof PVM.slot !== 'number';
  if (fresh) PVM = { slot: -1, form: '', user: false };
  PV = PV.map(n => DEX[n] ? n : (n && Search.bestSpecies(n)) || '')
    .map((n, i) => { if (isMega(n)) { if (PVM.slot < 0) PVM = { slot: i, form: n, user: true }; return megaBase(n); } return n; });
  if (fresh) pvAutoMega();
  savePV();
}
// Off-meta species (no meta set): its Pikalytics moves if it has any, otherwise one strong STAB move per type,
// with an offensive spread (fast ones max Speed, slow ones max HP). Shown as "guessed set" everywhere.
const GUESS_STAB = {
  P: { Normal: 'Double-Edge', Fire: 'Flare Blitz', Water: 'Liquidation', Electric: 'Wild Charge', Grass: 'Wood Hammer', Ice: 'Icicle Crash', Fighting: 'Close Combat', Poison: 'Poison Jab', Ground: 'High Horsepower', Flying: 'Brave Bird', Psychic: 'Zen Headbutt', Bug: 'U-turn', Rock: 'Rock Slide', Ghost: 'Shadow Claw', Dragon: 'Dragon Claw', Dark: 'Crunch', Steel: 'Iron Head', Fairy: 'Play Rough' },
  S: { Normal: 'Hyper Voice', Fire: 'Heat Wave', Water: 'Hydro Pump', Electric: 'Thunderbolt', Grass: 'Energy Ball', Ice: 'Ice Beam', Fighting: 'Focus Blast', Poison: 'Sludge Bomb', Ground: 'Earth Power', Flying: 'Air Slash', Psychic: 'Psychic', Bug: 'Bug Buzz', Rock: 'Power Gem', Ghost: 'Shadow Ball', Dragon: 'Draco Meteor', Dark: 'Dark Pulse', Steel: 'Flash Cannon', Fairy: 'Dazzling Gleam' }
};
function guessSet(name) {
  const sp = name === 'Palafin' ? 'Palafin-Hero' : name, bs = DEX[sp].bs, ab = (ABIL[sp] || [''])[0], fast = bs[5] >= 70;
  const ph = bs[1] * (['Huge Power', 'Pure Power'].includes(ab) ? 2 : 1) > bs[3]; // ties go special (Torkoal, Klefki)
  const known = [...Search.knownMoves(sp).keys()].filter(m => MOVES[m] && MOVES[m].cat !== 'St').slice(0, 3);
  const moves = known.length ? known : DEX[sp].types.map(t => GUESS_STAB[ph ? 'P' : 'S'][t]).filter(m => MOVES[m]);
  const sps = [fast ? 2 : 32, 0, 0, 0, fast ? 0 : 2, fast ? 32 : 0]; sps[ph ? 1 : 3] = 32;
  return { species: sp, item: [...Search.commonItems(sp).keys()][0] || '(none)', ability: ab, nature: fast ? (ph ? 'Jolly' : 'Timid') : (ph ? 'Adamant' : 'Modest'),
    sp: sps, moves: [...new Set([...moves, 'Protect'])], boosts: {}, hpPct: 100, status: '', guess: true };
}
function analyse(list) {
  const sets = list.filter(Boolean);
  const megaTran = teamMon(teamById('heatran'), true);
  const typed = sets.map(s => ({ s, t: DEX[s.species].types, n: s.species }));
  const inList = list => typed.filter(x => list.includes(x.n) || list.includes(baseName(x.n)) || list.includes(x.s.u));
  const F = { ...NEUTRAL }, flags = [];
  const sun = inList(DETECT.sun), rain = inList(DETECT.rain), sand = inList(DETECT.sand), snow = inList(DETECT.snow);
  const weather = [...sun, ...rain, ...sand];
  const ghosts = typed.filter(x => x.t.includes('Ghost')), dragons = typed.filter(x => x.t.includes('Dragon')), steels = typed.filter(x => x.t.includes('Steel')), flyers = typed.filter(x => x.t.includes('Flying'));
  const tr = inList(DETECT.trickRoom), tw = inList(DETECT.tailwind), intim = typed.filter(x => x.s.ability === 'Intimidate' || DETECT.intimidate.includes(baseName(x.n)));
  const blockers = typed.filter(x => ['Armor Tail', 'Queenly Majesty'].includes(x.s.ability)), psyT = inList(DETECT.psychicTerrain);
  const zozo = inList(DETECT.dondozo), oppTran = typed.filter(x => baseName(x.n) === 'Heatran');
  const tranAnswers = sets.filter(s => { const r = Calc.best(s, megaTran, F); return r && r.minPct >= 100; });
  const names2 = xs => xs.map(x => disp(x.n || x.species)).join(', ');
  if (sun.length) flags.push(['hot', 'Sun: ' + names2(sun)]);
  if (rain.length) flags.push(['hot', 'Rain: ' + names2(rain)]);
  if (sand.length) flags.push(['hot', 'Sand: ' + names2(sand)]);
  if (snow.length) flags.push(['', 'Their snow: ' + names2(snow)]);
  if (tr.length) flags.push(['hot', 'Trick Room: ' + names2(tr)]);
  if (tw.length) flags.push(['', 'Tailwind: ' + names2(tw)]);
  if (blockers.length) flags.push(['hot', 'Blocks priority (Fake Out, Water Shuriken, Grassy Glide): ' + names2(blockers)]);
  if (psyT.length) flags.push(['hot', 'Psychic Terrain blocks your priority: ' + names2(psyT)]);
  if (intim.length) flags.push(['', `Intimidate ×${intim.length}`]);
  flags.push([ghosts.length ? 'hot' : 'ok', ghosts.length ? 'Ghosts wall Sneasler: ' + names2(ghosts) : 'No Ghost types — Sneasler is free to sweep']);
  if (zozo.length) flags.push(['hot', 'Dondozo: bring Ninetales over Heatran']);
  if (oppTran.length) flags.push(['ok', 'Opposing Heatran: Sneasler and High Horsepower pressure it']);
  flags.push([tranAnswers.length >= 3 ? 'hot' : '', `Guaranteed OHKO on Mega Heatran: ${tranAnswers.length ? tranAnswers.map(s => disp(s.species)).join(', ') : 'none'}`]);
  if (dragons.length) flags.push(['', 'Dragons for Latias: ' + names2(dragons)]);
  if (steels.length) flags.push(['', 'Steel types wall Latias: ' + names2(steels)]);
  if (flyers.length) flags.push(['', 'Flying (Rillaboom weakness, Ground-immune): ' + names2(flyers)]);

  const value = ids => {
    const ours = ids.map(id => teamMon(teamById(id), true)); let off = 0, def = 0;
    for (const s of sets) {
      off += Math.min(1, Math.max(...ours.map(o => { const r = Calc.best(o, s, F); return r && !r.immune ? r.maxPct : 0; })) / 100);
      def += ours.reduce((a, o) => { const r = Calc.best(s, o, F); return a + Math.min(1, r ? r.maxPct / 100 : 0); }, 0) / ours.length;
    }
    const n = Math.max(1, sets.length); return 10 * off / n - 3 * def / n;
  };
  const pickBest = (fixed, choices) => choices.map(c => ({ c, v: value([...fixed, c]) })).sort((a, b) => b.v - a.v)[0].c;
  const res = [];
  { const last = pickBest(['greninja', 'heatran', 'rillaboom'], ['latias', 'sneasler']); const ids = ['greninja', 'heatran', 'rillaboom', last];
    const why = ['His default mode: fast Icy Wind + Heat Wave pressure from turn 1']; let sc = 2.5;
    if (!weather.length) { sc += 1; why.push('No opposing weather to fight'); }
    if (tranAnswers.length >= 3) { sc -= 1.5; why.push('Several of their Pokémon OHKO Heatran — consider it in the back'); }
    if (blockers.length) { sc -= 1; why.push('Priority blockers stop Water Shuriken / Fake Out'); }
    why.push(last === 'latias' ? 'Latias in the back for speed control' : 'Sneasler in the back for burst damage');
    res.push({ c: COMBOS[0], ids, lead: ['greninja', 'heatran'], sc: sc + value(ids), why }); }
  { const ids = ['greninja', 'heatran', 'latias', 'ninetales'], why = []; let sc = 0;
    if (weather.length) { sc += 4; why.push('They have weather (' + names2(weather) + ') — Ninetales takes it back'); }
    else if (snow.length) { sc += 2; why.push('Their snow (' + names2(snow) + '): Ninetales re-sets it last and keeps Veil up'); }
    else { sc -= 1; why.push('No weather to steal'); }
    if (tr.length) { sc += 0.5; why.push('Aurora Veil helps you survive a Trick Room turn'); }
    res.push({ c: COMBOS[1], ids, lead: ['greninja', 'heatran'], sc: sc + value(ids), why }); }
  { const lead1 = pickBest(['latias', 'sneasler'], ['greninja', 'rillaboom']); const swap = zozo.length;
    const ids = [lead1, 'latias', swap ? 'ninetales' : 'heatran', 'sneasler'], why = []; let sc = 0;
    if (dragons.length) { sc += Math.min(2, dragons.length * 0.8); why.push('Latias can pressure their Dragons'); }
    if (tranAnswers.length >= 3) { sc += 1.5; why.push('Heatran stays in the back until their answers are gone'); }
    if (tw.length || tr.length) { sc += 0.5; why.push('Early Tailwind contests their speed control'); }
    if (swap) { sc += 3.5; why.push('Dondozo present: his rule is Ninetales in for Heatran'); }
    if (steels.length >= 2) { sc -= 1; why.push('Steel types wall Latias'); }
    res.push({ c: COMBOS[2], ids, lead: [lead1, 'latias'], sc: sc + value(ids), why }); }
  { const last = pickBest(['rillaboom', 'sneasler', 'heatran'], ['greninja', 'latias', 'ninetales']); const ids = ['rillaboom', 'sneasler', 'heatran', last], why = []; let sc = 0;
    if (!ghosts.length) { sc += 3; why.push('No Ghost types to wall a +2 Sneasler'); } else { sc -= 1.5 * ghosts.length; why.push('Ghost types wall Sneasler (' + names2(ghosts) + ')'); }
    if (oppTran.length) { sc += 2; why.push('Lots of pressure on their Heatran'); }
    if (intim.length) { sc -= intim.length; why.push('Intimidate blunts Sneasler'); }
    if (blockers.length) { sc -= 2; why.push('Armor Tail / Queenly Majesty stop Fake Out'); }
    if (sets.some(s => s.ability === 'Unaware')) { sc -= 1; why.push('Unaware ignores Swords Dance boosts'); }
    res.push({ c: COMBOS[3], ids, lead: ['rillaboom', 'sneasler'], sc: sc + value(ids), why }); }
  res.sort((a, b) => b.sc - a.sc);
  const ours = team.map(t => teamMon(t, true));
  const table = sets.map(s => ({ s, spe: Calc.speedOf(s),
    ans: ours.map(o => Calc.best(o, s, F)).filter(r => r && !r.immune).sort((a, b) => b.maxPct - a.maxPct)[0],
    dang: ours.map(o => Calc.best(s, o, F)).filter(Boolean).sort((a, b) => b.maxPct - a.maxPct)[0] }));
  const bases = new Set(sets.map(s => megaBase(s.species)));
  const similar = GAMES.map(g => ({ g, n: g.opp.filter(o => bases.has(megaBase(o))).length })).filter(x => x.n >= 3).sort((a, b) => b.n - a.n);
  const wxs = [['sun', 'Sun', sun], ['rain', 'Rain', rain], ['sand', 'Sand', sand]].filter(x => x[2].length);
  const wx = wxs.length ? { w: wxs[0][0], who: names2(wxs[0][2]), also: wxs.slice(1).map(x => `${x[1]} (${names2(x[2])})`).join(', ') } : { w: 'none', who: '', also: '' };
  return { sets, flags, res, table, similar, wx };
}
// Mega on/off buttons for slot i, one per Mega form (Charizard gets Mega X and Mega Y). Lime = their Mega.
const megaBtns = (i, cls = '', at = 'tile') => { const b = PV[i], sp = pvForm(i); return megaForms(b).map(f => `<button class="tgl ${cls}" data-mg="${i}" data-mf="${esc(f)}" data-at="${at}" aria-pressed="${sp === f}" aria-label="${esc(disp(f))}" title="${esc(sp === f ? `${disp(f)} is their Mega. Click to turn it off.` : `Make ${disp(f)} their Mega`)}">${esc(megaLbl(f))}</button>`).join(''); };
function tile(v, i) {
  const sp = pvForm(i), mb = v ? megaBtns(i) : '';
  return `<div class="tile ${sp ? 'filled' : ''}">${sp ? `<button class="tcalc" data-q="${i}" aria-label="Calc ${esc(disp(sp))} against your team" title="Calc against your team">${spr(sp, 76)}<span class="tag">Calc</span></button>` : `<span class="spr ph" style="width:76px;height:76px">${i + 1}</span>`}
    <input data-p="${i}" value="${v ? esc(disp(v)) : ''}" placeholder="Pokémon ${i + 1}" aria-label="Opponent ${i + 1}">
    <div class="tys">${sp ? types(sp) : '&nbsp;'}</div>${mb ? `<div class="mtog">${mb}</div>` : ''}${sp ? `<button class="tinfo" data-pi="${i}" aria-expanded="${pvInfoOpen(i)}" aria-controls="pvInfo" title="Moves, stats, nature and abilities">${glanceHTML(i)}</button>` : ''}${sp ? `<button class="x" data-x="${i}" aria-label="Clear slot ${i + 1}">×</button>` : ''}</div>`;
}
function megaNote() {
  if (pvMegaValid()) return `Their Mega: <b>${esc(disp(PVM.form))}</b>${PVM.user ? '' : ' (most likely)'}. One Mega per team: press Mega on another tile to switch, or press it again for none. The advisor, calcs and speed order follow it.`;
  return PV.some(b => b && megaForms(b).length) ? 'No Mega picked: everything is calculated in its base form. Press Mega on a tile to choose their Mega.' : '';
}
function fillFrom(i, list) { list.forEach((n, j) => { if (i + j < 6) pvPut(i + j, n); }); savePV(); }
// Re-render the preview after a Mega change and put focus back on the button that was pressed.
function pvMegaClick(b) {
  const sel = `[data-mg="${b.dataset.mg}"][data-mf="${CSS.escape(b.dataset.mf)}"][data-at="${b.dataset.at}"]`;
  if (b.dataset.mf) pvSetMega(+b.dataset.mg, b.dataset.mf); else { PVM = { slot: -1, form: '', user: true }; savePV(); }
  renderPreview(); $(sel)?.focus({ preventScroll: true });
}
function renderPreview(focusSlot) {
  const ex = [...GAMES.map(g => [`g${g.n}`, `His game ${g.n}: ${g.label}`]), ...TOP_TEAMS.map((t, i) => [`t${i}`, `Top team: ${t[0]} (${t[1]})`])];
  view.innerHTML = `
  <div class="lead-in"><h2>Team preview advisor</h2><p class="lede">Type or paste their six. Each pick re-scores Cybertron's four leads with his rules plus live damage calcs, and shows who answers what. Tap the ability line under a Pokémon for its moves, nature, abilities and stats.</p></div>
  <div class="panel pvp">
   <div class="row"><h3>Their team</h3><span class="sp"></span>
     <button id="pvPasteBtn" aria-expanded="false">Paste a team</button>
     <select id="pvEx" aria-label="Load an example"><option value="">Load an example…</option>${ex.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select>
     <button id="pvClear">Clear</button></div>
   <div id="pvPaste" hidden><textarea id="pvTxt" rows="4" placeholder="Pokémon names separated by commas or new lines, or a full Showdown / Pokepaste export"></textarea><div class="row"><button id="pvFill" class="pri">Fill the slots</button><span class="desc">Tip: pasting a list straight into any slot works too.</span></div></div>
   <div class="opp">${PV.map(tile).join('')}</div>
   <p class="desc pvmn">${megaNote()}</p>
   <div id="pvInfo" class="pvinfo" role="region" aria-label="Set and stats" hidden></div>
  </div>
  <div id="pvOut"></div>`;
  const taken = i => new Set(PV.flatMap((b, j) => j !== i && b ? [b, ...megaForms(b)] : []));
  $$('[data-p]', view).forEach(inp => {
    const i = +inp.dataset.p;
    acSpecies(inp, name => {
      pvPut(i, name); savePV();
      const next = PV.findIndex((v, j) => !v && j > i), wrap = PV.findIndex(v => !v);
      renderPreview(next >= 0 ? next : wrap);
    }, { exclude: () => taken(i), allowEmpty: true,
      onPaste: (e, el) => { const t = (e.clipboardData || window.clipboardData).getData('text'); if (/[,\n;/]/.test(t)) { e.preventDefault(); const list = Search.parseTeam(t); if (list.length) { fillFrom(i, list); toast(`Filled ${list.length} Pokémon`); renderPreview(); } } } });
  });
  $$('[data-x]', view).forEach(b => b.onclick = () => { if (pvInfoOpen(+b.dataset.x)) { PQ.info = null; savePQ(); } pvPut(+b.dataset.x, ''); PVX[+b.dataset.x] = null; savePV(); store.set('pvx', PVX); renderPreview(+b.dataset.x); });
  $$('.opp [data-mg]', view).forEach(b => b.onclick = () => pvMegaClick(b));
  $$('.opp [data-pi]', view).forEach(b => b.onclick = () => { const i = +b.dataset.pi, open = pvInfoOpen(i); PQ.info = open ? null : { side: 'them', i }; savePQ(); renderPvInfo(); if (!open) pvInfoScroll(); });
  $$('[data-q]', view).forEach(b => b.onclick = () => { PQ.opp = +b.dataset.q; savePQ(); renderPvCalc(); pvScroll(); });
  $('#pvPasteBtn').onclick = e => { const p = $('#pvPaste'); p.hidden = !p.hidden; e.target.setAttribute('aria-expanded', String(!p.hidden)); if (!p.hidden) $('#pvTxt').focus(); };
  $('#pvFill').onclick = () => { const list = Search.parseTeam($('#pvTxt').value); if (!list.length) { toast('No Pokémon recognised'); return; } pvLoad(list); toast(`Filled ${list.length} Pokémon`); renderPreview(); };
  $('#pvEx').onchange = e => { const v = e.target.value; if (!v) return; if (v[0] === 'g') { const g = GAMES.find(x => 'g' + x.n === v); pvLoad(g.opp, g.label); } else pvLoad(TOP_TEAMS[+v.slice(1)][2].split(', ')); renderPreview(); };
  $('#pvClear').onclick = () => { PV = ['', '', '', '', '', '']; PVX = [null, null, null, null, null, null]; PVM = { slot: -1, form: '', user: false }; if (PQ.info?.side === 'them') { PQ.info = null; savePQ(); } savePV(); store.set('pvx', PVX); renderPreview(0); };
  renderPvOut(); renderPvInfo();
  if (focusSlot !== undefined && focusSlot >= 0) $(`[data-p="${focusSlot}"]`)?.focus();
}
function renderPvOut() {
  const out = $('#pvOut'), sets = PV.map((b, i) => b ? formSet(pvForm(i)) : null).filter(Boolean);
  if (!sets.length) { out.innerHTML = '<div class="empty" style="margin-top:14px">Add at least one opposing Pokémon. Try typing “zard”, “drago”, “m froslass”.</div>'; return; }
  const A = analyse(sets), top = A.res[0], max = Math.max(...A.res.map(r => r.sc)), min = Math.min(...A.res.map(r => r.sc));
  pvAuto = A.wx;
  const nm = id => disp(teamMon(teamById(id), true).species);
  const tsp = id => teamMon(teamById(id), true).species;
  out.innerHTML = `
  <section class="panel pick">
   <div class="row"><h2>Bring ${top.ids.map(nm).join(', ')}</h2></div>
   <div class="ours">${team.map(s => { const lead = top.lead.includes(s.id), inP = top.ids.includes(s.id); return `<div class="tile mine ${inP ? 'in' : 'out'} ${lead ? 'lead' : ''}">${spr(teamMon(s, true).species, 72)}<b>${esc(disp(teamMon(s, true).species))}</b><span class="tag ${lead ? 'ok' : ''}">${lead ? 'Lead' : inP ? 'Back' : 'Bench'}</span></div>`; }).join('')}</div>
   <p class="lede" style="margin-top:12px">Combination ${top.c.id}, “${esc(top.c.name)}”. ${esc(top.c.plan)}</p>
   <div class="flags">${A.flags.map(([c, t]) => `<span class="tag ${c}">${esc(t)}</span>`).join('')}</div>
  </section>
  <section><h3>All four leads, scored</h3><div class="grid2" style="margin-top:10px">${A.res.map((r, i) => `<div class="combo ${i === 0 ? 'top' : ''}"><div class="row"><strong>${r.c.id}. ${esc(r.c.name)}</strong><span class="sp"></span><span class="sc num">${r.sc.toFixed(1)}</span></div>
     <div class="meter"><i style="width:${max === min ? 100 : ((r.sc - min) / (max - min) * 100).toFixed(0)}%"></i></div>
     <div class="sprow">${r.lead.map(id => spr(tsp(id), 56)).join('')}<span class="vs">+</span>${r.ids.filter(id => !r.lead.includes(id)).map(id => spr(tsp(id), 44)).join('')}</div>
     <ul>${r.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>`).join('')}</div>
   <p class="desc">Score = his lead rules + how hard your four hit their six minus how hard they hit you. Checked against his 11 games: it matches 36 of his 44 picks. ${esc(COMBO_TIP)}</p></section>
  <section><h3>Who answers what</h3><div class="scroll panel" style="margin-top:8px;padding:6px"><table class="stack"><thead><tr><th>Their Pokémon</th><th class="r">Speed</th><th>Your best answer</th><th>Their biggest hit on you</th></tr></thead><tbody>
   ${A.table.map(r => `<tr><td>${pill(r.s.species)}${r.s.guess ? ' <span class="tag">guessed set</span>' : ''}</td><td class="r num">${r.spe}${r.s.guess ? '?' : ''}</td>
    <td>${r.ans ? `<span class="mon">${spr(r.ans.A.species, 30, { align: 'center' })}${esc(r.ans.move)}: <b class="num">${pct(r.ans)}</b></span> ${koTag(r.ans.ko, true)}` : '—'}</td>
    <td>${r.dang ? `<span class="mon">${esc(r.dang.move)} → ${spr(r.dang.D.species, 30, { align: 'center' })}<b class="num">${pct(r.dang)}</b></span> ${koTag(r.dang.ko, false)}` : '—'}</td></tr>`).join('')}
  </tbody></table></div></section>
  ${A.similar.length ? `<section><h3>Similar teams in his 11 games</h3><ul class="clean">${A.similar.map(x => { const hit = x.g.picks.filter(p => top.ids.includes(p)).length; return `<li class="sim">Game ${x.g.n} (${esc(x.g.label)}, ${x.n} of 6 shared): he brought <span class="sprow inline">${x.g.picks.map(id => spr(tsp(id), 34, { align: 'center' })).join('')}</span> <span class="tag ${hit === 4 ? 'ok' : ''}">advisor matches ${hit}/4</span></li>`; }).join('')}</ul></section>` : ''}
  <section id="pvCalc"></section>`;
  renderPvCalc();
}

/* ---------- Team preview calcs: Megas, 6×6 grid, speed order, quick calc ---------- */
let PVX = store.get('pvx', null); // per-slot tweaks: { sp: species they apply to, item, spread }
if (!Array.isArray(PVX) || PVX.length !== 6) PVX = [null, null, null, null, null, null];
// myMega: your Mega (Heatran) is Mega Evolved in these calcs. twUs / twThem / tr: Tailwind and Trick Room for speed.
// info: the Pokémon in the set and stats card ({ side: 'them', i } or { side: 'us', id }), null when it is closed.
const PQ = { opp: 0, mine: 'heatran', weather: 'auto', terrain: 'none', veil: false, myMega: true, twUs: false, twThem: false, tr: false, info: null, ...store.get('pq', {}) };
const savePQ = () => store.set('pq', PQ);
let pvAuto = { w: 'none', who: '' }, qtOpen = false;
const WXL = { none: 'None', sun: 'Sun', rain: 'Rain', sand: 'Sand', snow: 'Snow' };
const spText = sp => sp.map((v, i) => v ? `${v} ${STAT_LABEL[STATS[i]]}` : '').filter(Boolean).join(' / ');
const physicalSet = m => { const c = (m.moves || []).map(x => MOVES[x]?.cat).filter(x => x === 'P' || x === 'S'); const bs = DEX[m.species]?.bs || []; return c.length ? c.filter(x => x === 'P').length * 2 >= c.length : (bs[1] || 0) >= (bs[3] || 0); };
function spreadOf(m, k) {
  const ph = physicalSet(m);
  if (k === 'fast' || k === 'power') { const sp = [2, 0, 0, 0, 0, 32]; sp[ph ? 1 : 3] = 32; return { nature: k === 'fast' ? (ph ? 'Jolly' : 'Timid') : (ph ? 'Adamant' : 'Modest'), sp }; }
  if (k === 'bulky') return { nature: ph ? 'Careful' : 'Calm', sp: [32, 0, 17, 0, 17, 0] };
  return null;
}
const spreadLabel = (m, k) => { const s = spreadOf(m, k) || m; return `${{ est: m.guess ? 'Guess' : 'Meta estimate', fast: 'Fast', power: 'Strong', bulky: 'Bulky' }[k]}: ${s.nature} ${spText(s.sp)}`; };
// The opponent in slot i: its set in the form the Mega toggle picks, with any item/spread tweak saved for that slot.
// A spread tweak follows the Pokémon in and out of its Mega; an item tweak stays with the form it was set on.
function pvMon(i) {
  const sp = pvForm(i), m = sp ? formSet(sp) : null; if (!m) return null;
  const x = PVX[i];
  if (x && x.sp && megaBase(x.sp) === megaBase(m.species)) {
    if (x.item && x.sp === m.species && x.item !== m.item) { m.item = x.item; m.tweaked = true; }
    const s = x.spread && spreadOf(m, x.spread); if (s) { m.nature = s.nature; m.sp = s.sp; m.tweaked = true; }
  }
  return m;
}
const pvPreset = m => m.key && !m.tweaked ? 'm:' + m.key : '';
const pqWeather = () => PQ.weather === 'auto' ? pvAuto.w : PQ.weather;
const pqField = dir => ({ weather: pqWeather(), terrain: PQ.terrain, spread: true, screen: dir === 'they' && PQ.veil ? 'veil' : 'none' });
const pvScroll = () => $('#pvQ')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
// Your side follows the "Your Mega" switch (Team preview and the Damage calc's "Your team" row).
const myMon = s => teamMon(s, PQ.myMega);
const myPreset = i => 't' + i + (team[i].mega && PQ.myMega ? 'm' : '');
// Speed in Team preview: the weather and terrain above (Swift Swim, Chlorophyll, Unburden after a terrain Seed) and each side's Tailwind.
const SEED_TERRAIN = { 'Grassy Seed': 'grassy', 'Psychic Seed': 'psychic', 'Electric Seed': 'electric', 'Misty Seed': 'misty' };
const pvBurden = m => m.ability === 'Unburden' && SEED_TERRAIN[m.item] === PQ.terrain;
const pvSpe = (m, side) => Calc.speedOf(m, { weather: pqWeather(), tailwind: side === 'us' ? PQ.twUs : PQ.twThem, unburden: pvBurden(m) });
const moveFirst = (a, b) => a === b ? 0 : (PQ.tr ? a < b : a > b) ? 1 : -1; // 1: speed a moves before speed b
// Team preview's speed order: your six (Heatran as the "Your Mega" switch has it) plus the speed states switched on
// (Heatran's other form, Unburden Sneasler, Battle Bond Greninja), against their entered Pokémon in their Mega-toggled forms.
function speedOrderHTML(opps) {
  const w = pqWeather(), oUs = { weather: w, tailwind: PQ.twUs }, oThem = { weather: w, tailwind: PQ.twThem }, us = [];
  team.forEach(s => teamStates(s, PQ.myMega).forEach(st => {
    if (st.unburden && pvBurden(st.m)) return; // the terrain above already used the Seed: the main row is the Unburden one
    const o = { ...oUs, unburden: !!st.unburden || pvBurden(st.m) };
    us.push({ m: st.m, v: Calc.speedOf(st.m, o), o, pre: st.line, extra: st.extra });
  }));
  const them = opps.map(x => ({ m: x.m, v: pvSpe(x.m, 'them'), o: { ...oThem, unburden: pvBurden(x.m) } }));
  const mainV = us.filter(e => !e.extra).map(e => e.v), themV = them.map(e => e.v);
  // their counts are against your six; when one beats all six, name the extra rows (Unburden Sneasler...) that still beat it
  const beatenBy = v => { if (!mainV.every(x => moveFirst(v, x) > 0)) return ''; const x = us.filter(e => e.extra && moveFirst(e.v, v) > 0).map(e => e.extra); return x.length ? `${PQ.tr ? 'but moves after' : 'but not'} ${x.join(' or ')}` : ''; };
  return speedLanes([
    ...us.map(e => ({ side: 'us', sp: e.m.species, v: e.v, line: [e.pre, ...speedNotes(e.m, e.o), vsLine(e.v, themV, PQ.tr, 'theirs')].filter(Boolean).join(' · ') })),
    ...them.map(e => ({ side: 'them', sp: e.m.species, v: e.v, est: e.m.guess, line: [...speedNotes(e.m, e.o), vsLine(e.v, mainV, PQ.tr, 'yours'), beatenBy(e.v)].filter(Boolean).join(' · ') }))
  ], PQ.tr);
}
function pvOpen(dir, slot, id, move) {
  const opp = pvMon(slot), ti = team.findIndex(s => s.id === id); if (!opp || ti < 0) return;
  const mine = myMon(team[ti]), mp = myPreset(ti);
  CS.field = { ...CS.field, weather: pqWeather(), terrain: PQ.terrain, spread: true, crit: false, helpingHand: false, fainted: 0, bp: '', screenA: dir === 'we' && PQ.veil ? 'veil' : 'none', screenD: dir === 'they' && PQ.veil ? 'veil' : 'none' };
  if (dir === 'they') openCalc(opp, mine, pvPreset(opp), mp, move); else openCalc(mine, opp, mp, pvPreset(opp), move);
}
function renderPvCalc() {
  const box = $('#pvCalc'); if (!box) return;
  const slots = PV.map((n, i) => n && DEX[n] ? i : -1).filter(i => i >= 0);
  if (!slots.length) { box.innerHTML = ''; return; }
  if (!slots.includes(PQ.opp)) PQ.opp = slots[0];
  if (!teamById(PQ.mine)) PQ.mine = team[0].id;
  const ae = document.activeElement, fk = ae && box.contains(ae) ? [...ae.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('') : '';
  const opps = slots.map(i => ({ i, m: pvMon(i) })), ours = team.map(s => ({ id: s.id, m: myMon(s) }));
  const Ft = pqField('they'), Fw = pqField('we'), w = Ft.weather;
  const name = m => esc(disp(m.species));
  const mark = c => c.immune ? '' : /Focus Sash/.test(c.ko) ? 'Sash' : /guaranteed OHKO/.test(c.ko) ? 'KO' : /OHKO/.test(c.ko) ? '✱' : '';
  const half = (dir, o, y) => {
    const c = dir === 'they' ? Calc.best(o.m, y.m, Ft) : Calc.best(y.m, o.m, Fw);
    if (!c) return `<span class="pg-h ${dir} none">—<small>no damage</small></span>`;
    const k = mark(c), lbl = `${dir === 'they' ? `Their ${disp(o.m.species)} ${c.move} into your ${disp(y.m.species)}` : `Your ${disp(y.m.species)} ${c.move} into their ${disp(o.m.species)}`}: ${pct(c)}, ${c.ko}`;
    return `<button class="pg-h ${dir}" data-gd="${dir}" data-o="${o.i}" data-m="${y.id}" data-mv="${esc(c.move)}" title="${esc(lbl)}" aria-label="${esc(lbl)}" style="${heat(c.immune ? 0 : c.maxPct, dir)}"><b${c.immune ? ' class="imm"' : ''}>${c.immune ? 'immune' : Math.round(c.maxPct) + '%'}</b><small><span class="pgm">${esc(c.move)}</span>${k ? `<em>${k}</em>` : ''}</small></button>`;
  };
  const oppBtn = (o, cls, go) => `<button class="${cls}" data-qo="${o.i}"${go ? ' data-go="1"' : ''} aria-pressed="${o.i === PQ.opp}" aria-label="Quick calc their ${name(o.m)}" title="Their ${name(o.m)}${o.m.guess ? ' (guessed set)' : ''}">${spr(o.m.species, 36, { align: 'center' })}${go ? `<span class="num">${pvSpe(o.m, 'them')}${o.m.guess ? '?' : ''}</span>` : ''}</button>`;
  const ourBtn = (y, cls, go) => `<button class="${cls}" data-qm="${y.id}"${go ? ' data-go="1"' : ''} aria-pressed="${y.id === PQ.mine}" aria-label="Quick calc your ${name(y.m)}" title="Your ${name(y.m)}">${spr(y.m.species, 36, { align: 'center' })}${go ? `<span class="num">${pvSpe(y.m, 'us')}</span>` : ''}</button>`;
  const grid = `<div class="pg"><span class="pg-corner" aria-hidden="true">Speed</span>${ours.map(y => ourBtn(y, 'pg-ch', true)).join('')}
    ${opps.map(o => oppBtn(o, 'pg-rh', true) + ours.map(y => `<div class="pg-cell">${half('they', o, y)}${half('we', o, y)}</div>`).join('')).join('')}</div>`;
  // quick calc
  const o = opps.find(z => z.i === PQ.opp), y = ours.find(z => z.id === PQ.mine), opp = o.m, mine = y.m;
  const so = pvSpe(opp, 'them'), sm = pvSpe(mine, 'us'), mf = moveFirst(sm, so), base = formSet(pvForm(o.i)), x = PVX[o.i] && megaBase(PVX[o.i].sp || '') === megaBase(opp.species) ? PVX[o.i] : {};
  const myS = team.find(t => t.mega), yS = teamById(y.id), myTgl = at => myS ? `<button class="tgl${at === 'qc' ? ' sm' : ''}" data-mym data-at="${at}" aria-pressed="${PQ.myMega}" title="${esc(PQ.myMega ? `Your ${disp(myS.species)} is Mega Evolved. Click for its base form.` : `Your ${disp(myS.species)} is in its base form. Click to Mega Evolve it.`)}">${at === 'qc' ? 'Mega' : `${spr(myS.mega, 30, { align: 'center' })}${esc(disp(myS.mega))}`}</button>` : '';
  const theirMegas = slots.flatMap(i => megaForms(PV[i]).map(f => ({ i, f })));
  const tg = (k, l, t) => `<button class="tgl" data-qt="${k}" aria-pressed="${!!PQ[k]}" title="${esc(t)}">${l}</button>`;
  const conds = [PQ.tr && 'Trick Room up', PQ.twUs && 'your Tailwind up', PQ.twThem && 'their Tailwind up', w !== 'none' && `${WXL[w]} up`].filter(Boolean);
  const bw = Calc.best(mine, opp, Fw);
  const sel = (k, list) => `<select data-qf="${k}" aria-label="${k}">${list.map(([v, l]) => `<option value="${v}"${PQ[k] === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  box.innerHTML = `<h3>Calc their team</h3>
   <p class="desc">Best move each way at the top damage roll, using their meta sets (a guessed set for anything off-meta). Spread moves hit two. Click a number to open that exact calc, or a sprite for the quick calc.</p>
   <div class="megabar">
    ${myS ? `<div class="qp"><span class="qpl">Your Mega</span><div class="qprow">${myTgl('bar')}</div></div>` : ''}
    ${theirMegas.length ? `<div class="qp"><span class="qpl">Their Mega (one per team)</span><div class="qprow">${theirMegas.map(({ i, f }) => `<button class="sprb" data-mg="${i}" data-mf="${esc(f)}" data-at="bar" aria-pressed="${pvForm(i) === f}" aria-label="${esc(disp(f))}" title="${esc(disp(f))}">${spr(f, 36, { align: 'center' })}</button>`).join('')}<button class="sprb txt" data-mg="-1" data-mf="" data-at="bar" aria-pressed="${!pvMegaValid()}" title="No Mega on their side">None</button></div></div>` : ''}
   </div>
   <div class="fieldbar" style="margin-top:12px">
    <label class="f">Weather${sel('weather', [['auto', pvAuto.w === 'none' ? 'Auto: none' : 'Auto: ' + WXL[pvAuto.w]], ['none', 'None'], ['sun', 'Sun'], ['rain', 'Rain'], ['sand', 'Sand'], ['snow', 'Snow']])}</label>
    <label class="f">Terrain${sel('terrain', [['none', 'None'], ['grassy', 'Grassy'], ['psychic', 'Psychic'], ['electric', 'Electric'], ['misty', 'Misty']])}</label>
    <label class="chk"><input type="checkbox" data-qf="veil" ${PQ.veil ? 'checked' : ''}> Aurora Veil on your side</label>
    ${pvAuto.w !== 'none' ? `<span class="desc">Auto weather: ${esc(WXL[pvAuto.w])} from ${esc(pvAuto.who)}${pvAuto.also ? `. They can also set ${esc(pvAuto.also)}` : ''}</span>` : ''}
   </div>
   <div class="legend"><span><i style="${heat(60, 'they')};box-shadow:inset 3px 0 0 var(--fire)"></i>Their hit on you</span><span><i style="${heat(60, 'we')};box-shadow:inset 3px 0 0 var(--violet)"></i>Your hit on them</span><span>KO = guaranteed OHKO · ✱ = possible OHKO · Sash = Focus Sash holds</span></div>
   <div class="panel pgwrap">${grid}</div>
   <section class="tight" id="pvSpd"><div class="row"><h3>Speed order</h3><span class="sp"></span>
     ${tg('twUs', 'Your Tailwind', 'Doubles your side\'s Speed')}${tg('twThem', 'Their Tailwind', 'Doubles their side\'s Speed')}${tg('tr', 'Trick Room', 'Slowest moves first')}</div>
    ${stateChips([PQ.myMega ? 'pre' : 'mega', 'unburden', 'bond']) ? `<div class="row sorow"><span class="qpl">Extra rows for</span>${stateChips([PQ.myMega ? 'pre' : 'mega', 'unburden', 'bond'])}</div>` : ''}
    <p class="desc">${PQ.tr ? '<b>Trick Room: slowest moves first.</b>' : 'Fastest first.'} Both teams in move order, with the Megas, weather and terrain above. Priority moves (Fake Out, Water Shuriken, Grassy Glide, Sucker Punch, Prankster Tailwind) skip the order. Their spreads are estimates; change one in the quick calc.</p>
    <div class="panel sopanel">${speedOrderHTML(opps)}</div></section>
   <div class="panel qc" id="pvQ">
    <div class="row"><h3>Quick calc</h3><span class="sp"></span><button class="pri" id="qcFull">Open in full calc</button></div>
    <div class="qpick"><div class="qp"><span class="qpl">Their Pokémon</span><div class="qprow">${opps.map(z => oppBtn(z, 'sprb')).join('')}</div></div>
     <div class="qp"><span class="qpl">Your Pokémon</span><div class="qprow">${ours.map(z => ourBtn(z, 'sprb')).join('')}</div></div></div>
    <div class="qvs"><div class="qside">${spr(opp.species, 64)}<div><strong>${name(opp)}</strong><br><span class="desc">${esc(opp.ability)}</span>${opp.guess ? ' <span class="tag">guessed set</span>' : ''}${opp.from ? ` <span class="tag" title="No meta set for this form: the ${esc(disp(opp.from))} set in this form">${esc(disp(opp.from))} set</span>` : ''}${opp.tweaked ? ' <span class="tag hot">edited</span>' : ''}${megaForms(PV[o.i]).length ? `<div class="mtog l">${megaBtns(o.i, 'sm', 'qc')}</div>` : ''}</div></div>
     <span class="vs">vs</span>
     <div class="qside you">${spr(mine.species, 64)}<div><strong>${name(mine)}</strong><br><span class="desc">${esc(mine.ability)}</span>${yS && yS.mega ? `<div class="mtog r">${myTgl('qc')}</div>` : ''}</div></div></div>
    <details class="qset"${qtOpen ? ' open' : ''}><summary>Their set: <b>${esc(opp.item === 'Mega Stone' ? 'Mega Stone' : opp.item || '(none)')}</b> · ${esc(opp.nature)} ${esc(spText(opp.sp))}</summary>
     <div class="qtw"><label class="f">Item<input data-qi value="${esc(opp.item || '(none)')}"></label>
      <label class="f">Spread<select data-qsp>${['est', 'fast', 'power', 'bulky'].map(k => `<option value="${k}"${(x.spread || 'est') === k ? ' selected' : ''}>${esc(spreadLabel(base, k))}</option>`).join('')}</select></label>
      ${opp.tweaked ? `<button data-qreset>Back to the ${base.guess ? 'guessed set' : 'meta set'}</button>` : ''}</div>
     <p class="desc">Saved for this slot. It changes the grid and the quick calc; the advisor above keeps the ${base.guess ? 'guessed set' : 'meta set'}.</p></details>
    <div class="spdline q"><span><b class="num">${so}</b> their ${name(opp)}${opp.guess ? ' (rough: guessed set)' : ''}</span><span>vs <b class="num">${sm}</b> your ${name(mine)}</span><span class="tag ${mf > 0 ? 'ok' : mf < 0 ? 'hot' : ''}">${mf > 0 ? 'You move first' : mf < 0 ? 'They move first' : 'Speed tie'}</span></div>
    <p class="desc">Same priority, ${conds.length ? esc(conds.join(', ')) : 'no Tailwind or Trick Room'}. Change these in the speed order above.</p>
    <div class="grid2 qcols">
     <div><div class="qh">${spr(opp.species, 30, { align: 'center' })}Their ${name(opp)} hits you</div><div class="mvlist">${(opp.moves || []).length ? moveButtons(opp, mine, 'they', Ft) : '<p class="desc">No moves to calc. Open the full calc to type some in.</p>'}</div></div>
     <div><div class="qh">${spr(mine.species, 30, { align: 'center' })}Your ${name(mine)} hits them</div><div class="mvlist">${moveButtons(mine, opp, 'we', Fw)}</div></div>
    </div>
   </div>`;
  $$('[data-qf]', box).forEach(el => el.onchange = () => { PQ[el.dataset.qf] = el.type === 'checkbox' ? el.checked : el.value; savePQ(); renderPvCalc(); });
  $$('[data-qt]', box).forEach(b => b.onclick = () => { PQ[b.dataset.qt] = !PQ[b.dataset.qt]; savePQ(); renderPvCalc(); });
  $$('[data-mym]', box).forEach(b => b.onclick = () => { PQ.myMega = !PQ.myMega; savePQ(); renderPvCalc(); });
  $$('[data-sv]', box).forEach(b => b.onclick = () => { SPD.show[b.dataset.sv] = SPD.show[b.dataset.sv] === false; saveSPD(); renderPvCalc(); });
  $$('[data-mg]', box).forEach(b => b.onclick = () => pvMegaClick(b));
  $$('[data-qo]', box).forEach(b => b.onclick = () => { PQ.opp = +b.dataset.qo; savePQ(); renderPvCalc(); if (b.dataset.go) pvScroll(); });
  $$('[data-qm]', box).forEach(b => b.onclick = () => { PQ.mine = b.dataset.qm; savePQ(); renderPvCalc(); if (b.dataset.go) pvScroll(); });
  $$('.pg-h[data-gd]', box).forEach(b => b.onclick = () => pvOpen(b.dataset.gd, +b.dataset.o, b.dataset.m, b.dataset.mv));
  $$('#pvQ .mvb[data-dir]', box).forEach(b => b.onclick = () => pvOpen(b.dataset.dir, o.i, y.id, (b.dataset.dir === 'they' ? opp : mine).moves[+b.dataset.j]));
  $('#qcFull').onclick = () => pvOpen('we', o.i, y.id, bw ? bw.move : undefined);
  const det = $('details.qset', box); det.ontoggle = () => { qtOpen = det.open; };
  const setX = patch => { if (patch.item && patch.item === (opp.item || '(none)')) return; const keep = x.sp === opp.species ? x : { spread: x.spread }; PVX[o.i] = { ...keep, sp: opp.species, ...patch }; store.set('pvx', PVX); renderPvCalc(); };
  acItem($('[data-qi]', box), () => opp.species, v => setX({ item: v }));
  $('[data-qsp]', box).onchange = e => setX({ spread: e.target.value });
  const rs = $('[data-qreset]', box); if (rs) rs.onclick = () => { PVX[o.i] = null; store.set('pvx', PVX); renderPvCalc(); };
  $$('.opp .tile').forEach((t, j) => t.classList.toggle('qsel', j === PQ.opp));
  if (fk) $('#pvCalc ' + fk)?.focus({ preventScroll: true });
  renderPvInfo(); // item / spread tweaks and the Your Mega switch change the set and stats card too
}

/* ---------- Team preview: set and stats card ----------
   Each tile's set line (ability, item) opens one card under the board: the ability and the others it can have,
   the item with Pikalytics item %, nature and spread, moves with Pikalytics move %, base stats and its stats at level 50.
   It shows the form the Mega switches pick, with any quick-calc tweak. Its picker also reaches your six. */
const ITEM_FULL = { Sitrus: 'Sitrus Berry', Specs: 'Choice Specs', Shuca: 'Shuca Berry', Chople: 'Chople Berry' };
// The USAGE / USAGE_DETAIL name of a species ("Charizard" for Charizard-Mega-Y).
const usageName = sp => { const k = SPECIES_TO_THREAT[sp] || SPECIES_TO_THREAT[megaBase(sp)]; return k ? THREATS[k].u : USAGE_DETAIL[sp] ? sp : megaBase(sp); };
// Its Pikalytics items, most used first: [[name, %]]. Mega Stones keep their own names.
const usageItems = sp => ((USAGE_DETAIL[usageName(sp)] || '').split('|')[1] || '').split(' · ').map(x => x.match(/^(.*?) (\d+)$/)).filter(Boolean).map(mm => [ITEM_FULL[mm[1]] || mm[1], +mm[2]]);
// The item a set holds, with a Mega Stone called by its own name when the usage data has it.
function itemName(m) {
  if (m.item !== 'Mega Stone') return !m.item || m.item === '(none)' ? 'No item' : m.item;
  const x = (m.species.match(/-Mega-([XYZ])$/) || [])[1], stones = usageItems(m.species).map(e => e[0]).filter(n => /ite( [XYZ])?$/.test(n));
  return (x ? stones.find(n => n.endsWith(' ' + x)) : stones[0]) || 'Mega Stone';
}
const pvInfoSel = () => { const s = PQ.info; if (!s) return null; return s.side === 'us' ? (teamById(s.id) ? s : null) : (PV[s.i] && DEX[PV[s.i]] ? s : null); };
const pvInfoOpen = i => { const s = pvInfoSel(); return !!s && s.side === 'them' && s.i === i; };
// A tile's set line: ability, then item. Guessed sets say so.
function glanceHTML(i) {
  const m = pvMon(i); if (!m) return '';
  return `<span class="vh">Set and stats for their ${esc(disp(m.species))}: </span><b>${esc(m.ability || 'Ability not listed')}</b><small>${esc(itemName(m))}${m.guess ? ' · guess' : ''}</small>`;
}
const mvMeta = mv => { const x = MOVES[mv]; if (!x) return ''; return [x.type, x.cat === 'St' ? 'Status' : `${x.cat === 'P' ? 'Physical' : 'Special'} ${x.bp}`, x.cat !== 'St' && x.prio ? `${x.prio > 0 ? '+' : ''}${x.prio} priority` : '', /[sa]/.test(x.f) ? 'spread' : ''].filter(Boolean).join(' · '); };
function pvInfoHTML(sel) {
  const us = sel.side === 'us', s = us ? teamById(sel.id) : null, m = us ? myMon(s) : pvMon(sel.i);
  if (!m || !DEX[m.species]) return '';
  const sp = m.species, d = DEX[sp], st = Calc.statsOf(m), nat = NATURES[m.nature] || [], spv = m.sp || [0, 0, 0, 0, 0, 0];
  const preMega = isMega(sp) ? (us ? s.ability : formSet(megaBase(sp))?.ability) : '';
  const others = us ? [] : (ABIL[sp] || []).filter(a => a !== m.ability);
  const un = usageName(sp), who = un !== sp ? ` for all ${esc(disp(un))}` : ''; // Pikalytics counts every form together
  const u = us ? null : USAGE.find(r => r[0] === un), items = us ? [] : usageItems(sp);
  const tags = us ? '<span class="tag ok">your set</span>' : [
    m.guess ? '<span class="tag">guessed set</span>' : m.from ? `<span class="tag" title="No meta set for this form: the ${esc(disp(m.from))} set in this form">${esc(disp(m.from))} set</span>` : '<span class="tag">meta set</span>',
    m.tweaked ? '<span class="tag hot">edited</span>' : '', u ? `<span class="tag" title="Pikalytics usage${who}">${u[1].toFixed(1)}% usage</span>` : ''].filter(Boolean).join(' ');
  const mega = us ? (s.mega ? `<button class="tgl sm" data-imym aria-pressed="${PQ.myMega}" title="${esc(PQ.myMega ? `Your ${disp(s.species)} is Mega Evolved. Click for its base form.` : `Your ${disp(s.species)} is in its base form. Click to Mega Evolve it.`)}">Mega</button>` : '')
    : megaBtns(sel.i, 'sm', 'info');
  // moves: Pikalytics usage first, then any move of the set it has no figure for
  const setMv = m.moves || [], rows = us ? [] : [...Search.knownMoves(sp)].filter(([, p]) => typeof p === 'number').map(([mv, p]) => ({ mv, p }));
  setMv.forEach(mv => { if (!rows.some(r => r.mv === mv)) rows.push({ mv, p: null }); });
  const anyPct = rows.some(r => r.p != null);
  const mvNote = us ? 'Your set.' : m.guess ? (anyPct ? `Pikalytics move usage${who}. No meta set: ✓ marks the guessed set the calcs use.` : 'No usage data: a guess of one strong move per type, plus Protect.')
    : `Pikalytics move usage${who}. ✓ = in the ${m.from ? esc(disp(m.from)) + ' ' : 'meta '}set the calcs use.`;
  const mvRow = r => { const inSet = !us && setMv.includes(r.mv);
    return `<li><span class="dot" style="--c:${TYPE_COLORS[MOVES[r.mv]?.type] || '#999'}"></span><span class="pim"><b>${esc(r.mv)}${inSet ? '<span class="pis" aria-hidden="true"> ✓</span><span class="vh"> (in the calc set)</span>' : ''}</b><small>${esc(mvMeta(r.mv))}</small></span><span class="num pip">${r.p != null ? r.p + '%' : ''}</span>${r.p != null ? `<span class="ubar"><i style="width:${Math.min(100, r.p)}%"></i></span>` : ''}</li>`; };
  // speed: its stat, after a Scarf, and (theirs) the full range any spread could give
  const eff = Calc.speedOf(m), lo = Calc.calcStat(d.bs[5], 0, 'spe', 'Brave'), hi = Calc.calcStat(d.bs[5], 32, 'spe', 'Timid');
  const spdNote = [eff !== st.spe ? `${eff} with ${esc(itemName(m))}` : '', us ? '' : `${lo}–${hi} for any ${esc(disp(sp))} spread`].filter(Boolean).join('; ');
  const spread = us ? 'Your spread' : m.tweaked ? 'Edited in the quick calc' : m.guess ? 'Guess' : 'Meta estimate';
  const pick = (attr, v, on, m2, lbl) => `<button class="sprb" ${attr}="${esc(v)}" aria-pressed="${on}" aria-label="${esc(lbl)}" title="${esc(lbl)}">${spr(m2.species, 36, { align: 'center' })}</button>`;
  const filled = PV.map((b, i) => b && DEX[b] ? i : -1).filter(i => i >= 0);
  return `<div class="pi-top">
    ${filled.length ? `<div class="qp"><span class="qpl">Their Pokémon</span><div class="qprow">${filled.map(i => { const o = pvMon(i); return o ? pick('data-pio', i, !us && sel.i === i, o, `Their ${disp(o.species)}`) : ''; }).join('')}</div></div>` : ''}
    <div class="qp"><span class="qpl">Your Pokémon</span><div class="qprow">${team.map(t => { const y = myMon(t); return pick('data-pim', t.id, us && sel.id === t.id, y, `Your ${disp(y.species)}`); }).join('')}</div></div>
    <span class="sp"></span><button class="pi-x" data-pix>Close</button></div>
   <div class="pi-body">
    <div class="pi-a">
     <div class="pi-hd">${spr(sp, 80)}<div><h3>${us ? 'Your' : 'Their'} ${esc(disp(sp))}</h3><div class="tys">${types(sp)}</div><div class="tys pi-tags">${tags}</div>${mega ? `<div class="mtog l">${mega}</div>` : ''}</div></div>
     <dl class="pi-dl">
      <dt>Ability</dt><dd><b>${esc(m.ability || 'Not in the app’s data')}</b>${preMega && preMega !== m.ability ? `<p class="desc">${esc(preMega)} until it Mega Evolves</p>` : ''}${others.length ? `<p class="desc">Can also have ${esc(others.join(', '))}</p>` : ''}</dd>
      <dt>Item</dt><dd><b>${esc(itemName(m))}</b>${items.length ? `<p class="desc">Pikalytics${who}: ${esc(items.map(([n, p]) => `${n} ${p}%`).join(' · '))}</p>` : us ? '' : '<p class="desc">No item usage data</p>'}</dd>
      <dt>Nature</dt><dd><b>${esc(natLabel(m.nature))}</b></dd>
      <dt>Spread</dt><dd>${esc(spText(spv) || 'No stat points')}<p class="desc">${spread}</p></dd>
     </dl>
    </div>
    <div class="pi-b"><h4 class="pi-h">Moves</h4><ul class="pi-mv">${rows.map(mvRow).join('') || '<li class="desc">No moves known</li>'}</ul><p class="desc">${mvNote}</p></div>
    <div class="pi-c"><h4 class="pi-h">Stats</h4>
     <div class="pi-st"><span></span><span class="h r">Base</span><span></span><span class="h r">Lv 50</span><span class="h r">SP</span><span></span>
      ${STATS.map((k, j) => `<span>${STAT_LABEL[k]}</span><span class="num r">${d.bs[j]}</span><span class="b"><i style="width:${Math.min(100, d.bs[j] / 2).toFixed(0)}%"></i></span><b class="num r">${st[k]}</b><span class="num r s">${spv[j] || ''}</span><span>${nat[0] === k ? '<b class="up" aria-hidden="true">▲</b><span class="vh">raised by its nature</span>' : nat[1] === k ? '<b class="dn" aria-hidden="true">▼</b><span class="vh">lowered by its nature</span>' : ''}</span>`).join('')}
      <span class="tot">Base total ${d.bs.reduce((a, b) => a + b, 0)}</span></div>
     ${spdNote ? `<p class="desc">Speed ${st.spe}: ${spdNote}${m.guess ? ' (guessed set, rough)' : ''}.</p>` : ''}
    </div>
   </div>`;
}
function renderPvInfo() {
  const box = $('#pvInfo'); if (!box) return;
  const ae = document.activeElement, fk = ae && box.contains(ae) ? [...ae.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('') : '';
  const sel = pvInfoSel(), html = sel ? pvInfoHTML(sel) : '';
  box.innerHTML = html; box.hidden = !html; box.classList.toggle('us', !!sel && sel.side === 'us');
  $$('.opp [data-pi]').forEach(b => { b.innerHTML = glanceHTML(+b.dataset.pi); b.setAttribute('aria-expanded', String(pvInfoOpen(+b.dataset.pi))); });
  if (!html) return;
  $$('[data-pio]', box).forEach(b => b.onclick = () => { PQ.info = { side: 'them', i: +b.dataset.pio }; savePQ(); renderPvInfo(); pvInfoTop(); });
  $$('[data-pim]', box).forEach(b => b.onclick = () => { PQ.info = { side: 'us', id: b.dataset.pim }; savePQ(); renderPvInfo(); pvInfoTop(); });
  $$('[data-mg]', box).forEach(b => b.onclick = () => pvMegaClick(b));
  $$('[data-imym]', box).forEach(b => b.onclick = () => { PQ.myMega = !PQ.myMega; savePQ(); renderPvCalc(); renderPvInfo(); });
  $('[data-pix]', box).onclick = () => { const was = PQ.info; PQ.info = null; savePQ(); renderPvInfo(); ($(was.side === 'them' ? `.opp [data-pi="${was.i}"]` : '.opp [data-pi]') || $('[data-p="0"]'))?.focus({ preventScroll: true }); };
  if (fk) $('#pvInfo ' + fk)?.focus({ preventScroll: true });
}
// After a tile opens the card: bring it on screen if it opened below the fold (phones: the board is three rows tall).
const pvInfoGo = () => $('#pvInfo').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
const pvInfoScroll = () => { const b = $('#pvInfo'); if (b && !b.hidden && b.getBoundingClientRect().top > innerHeight - 140) pvInfoGo(); };
// After its picker switches Pokémon: on phones the picker sits under the stats, so go back up to the new one's name.
const pvInfoTop = () => { const b = $('#pvInfo'); if (b && !b.hidden && b.getBoundingClientRect().top < 0) pvInfoGo(); };

/* =========================================================
   GAME PLAN
   ========================================================= */
function bringCounts() { const c = {}; GAMES.forEach(g => g.picks.forEach(p => c[p] = (c[p] || 0) + 1)); return c; }
function renderPlan() {
  const ids = x => x.split('|').filter(y => y !== '+1');
  const counts = bringCounts();
  view.innerHTML = `
  <div class="lead-in"><h2>Game plan</h2><p class="lede">Cybertron's four common leads and his warnings, in plain words. The team-preview tab applies these rules for you.</p></div>
  <div class="grid2">${COMBOS.map(c => `<div class="combo plan"><div class="row"><span class="sc num">${c.id}</span><strong style="font-size:20px">${esc(c.name)}</strong></div>
    <div class="sprow">${c.lead.map(x => ids(x).map(id => spr(teamMon(teamById(id), true).species, 64)).join('<span class="or">or</span>')).join('')}<span class="vs">then</span>${c.back.map(x => ids(x).length ? ids(x).map(id => spr(teamMon(teamById(id), true).species, 46)).join('<span class="or">/</span>') : '<span class="tag">any 1</span>').join('')}</div>
    <p style="margin:0">${esc(c.plan)}</p></div>`).join('')}</div>
  <p class="callout">${esc(COMBO_TIP)}</p>
  <section class="grid2">
   <div class="panel"><h3>Heatran struggles against</h3><ul class="clean">${WATCHOUTS.heatranStruggles.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <h3 style="margin-top:14px">Other watchouts</h3><ul class="clean">${WATCHOUTS.other.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
   <div class="panel"><h3>Individual weaknesses</h3><ul class="hits">${team.map(s => `<li class="hit">${spr(teamMon(s, true).species, 40, { align: 'center' })}<span><strong>${esc(disp(s.species))}:</strong> ${esc((ROLES[s.id]?.notes || []).slice(-1)[0]?.replace(/^Watch out: /, '') || '')}</span></li>`).join('')}</ul></div>
  </section>
  <section class="grid2">
   <div class="panel"><h3>First impressions of Mega Heatran</h3><ul class="clean">${WATCHOUTS.impressions.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
   <div class="panel"><h3>How often he brought each one</h3><p class="desc">Out of his 11 games in the video.</p>
    ${team.map(s => { const n = counts[s.id] || 0; return `<div class="brow">${spr(teamMon(s, true).species, 40, { align: 'center' })}<div class="grow"><div class="row"><span>${esc(disp(s.species))}</span><span class="sp"></span><span class="num">${n}/11</span></div><div class="ubar"><i style="width:${(n / 11 * 100).toFixed(0)}%"></i></div></div></div>`; }).join('')}</div>
  </section>`;
}

/* =========================================================
   META
   ========================================================= */
const spriteList = str => str.split(', ').map(n => { const sp = Search.bestSpecies(n) || n; return spr((oppSet(sp) || { species: sp }).species, 40, { align: 'center' }); }).join('');
function renderMeta() {
  const topU = USAGE[0][1];
  view.innerHTML = `
  <div class="lead-in"><h2>Reg M-D meta, two days in</h2><p class="lede">${esc(REG.dates)} · ${esc(REG.season)}. Pikalytics tournament data, read ${META_DATE}. Rillaboom + Heatran is already the most common pair (25.6% of teams). Click a row to calc it against Mega Heatran.</p></div>
  <div class="grid2">
   <div class="panel"><h3>Most common pairs</h3>${CORES.two.map(([c, p]) => `<div class="brow"><span class="sprow inline">${spriteList(c.replace(' + ', ', '))}</span><div class="grow"><div class="row"><span>${esc(c)}</span><span class="sp"></span><span class="num">${p}%</span></div><div class="ubar"><i style="width:${p / 30 * 100}%"></i></div></div></div>`).join('')}</div>
   <div class="panel"><h3>Most common fours</h3>${CORES.four.map(([c, p]) => `<div class="brow col"><div class="row"><span class="sprow inline">${spriteList(c)}</span><span class="sp"></span><span class="num">${p}%</span></div><div class="ubar"><i style="width:${p / 10 * 100}%"></i></div></div>`).join('')}</div>
  </div>
  <section><h3>Top 50 by usage</h3><div class="scroll panel" style="margin-top:8px;padding:6px"><table class="stack meta"><thead><tr><th class="r">#</th><th>Pokémon</th><th class="r">Usage</th><th class="r">Win</th><th>Top moves</th><th>Items</th><th>Partners</th></tr></thead><tbody>
   ${USAGE.map(([n, u, w], i) => { const [mv, it, tm] = (USAGE_DETAIL[n] || '||').split('|'); const k = SPECIES_TO_THREAT[n];
     return `<tr ${k ? `data-k="${k}" class="click"` : ''}><td class="r num">${i + 1}</td><td>${pill(k ? THREATS[k].species : n)}</td><td class="r num">${u.toFixed(1)}%<div class="ubar"><i style="width:${(u / topU * 100).toFixed(0)}%"></i></div></td><td class="r num">${w.toFixed(1)}%</td><td class="sm">${esc(mv)}</td><td class="sm">${esc(it)}</td><td><span class="sprow inline">${spriteList(tm || '')}</span></td></tr>`; }).join('')}
  </tbody></table></div></section>
  <section class="grid2">
   <div class="panel"><h3>Recent winning teams</h3>${TOP_TEAMS.map(([a, r, t]) => `<div class="brow col"><div class="row"><strong>${esc(a)}</strong><span class="tag">${esc(r)}</span></div><span class="sprow inline">${spriteList(t)}</span></div>`).join('')}</div>
   <div class="panel"><h3>New in Reg M-D</h3><p style="margin:6px 0 0">${esc(NEW_IN_MD)}</p></div>
  </section>`;
  $$('tr[data-k]', view).forEach(tr => tr.onclick = () => openCalc(teamMon(teamById('heatran'), true), threatMon(tr.dataset.k), 't1m', 'm:' + tr.dataset.k, 'Heat Wave'));
}

/* =========================================================
   GAMES
   ========================================================= */
function renderGames() {
  view.innerHTML = `
  <div class="lead-in"><h2>His 11 games</h2><p class="lede">What he brought into each team in the video (from the summary you pasted — it calls Latias “Latios”; his sheet runs Latias). No results were listed, so none are shown.</p></div>
  <div class="grid2">${GAMES.map(g => `<div class="panel game"><div class="row"><strong style="font-size:20px">Game ${g.n}</strong><span class="tag">${esc(g.label)}</span><span class="sp"></span><span class="tag">at ${esc(g.t)}</span></div>
    <p class="desc" style="margin:10px 0 4px">Their team</p><div class="sprow">${g.opp.map(o => spr((oppSet(o) || { species: o }).species, 52)).join('')}</div>
    <p class="desc" style="margin:10px 0 4px">He brought</p><div class="sprow mine">${g.picks.map(id => spr(teamMon(teamById(id), true).species, 52)).join('')}</div>
    ${g.flag ? `<p class="desc">${esc(g.flag)}</p>` : ''}
    <button data-g="${g.n}" style="margin-top:10px">Run through the advisor</button></div>`).join('')}</div>`;
  $$('[data-g]', view).forEach(b => b.onclick = () => { const g = GAMES.find(x => x.n === +b.dataset.g); pvLoad(g.opp, g.label); location.hash = '#preview'; });
}

strip();
if (!location.hash) { const t = store.get('tab', 'team'); if (t !== 'team' && VIEWS[t]) location.hash = '#' + t; }
route();
}
