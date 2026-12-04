/* Shared helpers: display names, sprites, fuzzy search indexes and the autocomplete widget. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const baseName = n => n.replace(/-Mega(-[XYZ])?$/, '');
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

/* ---------- sprites ---------- */
// spr(name, size, {back, align:'bottom'|'center'}) -> HTML. Trimmed atlas regions, scaled to fit, pixel-crisp when enlarged.
function spr(name, size = 48, o = {}) {
  let m = o.back ? SPRITES.m['back:' + name] : null, flip = false;
  if (!m) { m = SPRITES.m[name] || SPRITES.m[baseName(name)]; flip = !!o.back; }
  const label = esc(disp(name));
  if (!m) return `<span class="spr ph" style="width:${size}px;height:${size}px" role="img" aria-label="${label}">${esc((name || '?').slice(0, 2))}</span>`;
  const [x, y, w, h] = m, k = Math.min(size / Math.max(w, h), o.maxScale || 3);
  const dw = w * k, dh = h * k, ox = (size - dw) / 2, oy = o.align === 'center' ? (size - dh) / 2 : size - dh;
  const fb = SPRITES.fallback.includes(name) || (!SPRITES.m[name] && /-Mega/.test(name));
  return `<span class="spr${fb ? ' fb' : ''}${flip ? ' flip' : ''}" style="width:${size}px;height:${size}px" role="img" aria-label="${label}"><i class="${k >= 1 ? 'px' : ''}" style="left:${ox.toFixed(1)}px;top:${oy.toFixed(1)}px;width:${dw.toFixed(1)}px;height:${dh.toFixed(1)}px;background-size:${(SPRITES.w * k).toFixed(1)}px ${(SPRITES.h * k).toFixed(1)}px;background-position:${(-x * k).toFixed(1)}px ${(-y * k).toFixed(1)}px"></i></span>`;
}

/* ---------- search ---------- */
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const initials = s => norm(s).split(' ').map(w => w[0]).join('');
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// Score one normalised query against a list of normalised aliases (0 = no match).
function matchScore(q, aliases) {
  if (!q) return 1;
  const qt = q.split(' '), qc = q.replace(/ /g, '');
  let best = 0;
  for (const a of aliases) {
    let s = 0;
    const words = a.split(' '), ac = a.replace(/ /g, '');
    if (a === q || ac === qc) s = 1000;
    else if (a.startsWith(q)) s = 900 - (a.length - q.length);
    else if (ac.startsWith(qc)) s = 820 - (ac.length - qc.length);
    else if (words.some(w => w.startsWith(q))) s = 700 - (a.length - q.length) / 2;
    else if (qt.length > 1 && qt.every(t => words.some(w => w.startsWith(t)))) s = 660;
    else if (a.includes(q)) s = 500;
    else {
      let i = 0, gaps = 0, last = -1;
      for (let j = 0; j < ac.length && i < qc.length; j++) if (ac[j] === qc[i]) { if (last >= 0 && j - last > 1) gaps++; last = j; i++; }
      if (i === qc.length && qc.length >= 2 && ac[0] === qc[0]) s = Math.max(120, 320 - gaps * 25);
      else if (qc.length >= 4 && lev(qc, ac.slice(0, qc.length)) <= 1) s = 260;
    }
    if (s > best) best = s;
  }
  return best;
}
function highlight(label, q) {
  const n = norm(q); if (!n) return esc(label);
  const i = label.toLowerCase().indexOf(n.split(' ')[0]);
  if (i < 0) return esc(label);
  const len = n.split(' ')[0].length;
  return esc(label.slice(0, i)) + '<mark>' + esc(label.slice(i, i + len)) + '</mark>' + esc(label.slice(i + len));
}

