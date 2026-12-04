/* Damage and speed engine. Gen 9 (Scarlet/Violet) doubles formula, which Champions research reports unchanged,
   with Champions stat points. Mirrors the 4096-based rounding of the Smogon calculator. */
const Calc = (() => {
  const pokeRound = n => (n % 1 > 0.5 ? Math.ceil(n) : Math.floor(n));
  const chain = mods => { let M = 4096; for (const m of mods) if (m !== 4096) M = (M * m + 2048) >> 12; return M; };
  const boosted = (s, b) => b >= 0 ? Math.floor(s * (2 + b) / 2) : Math.floor(s * 2 / (2 - b));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function natMult(nature, stat) { const n = NATURES[nature] || []; return n[0] === stat ? 11 : n[1] === stat ? 9 : 10; }
  function calcStat(base, sp, stat, nature) {
    if (stat === 'hp') return base + sp + 75;
    return Math.floor((base + sp + 20) * natMult(nature, stat) / 10);
  }
  function statsOf(mon) {
    const d = DEX[mon.species]; if (!d) return null;
    const o = {}; STATS.forEach((s, i) => o[s] = calcStat(d.bs[i], (mon.sp || [])[i] || 0, s, mon.nature)); return o;
  }

  const BREAKABLE = new Set(['Levitate','Eelevate','Flash Fire','Flash Fire (active)','Water Absorb','Storm Drain','Dry Skin','Volt Absorb','Lightning Rod','Motor Drive','Sap Sipper','Earth Eater','Well-Baked Body','Thick Fat','Heatproof','Multiscale','Filter','Solid Rock','Fur Coat','Fluffy','Ice Scales','Punk Rock','Marvel Scale','Grass Pelt','Unaware','Bulletproof','Soundproof','Water Bubble','Purifying Salt','Aura Guard','Armor Tail','Queenly Majesty','Sturdy']);
  const ATE = {Aerilate:'Flying',Pixilate:'Fairy',Refrigerate:'Ice',Galvanize:'Electric',Dragonize:'Dragon'};

  function grounded(mon, ab) {
    const d = DEX[mon.species];
    if (d.types.includes('Flying')) return false;
    if (ab === 'Levitate' || ab === 'Eelevate') return false;
    if (mon.item === 'Air Balloon') return false;
    return true;
  }
  function effectiveness(type, defTypes, o = {}) {
    let e = 1;
    for (const t of defTypes) {
      let m = (CHART[type] || {})[t]; if (m === undefined) m = 1;
      if (o.freezeDry && t === 'Water') m = 2;
      if (o.scrappy && t === 'Ghost' && (type === 'Normal' || type === 'Fighting')) m = 1;
      e *= m;
    }
    return e;
  }
  function moveTypeFor(A, moveName, weather) {
    const mv = MOVES[moveName]; let type = mv.type, ate = false, bp = mv.bp;
    if (moveName === 'Weather Ball') {
      const w = A.ability === 'Mega Sol' ? 'sun' : weather;
      const wt = {sun:'Fire', rain:'Water', sand:'Rock', snow:'Ice'}[w]; if (wt) { type = wt; bp = 100; }
    } else if (type === 'Normal' && ATE[A.ability]) { type = ATE[A.ability]; ate = true; }
    if (A.ability === 'Liquid Voice' && mv.f.includes('n')) type = 'Water';
    return { type, ate, bp };
  }

  // Main entry. A attacks D with moveName on field F.
  function damage(A, D, moveName, F = {}) {
    const mv = MOVES[moveName]; if (!mv || mv.cat === 'St') return null;
    const aD = DEX[A.species], dD = DEX[D.species]; if (!aD || !dD) return null;
    const aS = statsOf(A), dS = statsOf(D);
    const aAb = A.ability || '', dAbRaw = D.ability || '';
    const mold = ['Mold Breaker','Teravolt','Turboblaze'].includes(aAb);
    const dAb = mold && BREAKABLE.has(dAbRaw) ? '' : dAbRaw;
    const weather = F.weather || 'none', terrain = F.terrain || 'none';
    const notes = [];
    let { type, ate, bp } = moveTypeFor(A, moveName, weather);
    if (F.bp) bp = +F.bp;
    const attG = grounded(A, aAb), defG = grounded(D, dAb);
    const physical = mv.cat === 'P';
    let spreadMove = mv.f.includes('s') || mv.f.includes('a');

    if (moveName === 'Expanding Force' && terrain === 'psychic' && attG) { bp = 120; spreadMove = true; }
    if (moveName === 'Rising Voltage' && terrain === 'electric' && defG) bp *= 2;
    if (moveName === 'Facade' && A.status && A.status !== 'slp') bp *= 2;
    if (moveName === 'Acrobatics' && (!A.item || A.item === '(none)')) bp *= 2;
    if (['Dragon Energy','Eruption','Water Spout'].includes(moveName)) bp = Math.max(1, Math.floor(150 * (A.hpPct ?? 100) / 100));
    if (moveName === 'Last Respects') bp = 50 + 50 * (F.fainted || 0);
    if (moveName === 'Electro Shot' && weather !== 'rain') notes.push('Electro Shot charges for a turn outside rain.');
    if (moveName === 'Solar Beam' && weather !== 'sun' && aAb !== 'Mega Sol') notes.push('Solar Beam needs a charge turn outside sun.');
    if (['Low Kick','Heavy Slam','Grass Knot','Heat Crash','Crush Grip'].includes(moveName) && !F.bp) notes.push(moveName + ' power depends on weight/HP; set BP override.');
    if (mv.prio > 0 || (moveName === 'Grassy Glide' && terrain === 'grassy' && attG) || (aAb === 'Prankster' && mv.cat === 'St')) {
      if (['Armor Tail','Queenly Majesty','Dazzling'].includes(dAb)) return blocked(A, D, moveName, dAb + ' blocks priority moves.');
      if (terrain === 'psychic' && defG) return blocked(A, D, moveName, 'Psychic Terrain blocks priority moves on grounded targets.');
    }

    // Immunities
    let eff = effectiveness(type, dD.types, { freezeDry: moveName === 'Freeze-Dry', scrappy: ['Scrappy',"Mind's Eye"].includes(aAb) });
    if (type === 'Ground' && !defG) eff = 0;
    const immuneBy = {Fire:['Flash Fire','Flash Fire (active)','Well-Baked Body'], Water:['Water Absorb','Storm Drain','Dry Skin'], Electric:['Volt Absorb','Lightning Rod','Motor Drive'], Grass:['Sap Sipper'], Ground:['Earth Eater']};
    if ((immuneBy[type] || []).includes(dAb)) eff = 0;
    if (dAb === 'Bulletproof' && mv.f.includes('u')) eff = 0;
    if (dAb === 'Soundproof' && mv.f.includes('n')) eff = 0;
    if (eff === 0) return { A, D, move: moveName, type, immune: true, rolls: Array(16).fill(0), min: 0, max: 0, minPct: 0, maxPct: 0, hp: dS.hp, ko: 'No effect', notes, eff };

    const isSpread = spreadMove && F.spread !== false;
    const stabTypes = (aAb === 'Protean' || aAb === 'Libero') ? [type] : aD.types;
    const stab = stabTypes.includes(type) ? (aAb === 'Adaptability' ? 8192 : 6144) : 4096;
    const crit = !!F.crit || moveName === 'Frost Breath';

    // Base power modifiers
    const bpm = [];
    if (aAb === 'Technician' && bp <= 60) bpm.push(6144);
    if (ate) bpm.push(4915);
    if (aAb === 'Iron Fist' && mv.f.includes('p')) bpm.push(4915);
    if (aAb === 'Strong Jaw' && mv.f.includes('b')) bpm.push(6144);
    if (aAb === 'Mega Launcher' && mv.f.includes('l')) bpm.push(6144);
    if (aAb === 'Sharpness' && mv.f.includes('k')) bpm.push(6144);
    if (aAb === 'Tough Claws' && mv.f.includes('c')) bpm.push(5325);
    if (aAb === 'Sheer Force' && mv.f.includes('e')) bpm.push(5325);
    if (aAb === 'Reckless' && mv.f.includes('r')) bpm.push(4915);
    if (aAb === 'Punk Rock' && mv.f.includes('n')) bpm.push(5325);
    if (aAb === 'Sand Force' && weather === 'sand' && ['Rock','Ground','Steel'].includes(type)) bpm.push(5325);
    if (aAb === 'Toxic Boost' && physical && ['psn','tox'].includes(A.status)) bpm.push(6144);
    if (aAb === 'Fire Mane' && type === 'Fire') bpm.push(6144);
    if (type === 'Fairy' && (aAb === 'Fairy Aura' || dAbRaw === 'Fairy Aura' || F.fairyAura)) bpm.push(5448);
    if (F.helpingHand) bpm.push(6144);
    if (moveName === 'Knock Off' && D.item && !['(none)','Mega Stone'].includes(D.item)) bpm.push(6144);
    if (TYPE_ITEMS[A.item] === type) bpm.push(4915);
    if (A.item === 'Muscle Band' && physical) bpm.push(4505);
    if (A.item === 'Wise Glasses' && !physical) bpm.push(4505);
    if (A.item === 'Normal Gem' && type === 'Normal') bpm.push(5325);
    if (attG && ((terrain === 'grassy' && type === 'Grass') || (terrain === 'electric' && type === 'Electric') || (terrain === 'psychic' && type === 'Psychic'))) bpm.push(5325);
    if (defG && terrain === 'misty' && type === 'Dragon') bpm.push(2048);
    if (defG && terrain === 'grassy' && ['Earthquake','Bulldoze'].includes(moveName)) bpm.push(2048);
    const bpFinal = Math.max(1, pokeRound(bp * chain(bpm) / 4096));

    // Attack
    let atkKey = physical ? 'atk' : 'spa'; if (moveName === 'Body Press') atkKey = 'def';
    let rawA = moveName === 'Foul Play' ? dS.atk : aS[atkKey];
    let aBoost = moveName === 'Foul Play' ? (D.boosts?.atk || 0) : (A.boosts?.[atkKey] || 0);
    if (dAb === 'Unaware') aBoost = 0;
    if (crit && aBoost < 0) aBoost = 0;
    let atk = boosted(rawA, clamp(aBoost, -6, 6));
    const am = [];
    if (physical && ['Huge Power','Pure Power'].includes(aAb)) am.push(8192);
    if (physical && A.item === 'Choice Band') am.push(6144);
    if (!physical && A.item === 'Choice Specs') am.push(6144);
    if (physical && aAb === 'Guts' && A.status) am.push(6144);
    if (physical && aAb === 'Hustle') am.push(6144);
    if (!physical && aAb === 'Solar Power' && (weather === 'sun' || aAb === 'Mega Sol')) am.push(6144);
    if (aAb === 'Flash Fire (active)' && type === 'Fire') am.push(6144);
    if (aAb === 'Transistor' && type === 'Electric') am.push(5325);
    if (aAb === "Dragon's Maw" && type === 'Dragon') am.push(6144);
    if (aAb === 'Steelworker' && type === 'Steel') am.push(6144);
    if (aAb === 'Water Bubble' && type === 'Water') am.push(8192);
    const pinch = {Blaze:'Fire', Torrent:'Water', Overgrow:'Grass', Swarm:'Bug'}[aAb];
    if (pinch === type && (A.hpPct ?? 100) <= 33.4) am.push(6144);
    if (dAb === 'Thick Fat' && (type === 'Fire' || type === 'Ice')) am.push(2048);
    if (dAb === 'Heatproof' && type === 'Fire') am.push(2048);
    if (dAb === 'Water Bubble' && type === 'Fire') am.push(2048);
    if (dAb === 'Purifying Salt' && type === 'Ghost') am.push(2048);
    atk = Math.max(1, pokeRound(atk * chain(am) / 4096));

    // Defense
    const hitsPhys = physical || ['Psyshock','Psystrike','Secret Sword'].includes(moveName);
    const defKey = hitsPhys ? 'def' : 'spd';
    let dBoost = D.boosts?.[defKey] || 0;
    if (aAb === 'Unaware' || ['Sacred Sword','Darkest Lariat'].includes(moveName)) dBoost = 0;
    if (crit && dBoost > 0) dBoost = 0;
    let def = boosted(dS[defKey], clamp(dBoost, -6, 6));
    if (aAb !== 'Mega Sol') {
      if (weather === 'sand' && dD.types.includes('Rock') && !hitsPhys) def = pokeRound(def * 3 / 2);
      if (weather === 'snow' && dD.types.includes('Ice') && hitsPhys) def = pokeRound(def * 3 / 2);
    }
    const dm = [];
    if (!hitsPhys && D.item === 'Assault Vest') dm.push(6144);
    if (hitsPhys && dAb === 'Fur Coat') dm.push(8192);
    if (hitsPhys && dAb === 'Marvel Scale' && D.status) dm.push(6144);
    if (hitsPhys && dAb === 'Grass Pelt' && terrain === 'grassy') dm.push(6144);
    def = Math.max(1, pokeRound(def * chain(dm) / 4096));

    // Final modifiers
    const fm = [];
    const scr = F.screen || 'none';
    if (!crit && aAb !== 'Infiltrator' && (scr === 'veil' || (scr === 'reflect' && hitsPhys) || (scr === 'light' && !hitsPhys))) fm.push(2732);
    if ((dAb === 'Multiscale' || dAbRaw === 'Shadow Shield') && (D.hpPct ?? 100) >= 100) fm.push(2048);
    if (eff > 1 && (['Filter','Solid Rock'].includes(dAb) || dAbRaw === 'Prism Armor')) fm.push(3072);
    if (dAb === 'Fluffy' && mv.f.includes('c')) fm.push(2048);
    if (dAb === 'Ice Scales' && !physical) fm.push(2048);
    if (dAb === 'Punk Rock' && mv.f.includes('n')) fm.push(2048);
    if (dAb === 'Aura Guard' && mv.f.includes('c')) fm.push(2048);
    if (aAb === 'Tinted Lens' && eff < 1) fm.push(8192);
    if (aAb === 'Sniper' && crit) fm.push(6144);
    if (A.item === 'Expert Belt' && eff > 1) fm.push(4915);
    if (A.item === 'Life Orb') fm.push(5324);
    if (RESIST_BERRIES[D.item] === type && eff > 1) fm.push(2048);
    if (dAb === 'Fluffy' && type === 'Fire') fm.push(8192);
    const finalMod = chain(fm);
    const burn = A.status === 'brn' && physical && aAb !== 'Guts' && moveName !== 'Facade';
    const wAtt = aAb === 'Mega Sol' ? 'sun' : weather;

    const rollsFor = (bpX, child) => {
      let base = Math.floor(Math.floor(22 * bpX * atk / def) / 50) + 2;
      if (isSpread) base = pokeRound(base * 3072 / 4096);
      if (child) base = pokeRound(base * 1024 / 4096);
      if (wAtt === 'sun') { if (type === 'Fire') base = pokeRound(base * 6144 / 4096); else if (type === 'Water') base = pokeRound(base * 2048 / 4096); }
      if (wAtt === 'rain') { if (type === 'Water') base = pokeRound(base * 6144 / 4096); else if (type === 'Fire') base = pokeRound(base * 2048 / 4096); }
      if (crit) base = Math.floor(base * 1.5);
      const out = [];
      for (let i = 0; i < 16; i++) {
        let x = Math.floor(base * (85 + i) / 100);
        if (stab !== 4096) x = x * stab / 4096;
        x = Math.floor(pokeRound(x) * eff);
        if (burn) x = Math.floor(x / 2);
        out.push(pokeRound(Math.max(1, x * finalMod / 4096)));
      }
      return out;
    };

    // Hits
    let hitRolls, hitDist;
    const multi = MULTI[moveName];
    if (moveName === 'Triple Axel') {
      hitRolls = [rollsFor(bpFinal), rollsFor(Math.max(1, pokeRound(40 * chain(bpm) / 4096))), rollsFor(Math.max(1, pokeRound(60 * chain(bpm) / 4096)))];
      hitDist = [[3, 1]];
    } else if (multi) {
      const r = rollsFor(bpFinal);
      const [lo, hi] = multi;
      if (lo === hi || aAb === 'Skill Link') { const n = aAb === 'Skill Link' ? hi : lo; hitRolls = Array(n).fill(r); hitDist = [[n, 1]]; }
      else { hitRolls = Array(5).fill(r); hitDist = [[2, .35], [3, .35], [4, .15], [5, .15]]; }
    } else if (aAb === 'Parental Bond' && !isSpread) {
      hitRolls = [rollsFor(bpFinal), rollsFor(bpFinal, true)]; hitDist = [[2, 1]];
    } else { hitRolls = [rollsFor(bpFinal)]; hitDist = [[1, 1]]; }

    const maxHit = hitDist[hitDist.length - 1][0], minHit = hitDist[0][0];
    const sumMin = n => hitRolls.slice(0, n).reduce((s, r) => s + r[0], 0);
    const sumMax = n => hitRolls.slice(0, n).reduce((s, r) => s + r[15], 0);
    const min = sumMin(minHit), max = sumMax(maxHit);
    const hp = dS.hp, curHP = Math.max(1, Math.round(hp * (D.hpPct ?? 100) / 100));
    const dist = moveDist(hitRolls, hitDist);
    const ko = koText(dist, D, hp, curHP, hitDist.length > 1 || maxHit > 1);
    if (dAbRaw === 'Water Compaction' && type === 'Water') notes.push('Water Compaction: +2 Def after each Water hit' + (physical ? ' (later hits are weaker).' : '.'));
    if (D.item === 'Focus Sash' && (D.hpPct ?? 100) >= 100 && maxHit === 1 && max >= curHP) notes.push('Focus Sash leaves it at 1 HP on the first KO hit.');
    if (aAb === 'Mega Sol') notes.push('Mega Sol: moves act as if in sun.');
    if (mv.acc && mv.acc < 100 && !(moveName === 'Blizzard' && weather === 'snow') && !(['Hurricane','Thunder'].includes(moveName) && weather === 'rain') && !['No Guard'].includes(aAb)) notes.push(moveName + ' is ' + mv.acc + '% accurate.');
    return {
      A, D, move: moveName, type, cat: mv.cat, eff, crit, isSpread, stab: stab > 4096, bp: bpFinal, atk, def,
      rolls: hitRolls[0], hitRolls, hitDist, min, max, hp, curHP,
      minPct: +(min / hp * 100).toFixed(1), maxPct: +(max / hp * 100).toFixed(1), ko, notes
    };
  }
  function blocked(A, D, move, why) { const hp = statsOf(D).hp; return { A, D, move, blocked: true, rolls: Array(16).fill(0), min: 0, max: 0, minPct: 0, maxPct: 0, hp, ko: 'Blocked', notes: [why] }; }

  // Probability distribution (Map dmg -> p) for one use of the move.
  function moveDist(hitRolls, hitDist) {
    const one = r => { const m = new Map(); r.forEach(x => m.set(x, (m.get(x) || 0) + 1 / 16)); return m; };
    const conv = (a, b) => { const m = new Map(); for (const [x, p] of a) for (const [y, q] of b) m.set(x + y, (m.get(x + y) || 0) + p * q); return m; };
    const total = new Map();
    let acc = new Map([[0, 1]]), n = 0;
    for (const [hits, p] of hitDist) {
      while (n < hits) { acc = conv(acc, one(hitRolls[n])); n++; }
      for (const [x, q] of acc) total.set(x, (total.get(x) || 0) + p * q);
    }
    return total;
  }
  // KO chances over up to 4 uses, with Sitrus Berry and Focus Sash.
  function koText(dist, D, maxHP, curHP, multiHit) {
    const sitrus = D.item === 'Sitrus Berry', sash = D.item === 'Focus Sash' && curHP >= maxHP && !multiHit;
    let states = new Map([[curHP * 2, 1]]); // key = hp*2 + berryUsed
    for (let n = 1; n <= 4; n++) {
      const next = new Map(); let koP = 0;
      for (const [key, p] of states) {
        const hp = key >> 1; let used = key & 1;
        for (const [dmg, q] of dist) {
          let left = hp - dmg;
          if (left <= 0 && sash && n === 1 && hp >= maxHP) left = 1;
          if (left <= 0) { koP += p * q; continue; }
          let u = used;
          if (sitrus && !u && left <= maxHP / 2) { left = Math.min(maxHP, left + Math.floor(maxHP / 4)); u = 1; }
          const k = left * 2 + u; next.set(k, (next.get(k) || 0) + p * q);
        }
      }
      const cum = 1 - [...next.values()].reduce((s, v) => s + v, 0);
      if (cum > 0.0005) {
        const pct = cum >= 0.9995 ? 'guaranteed' : (cum * 100).toFixed(1) + '% chance to';
        const lbl = n === 1 ? 'OHKO' : n + 'HKO';
        const sashHeld = sash && n === 2 && Math.max(...dist.keys()) >= curHP;
        return (pct === 'guaranteed' ? 'guaranteed ' + lbl : pct + ' ' + lbl) + (sashHeld ? ' (Focus Sash)' : sitrus && n > 1 ? ' (with Sitrus)' : '');
      }
      states = next;
    }
    return '5+ hits to KO';
  }

  function speedOf(mon, o = {}) {
    const st = statsOf(mon); if (!st) return 0;
    let s = boosted(st.spe, clamp((mon.boosts?.spe || 0) + (o.stage || 0), -6, 6));
    const m = [];
    if (mon.item === 'Choice Scarf') m.push(6144);
    if (o.unburden) m.push(8192);
    const ab = mon.ability, w = o.weather;
    if ((ab === 'Swift Swim' && w === 'rain') || (ab === 'Chlorophyll' && w === 'sun') || (ab === 'Sand Rush' && w === 'sand') || (ab === 'Slush Rush' && w === 'snow')) m.push(8192);
    if (o.tailwind) m.push(8192);
    s = pokeRound(s * chain(m) / 4096);
    if (o.para) s = Math.floor(s / 2);
    return s;
  }

  // Best damaging move of A into D (by max %).
  function best(A, D, F) {
    let top = null;
    for (const m of A.moves || []) {
      const r = damage(A, D, m, F); if (!r || r.blocked) continue;
      if (!top || r.maxPct > top.maxPct) top = r;
    }
    return top;
  }

  return { statsOf, calcStat, damage, speedOf, best, effectiveness, grounded, pokeRound, chain };
})();
if (typeof module !== 'undefined') module.exports = Calc;