const NICK = {Charizard:['zard','char'],Garchomp:['chomp'],Tyranitar:['ttar'],Regidrago:['drago'],Regieleki:['eleki'],Ninetales:['tales'],Incineroar:['roar','incin'],Rillaboom:['rilla'],Whimsicott:['whimsi','whim'],Gholdengo:['gold','gholden'],Kingambit:['gambit'],Basculegion:['bascu','legion'],Farigiraf:['giraffe','fari'],Primarina:['prim'],Archaludon:['archa'],Dondozo:['zozo'],Tatsugiri:['tatsu'],Sneasler:['sneas'],Salamence:['mence'],Metagross:['gross'],Dragonite:['nite','dnite'],Volcarona:['volca','volc'],Hippowdon:['hippo'],Toxapex:['pex'],Aerodactyl:['aero'],Talonflame:['talon'],Indeedee:['dee','indee'],Sylveon:['sylv'],Gardevoir:['gard','gardy'],Milotic:['milo'],Gengar:['geng'],Politoed:['toed'],Pelipper:['peli'],Terrakion:['terra'],Latios:['lati','tios'],Latias:['lati','tias'],Heatran:['tran'],Greninja:['gren','ninja'],Floette:['flo'],Arcanine:['arc'],'Kommo-o':['kommo'],Baxcalibur:['bax'],Excadrill:['drill'],Grimmsnarl:['grimm'],Sinistcha:['sinis','matcha'],Staraptor:['raptor'],Swampert:['pert'],Golisopod:['goli'],Glimmora:['glim'],Tsareena:['tsar'],Flamigo:['flami'],Armarouge:['armo'],Zangoose:['zang'],Froslass:['fros'],Raichu:['rai'],Regigigas:['gigas'],Camerupt:['camel'],Venusaur:['venu'],Kangaskhan:['kanga'],Lucario:['luc'],Scizor:['sciz'],Gyarados:['gyara','gyara'],Hydreigon:['hydra'],Dragapult:['pult'],Annihilape:['ape'],Toxtricity:['toxt'],Corviknight:['corv']};
const REGION = {Alola:['alolan','a'], Hisui:['hisuian','h'], Galar:['galarian','g']};

const Search = (() => {
  // usage % per exact species (Pikalytics merges Megas into the base name; map them onto the form actually used)
  const usage = {}, usageExact = {};
  for (const [n, u] of USAGE) {
    const k = SPECIES_TO_THREAT[n], sp = k ? THREATS[k].species : n;
    usageExact[sp] = Math.max(usageExact[sp] || 0, u); usage[sp] = Math.max(usage[sp] || 0, u);
    if (sp !== n) usage[n] = Math.max(usage[n] || 0, u * 0.5);
  }
  const teamSpecies = new Set(TEAM_DEFAULT.flatMap(s => [s.species, s.mega].filter(Boolean)));
  const species = Object.keys(DEX).map(name => {
    const al = new Set([name, disp(name)]);
    const b = name.split('-')[0] === 'Kommo' ? 'Kommo-o' : name.replace(/-(Mega.*|Alola|Hisui|Galar|.*)$/, '');
    const bases = [b, ...(NICK[b] || [])];
    let m;
    if ((m = name.match(/-Mega(?:-([XYZ]))?$/))) {
      const f = (m[1] || '').toLowerCase();
      for (const x of bases) for (const t of [`mega ${x} ${f}`, `${x} mega ${f}`, `m ${x} ${f}`, `m${x} ${f}`, `${x} ${f}`.trim(), x]) al.add(t);
    } else if ((m = name.match(/-(Alola|Hisui|Galar)$/))) {
      for (const x of bases) for (const r of REGION[m[1]]) { al.add(`${r} ${x}`); al.add(`${r}${x}`); al.add(`${x} ${m[1]}`); }
    } else { for (const x of bases) al.add(x); }
    return { name, aliases: [...al].map(norm), pop: (usage[name] || 0) + (teamSpecies.has(name) ? 4 : 0), u: usageExact[name] || 0, types: DEX[name].types };
  });
  function speciesSearch(q, opt = {}) {
    const n = norm(q), exclude = opt.exclude || new Set();
    return species.filter(s => !exclude.has(s.name)).map(s => ({ ...s, score: n ? matchScore(n, s.aliases) : 0 }))
      .filter(s => !n || s.score > 0)
      .map(s => ({ ...s, rank: s.score + s.pop * 4 })).sort((a, b) => b.rank - a.rank || a.name.localeCompare(b.name));
  }
  function bestSpecies(q) { const r = speciesSearch(q)[0]; return r && r.score >= 500 ? r.name : null; }

  // Moves the species is known to use: meta set, Pikalytics top moves, your team set.
  function knownMoves(sp) {
    const out = new Map();
    const k = SPECIES_TO_THREAT[sp] || SPECIES_TO_THREAT[baseName(sp)];
    const usageName = k ? THREATS[k].u : null;
    const det = USAGE_DETAIL[usageName || sp] || USAGE_DETAIL[baseName(sp)];
    if (det) det.split('|')[0].split(' · ').forEach(x => { const mm = x.match(/^(.*) (\d+)$/); if (mm && MOVES[mm[1]]) out.set(mm[1], +mm[2]); });
    if (k) THREATS[k].moves.forEach(mv => { if (!out.has(mv)) out.set(mv, null); });
    TEAM_DEFAULT.filter(s => s.species === sp || s.mega === sp).forEach(s => s.moves.forEach(mv => out.set(mv, out.get(mv) ?? 'team')));
    return out;
  }
  function commonItems(sp) {
    const k = SPECIES_TO_THREAT[sp] || SPECIES_TO_THREAT[baseName(sp)];
    const det = USAGE_DETAIL[k ? THREATS[k].u : sp];
    const out = new Map();
    if (/-Mega/.test(sp)) out.set('Mega Stone', 100);
    if (det) (det.split('|')[1] || '').split(' · ').forEach(x => { const mm = x.match(/^(.*?) (\d+)$/); if (!mm) return; let it = mm[1]; if (/ite( [XYZ])?$/.test(it) || /nite$/.test(it)) it = 'Mega Stone'; if (it === 'Sitrus') it = 'Sitrus Berry'; if (it === 'Specs') it = 'Choice Specs'; if (it === 'Shuca') it = 'Shuca Berry'; if (it === 'Chople') it = 'Chople Berry'; if (ITEMS.includes(it) && !out.has(it)) out.set(it, +mm[2]); });
    return out;
  }
  const MOVE_ALIASES = {'Earthquake':['eq'],'High Horsepower':['hhp'],'U-turn':['uturn','u turn'],'Make It Rain':['mir'],'Freeze-Dry':['freeze dry','fd']};
  const moves = Object.values(MOVES).map(m => ({ ...m, aliases: [m.name, initials(m.name), ...(MOVE_ALIASES[m.name] || [])].map(norm) }));
  function moveSearch(q, sp) {
    const n = norm(q), known = sp ? knownMoves(sp) : new Map(), stab = new Set(DEX[sp]?.types || []);
    return moves.map(m => {
      const s = n ? matchScore(n, m.aliases) : 0;
      const kn = known.has(m.name);
      const ctx = (kn ? 400 + (typeof known.get(m.name) === 'number' ? known.get(m.name) * 2 : 50) : 0) + (m.cat !== 'St' && stab.has(m.type) ? 60 + m.bp / 4 : 0) + (m.cat !== 'St' ? m.bp / 10 : 0);
      return { ...m, score: s, known: kn ? known.get(m.name) : undefined, rank: (n ? s : 0) + ctx };
    }).filter(m => !n || m.score > 0).sort((a, b) => b.rank - a.rank);
  }
  const ITEM_ALIASES = {'Life Orb':['lo'],'Assault Vest':['av','vest'],'Focus Sash':['sash','fs'],'Choice Scarf':['scarf','cs'],'Choice Specs':['specs'],'Choice Band':['band','cb'],'Rocky Helmet':['helmet','rh'],'Sitrus Berry':['sitrus'],'Weakness Policy':['wp'],'Light Clay':['clay'],'White Herb':['herb'],'Mega Stone':['mega','ite','stone'],'Leftovers':['lefties','lefty']};
  const ITEM_DESC = {'Mega Stone':'Mega Evolves','Life Orb':'×1.3 damage, 10% recoil','Choice Band':'×1.5 Atk, locked','Choice Specs':'×1.5 SpA, locked','Choice Scarf':'×1.5 Speed, locked','Assault Vest':'×1.5 SpD, no status moves','Expert Belt':'×1.2 on super-effective','Focus Sash':'Survive one hit from full','Sitrus Berry':'Heal 25% at half HP','Leftovers':'Heal 1/16 each turn','Rocky Helmet':'1/6 damage to contact attackers','Light Clay':'Screens last 8 turns','Grassy Seed':'+1 Def in Grassy Terrain','Psychic Seed':'+1 SpD in Psychic Terrain','White Herb':'Restores lowered stats once','Mirror Herb':'Copies foe stat boosts','Air Balloon':'Ground immunity until hit','Weakness Policy':'+2 Atk/SpA when hit SE','Toxic Orb':'Badly poisons holder','Flame Orb':'Burns holder','Normal Gem':'×1.3 first Normal move','Muscle Band':'×1.1 physical','Wise Glasses':'×1.1 special','Adrenaline Orb':'+1 Speed when Intimidated'};
  const items = ITEMS.map(name => ({ name, aliases: [name, initials(name), ...(ITEM_ALIASES[name] || [])].map(norm), desc: ITEM_DESC[name] || (RESIST_BERRIES[name] ? `Halves a super-effective ${RESIST_BERRIES[name]} hit` : TYPE_ITEMS[name] ? `×1.2 ${TYPE_ITEMS[name]} moves` : '') }));
  function itemSearch(q, sp) {
    const n = norm(q), common = sp ? commonItems(sp) : new Map();
    return items.map(it => { const s = n ? matchScore(n, it.aliases) : 0, c = common.get(it.name); return { ...it, score: s, common: c, rank: (n ? s : 0) + (c !== undefined ? 300 + c * 3 : 0) + (ITEM_DESC[it.name] ? 20 : 0) }; })
      .filter(it => !n || it.score > 0).sort((a, b) => b.rank - a.rank);
  }
  // Paste parser: comma/newline list or a Showdown/Pokepaste export.
  function parseTeam(txt) {
    let names;
    if (/@|Ability:|Nature|EVs:|Stat Points:/i.test(txt)) names = txt.split(/\r?\n\s*\r?\n/).map(b => b.trim().split(/\r?\n/)[0]).filter(Boolean);
    else names = txt.split(/[\n,;/|]+/);
    const out = [];
    for (let l of names) {
      l = l.replace(/@.*$/, '').replace(/\((M|F)\)/g, '').trim();
      const m = l.match(/\(([^)]+)\)\s*$/); if (m) l = m[1];
      const hit = l && bestSpecies(l);
      if (hit && !out.includes(hit)) out.push(hit);
    }
    return out.slice(0, 6);
  }
  return { speciesSearch, bestSpecies, moveSearch, itemSearch, knownMoves, commonItems, parseTeam, usage: usageExact };
})();

/* ---------- autocomplete widget ---------- */
const AC = (() => {
  const box = document.createElement('div');
  box.className = 'acbox'; box.id = 'acbox'; box.setAttribute('role', 'listbox'); box.hidden = true;
  document.body.appendChild(box);
  let cur = null, items = [], active = 0;
  function place() {
    if (!cur) return;
    const r = cur.el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) { close(); return; }
    const w = Math.min(Math.max(r.width, 300), innerWidth - 16);
    box.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; box.style.width = w + 'px';
    const below = innerHeight - r.bottom;
    if (below < 260 && r.top > below) { box.style.top = 'auto'; box.style.bottom = (innerHeight - r.top + 4) + 'px'; box.style.maxHeight = Math.min(380, r.top - 12) + 'px'; }
    else { box.style.bottom = 'auto'; box.style.top = (r.bottom + 4) + 'px'; box.style.maxHeight = Math.min(380, below - 12) + 'px'; }
  }
  function render() {
    box.innerHTML = items.length
      ? items.map((it, i) => `<div class="aco${i === active ? ' on' : ''}" role="option" id="aco${i}" aria-selected="${i === active}" data-i="${i}">${it.html}</div>`).join('')
      : `<div class="acempty">No match — try a nickname like “zard y” or initials like “hhp”</div>`;
    cur.el.setAttribute('aria-activedescendant', items.length ? 'aco' + active : '');
    box.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  }
  function open(c, q) {
    cur = c; items = c.o.source(q).slice(0, c.o.max || 12); active = 0;
    box.hidden = false; c.el.setAttribute('aria-expanded', 'true'); place(); if (cur) render();
  }
  function close() { if (cur) cur.el.setAttribute('aria-expanded', 'false'); box.hidden = true; cur = null; }
  function pick(i) { const c = cur, it = items[i]; if (!c || !it) return; c.el.value = it.value; c.last = it.value; close(); c.o.onPick(it, c.el); }
  box.addEventListener('pointerdown', e => { e.preventDefault(); const o = e.target.closest('.aco'); if (o) pick(+o.dataset.i); });
  addEventListener('scroll', place, true); addEventListener('resize', place);
  function attach(el, o) {
    const c = { el, o, last: el.value };
    el.setAttribute('role', 'combobox'); el.setAttribute('aria-autocomplete', 'list'); el.setAttribute('aria-expanded', 'false'); el.setAttribute('aria-controls', 'acbox');
    el.autocomplete = 'off'; el.spellcheck = false;
    el.addEventListener('focus', () => { c.last = el.value; requestAnimationFrame(() => el.select()); open(c, ''); });
    el.addEventListener('input', () => open(c, el.value));
    el.addEventListener('keydown', e => {
      if (cur !== c) { if (e.key === 'ArrowDown') { open(c, el.value); e.preventDefault(); } return; }
      if (e.key === 'ArrowDown') { active = Math.min(items.length - 1, active + 1); render(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { active = Math.max(0, active - 1); render(); e.preventDefault(); }
      else if (e.key === 'Enter') { if (items.length) { pick(active); e.preventDefault(); } }
      else if (e.key === 'Escape') { el.value = c.last; close(); e.preventDefault(); }
      else if (e.key === 'Tab') { if (items.length && el.value.trim() && el.value !== c.last) pick(active); else close(); }
    });
    el.addEventListener('blur', () => setTimeout(() => {
      if (cur === c) close();
      if (el.value !== c.last) { if (o.onBlur) o.onBlur(el, c); else el.value = c.last; }
    }, 140));
    if (o.onPaste) el.addEventListener('paste', e => o.onPaste(e, el));
    return c;
  }
  return { attach, close };
})();

// Row renderers for the dropdown
const AC_ROWS = {
  species: (s, q) => ({ value: s.name, name: s.name, html: `${spr(s.name, 40, { align: 'center' })}<span class="acl"><b>${highlight(disp(s.name), q)}</b><span class="acs">${s.types.map(t => `<span class="ty" style="--c:${TYPE_COLORS[t]}">${t}</span>`).join(' ')}</span></span><span class="acr">${s.u ? s.u.toFixed(1) + '%' : ''}${THREATS[SPECIES_TO_THREAT[s.name]] && THREATS[SPECIES_TO_THREAT[s.name]].species === s.name ? '<em>set</em>' : ''}</span>` }),
  move: (m, q) => ({ value: m.name, name: m.name, html: `<span class="mvdot" style="--c:${TYPE_COLORS[m.type]}">${m.cat === 'P' ? 'P' : m.cat === 'S' ? 'S' : '·'}</span><span class="acl"><b>${highlight(m.name, q)}</b><span class="acs">${m.type} · ${m.cat === 'St' ? 'status' : (m.cat === 'P' ? 'physical ' : 'special ') + m.bp + ' BP'}${m.acc && m.acc < 100 ? ' · ' + m.acc + '%' : ''}${m.prio ? ' · priority ' + (m.prio > 0 ? '+' : '') + m.prio : ''}${/[sa]/.test(m.f) ? ' · spread' : ''}</span></span><span class="acr">${typeof m.known === 'number' ? m.known + '%' : m.known === 'team' ? '<em>yours</em>' : m.known === null ? '<em>set</em>' : ''}</span>` }),
  item: (it, q) => ({ value: it.name, name: it.name, html: `<span class="acl"><b>${highlight(it.name === 'Mega Stone' ? 'Mega Stone' : it.name, q)}</b><span class="acs">${esc(it.desc)}</span></span><span class="acr">${it.common !== undefined ? it.common + '%' : ''}</span>` })
};
