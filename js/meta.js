/* Team, meta snapshot and game notes.
   Usage: Pikalytics, Pokémon Champions VGC 2026 Reg M-D, last ~2 weeks of tournaments, read 4 Dec 2026.
   Threat spreads are estimates (Pikalytics publishes items, moves and abilities, not spreads) — edit them in the Calc tab. */

const META_DATE = '4 Dec 2026';
const REG = { name: 'Regulation M-D', dates: '2 Dec 2026 – 3 Mar 2027', season: 'Season M-9 runs 2 Dec – 6 Jan' };

// CybertronVGC's team (Team ID W9GY2UQ8G6). SP order: HP, Atk, Def, SpA, SpD, Spe.
const TEAM_DEFAULT = [
  { id:'latias', species:'Latias', item:'Sitrus Berry', ability:'Levitate', nature:'Calm', sp:[32,0,17,0,10,7],
    moves:['Draco Meteor','Mist Ball','Tailwind','Recover'] },
  { id:'heatran', species:'Heatran', mega:'Heatran-Mega', item:'Mega Stone', ability:'Flash Fire', megaAbility:'Water Compaction', nature:'Modest', sp:[32,0,11,15,0,8],
    moves:['Heat Wave','Flash Cannon','Earth Power','Protect'] },
  { id:'greninja', species:'Greninja', item:'Focus Sash', ability:'Battle Bond', nature:'Timid', sp:[2,0,0,32,0,32],
    moves:['Water Shuriken','Icy Wind','Dark Pulse','Protect'] },
  { id:'rillaboom', species:'Rillaboom', item:'Assault Vest', ability:'Grassy Surge', nature:'Adamant', sp:[32,15,0,0,18,1],
    moves:['Wood Hammer','Grassy Glide','Fake Out','High Horsepower'] },
  { id:'ninetales', species:'Ninetales-Alola', item:'Light Clay', ability:'Snow Warning', nature:'Timid', sp:[32,0,0,2,0,32],
    moves:['Aurora Veil','Blizzard','Freeze-Dry','Protect'] },
  { id:'sneasler', species:'Sneasler', item:'Grassy Seed', ability:'Unburden', nature:'Adamant', sp:[23,20,0,0,5,18],
    moves:['Dire Claw','Close Combat','Swords Dance','Protect'] }
];

const ROLES = {
  latias: { role:'Speed control and bulky Dragon damage.', notes:['Tailwind turns the slow half of the team (Heatran, Rillaboom) into threats.','Mist Ball spreads chip and SpA drops; Recover lets it keep cycling Tailwind.','Watch out: no Protect, low damage, and Steel types (opposing Heatran, Gholdengo, Archaludon, Kingambit) wall it.'] },
  heatran: { role:'Mega Evolves. Main special attacker with spread Heat Wave.', notes:['Mega Heatran: 175 base SpA (tied for highest in the game), coverage that hits most of the meta for 50%+.','Water Compaction: +2 Def every time a Water move hits it. Water Shuriken from Greninja can trigger it, but it is not consistent.','Watch out: 4x Ground, Water, Fighting (Close Combat). It gets slower when it Megas (105 → 95 Speed). Play it cautiously.'] },
  greninja: { role:'Fast lead: Icy Wind speed control, priority Water Shuriken, Focus Sash.', notes:['Icy Wind into a Tailwind-less field gives Heatran and Rillaboom the speed they lack.','Battle Bond: +1 Atk, SpA and Spe once, after it gets a KO.','Watch out: damage can fall short; priority attacks (Fake Out, Sucker Punch, Aqua Jet, Grassy Glide) break the Sash.'] },
  rillaboom: { role:'Fake Out, Grassy Terrain and Assault Vest bulk.', notes:['Grassy Surge activates Sneasler\'s Grassy Seed (+1 Def, Unburden doubles Speed).','Grassy Glide gets +1 priority in its terrain; High Horsepower hits opposing Heatran.','Watch out: Flying types, and no U-turn to pivot.'] },
  ninetales: { role:'Snow and Aurora Veil. The weather-control pick.', notes:['Bring it when the opponent has weather (sun, rain, sand). Switch it in to take weather back.','Aurora Veil (8 turns with Light Clay) cuts damage to about two-thirds for your side.','Watch out: it needs to get Veil up before it is KOed.'] },
  sneasler: { role:'Unburden sweeper with Swords Dance.', notes:['On entry with Grassy Terrain up, the Seed pops: +1 Def and Speed doubles.','A +2 Close Combat or Dire Claw removes most of the field; great into opposing Heatran.','Watch out: Ghost types wall it; it needs a free turn for Swords Dance.'] }
};

// The four common leads from the video.
const COMBOS = [
  { id:1, name:'Default', lead:['greninja','heatran'], back:['rillaboom','latias|sneasler'],
    plan:'Default mode. Look for quick KOs with super-effective hits, or stack your defence at once to survive big hits. Latias in the back gives speed control; Sneasler gives more burst damage.' },
  { id:2, name:'Weather control', lead:['greninja','heatran'], back:['latias','ninetales'],
    plan:'Strong into teams with weather (Charizard Y + Venusaur sun, rain). Bait out their weather, switch Ninetales in to take weather control, then find strong angles for Heatran.' },
  { id:3, name:'Latias lead', lead:['greninja|rillaboom','latias'], back:['heatran','sneasler'],
    plan:'Lead Latias for early Tailwind and to KO Sneasler or opposing Dragons. Against Dondozo, bring Alolan Ninetales instead of Heatran.' },
  { id:4, name:'Fake Out + Swords Dance', lead:['rillaboom','sneasler'], back:['heatran','+1'],
    plan:'Fake Out plus Swords Dance pressure. Strong against teams with few answers to a +2 Sneasler (for example no Ghost types). Puts a lot of pressure on an opposing Heatran.' }
];
const COMBO_TIP = 'Do not auto-pilot into stacking defence with the Greninja + Heatran lead. Heatran in the back is stronger when the opponent has several clear answers to it.';

const WATCHOUTS = {
  heatranStruggles:['Bulky Water types (Dondozo, Mega Tatsugiri)','Ground attacks (opposing Heatran, Garchomp, Earth Power Regidrago)','Fighting attacks (Close Combat)','Limited damage into Dragon types'],
  other:['Water Shuriken onto your own Mega Heatran does 18–60% (expect 25–40%) — the calc tab reproduces this.','Heatran loses Speed when it Megas: be careful of very fast Pokémon and Choice Scarf.','Making good switches matters a lot with this team.'],
  impressions:['A real addition to the format, but it competes with regular Heatran holding an item.','Do not over-focus on setting up Water Compaction. Greninja was an impressive partner anyway; a Body Press + physical Greninja version, or Flip Turn users like Basculegion, are options.','Hard to use on closed-teamsheet best-of-one ladder right now: many opposing Heatran with varied items and speeds, and everyone carries random Ground coverage for it.','A very real threat in open-teamsheet best-of-three, where knowing their super-effective hits on it is huge.']
};

// Pikalytics Reg M-D top 50: [name, usage %, win %]
const USAGE = [
['Rillaboom',39.89,50.66],['Sneasler',30.58,51.93],['Whimsicott',30.06,52.06],['Heatran',27.24,49.23],['Regidrago',27.07,55.0],
['Gholdengo',22.20,50.15],['Basculegion',18.39,52.62],['Incineroar',17.47,48.28],['Regieleki',16.09,52.55],['Charizard',15.57,50.49],
['Garchomp',15.47,48.37],['Archaludon',14.66,45.71],['Pelipper',14.03,50.27],['Dondozo',13.38,50.50],['Raichu',12.37,51.70],
['Tatsugiri',12.12,50.94],['Primarina',11.70,53.79],['Indeedee-F',11.52,51.28],['Farigiraf',11.32,53.87],['Froslass',10.85,55.80],
['Kingambit',8.97,51.01],['Terrakion',8.73,52.73],['Latios',7.55,50.0],['Sinistcha',7.54,46.90],['Grimmsnarl',6.96,43.15],
['Salamence',6.89,52.56],['Staraptor',6.49,53.01],['Floette-Eternal',6.41,54.46],['Zangoose',5.61,47.88],['Milotic',5.38,42.91],
['Latias',5.30,47.12],['Gengar',4.82,43.68],['Gardevoir',4.79,51.39],['Armarouge',4.37,51.75],['Regigigas',4.09,41.49],
['Dragonite',4.01,48.93],['Swampert',3.97,47.24],['Sylveon',3.89,55.39],['Golisopod',3.87,55.42],['Flamigo',3.36,48.44],
['Arcanine-Hisui',3.35,48.15],['Greninja',3.24,42.65],['Basculegion-F',3.11,52.76],['Tatsugiri-Droopy',3.00,54.60],['Glimmora',2.77,51.20],
['Politoed',2.61,29.56],['Tyranitar',2.56,43.87],['Talonflame',2.36,52.42],['Ninetales-Alola',2.35,52.44],['Tsareena',2.21,52.16]];

// Common usage details from Pikalytics (top moves %, items %, teammates) for the meta table.
const USAGE_DETAIL = {
 'Rillaboom':'Fake Out 57 · Grassy Glide 42 · Wood Hammer 38 · High Horsepower 21 · U-turn 16|Rocky Helmet 37 · Life Orb 34 · Assault Vest 8|Heatran, Sneasler, Whimsicott',
 'Sneasler':'Close Combat 53 · Fake Out 41 · Dire Claw 39 · Protect 31|White Herb 53 · Psychic Seed 20 · Grassy Seed 17|Rillaboom, Regidrago, Whimsicott',
 'Whimsicott':'Tailwind 79 · Moonblast 64 · Protect 39 · Encore 26|Focus Sash 96|Regidrago, Gholdengo, Sneasler',
 'Heatran':'Heat Wave 48 · Protect 42 · Earth Power 31 · Flash Cannon 18 · Magma Storm 5|Heatranite 59 · Life Orb 16 · Leftovers 12 · Shuca 8|Rillaboom, Sneasler, Froslass',
 'Regidrago':'Dragon Energy 67 · Protect 39 · Draco Meteor 30 · Earth Power 23|Life Orb 98|Whimsicott, Sneasler, Gholdengo',
 'Gholdengo':'Make It Rain 45 · Shadow Ball 31 · Protect 12 · Nasty Plot 11 · Power Gem 9|Life Orb 77 · Sitrus 10 · Specs 6|Whimsicott, Regidrago, Charizard',
 'Basculegion':'Last Respects 40 · Aqua Jet 28 · Wave Crash 27 · Protect 11 · Flip Turn 9|Life Orb 52 · Focus Sash 25 · Rocky Helmet 13|Sneasler, Whimsicott, Regidrago',
 'Incineroar':'Fake Out 62 · Parting Shot 37 · Flare Blitz 35 · Darkest Lariat 14|Sitrus 58 · Air Balloon 20 · Mirror Herb 7|Rillaboom, Garchomp, Regidrago',
 'Regieleki':'Electroweb 46 · Thunderbolt 35 · Volt Switch 25 · Protect 24|Focus Sash 59 · Life Orb 25|Rillaboom, Heatran, Froslass',
 'Charizard':'Heat Wave 55 · Protect 37 · Weather Ball 37 · Solar Beam 11|Charizardite Y 99|Gholdengo, Whimsicott, Regidrago',
 'Garchomp':'Protect 27 · Dragon Claw 22 · Earthquake 18 · Stomping Tantrum 17 · Rock Slide 15 · Earth Power 14|Life Orb 49 · Garchompite Z 42|Archaludon, Charizard, Rillaboom',
 'Archaludon':'Electro Shot 46 · Flash Cannon 39 · Dragon Pulse 36 · Protect 35|Leftovers 97|Pelipper, Garchomp, Grimmsnarl',
 'Pelipper':'Hurricane 41 · Weather Ball 30 · Tailwind 25 · Wide Guard 19|Sitrus 69 · Focus Sash 28|Archaludon, Grimmsnarl, Garchomp',
 'Dondozo':'Order Up 56 · Protect 46 · Earthquake 37 · Wave Crash 30|Leftovers 90|Tatsugiri, Rillaboom, Whimsicott',
 'Raichu':'Fake Out 52 · Zap Cannon 43 · Protect 31 · Focus Blast 23|Raichunite Y 72 · Raichunite X 25|Rillaboom, Primarina, Heatran',
 'Tatsugiri':'Protect 27 · Muddy Water 23 · Draco Meteor 17 · Icy Wind 15 · Endure 11|Tatsugirinite 70 · Toxic Orb 25|Dondozo, Rillaboom, Whimsicott',
 'Primarina':'Hyper Voice 51 · Moonblast 44 · Protect 36 · Calm Mind 18|Leftovers 69 · Life Orb 16|Rillaboom, Heatran, Sneasler',
 'Indeedee-F':'Follow Me 55 · Helping Hand 38 · Psychic 35 · Trick Room 17|Sitrus 45 · Psychic Seed 34|Sneasler, Gardevoir, Regidrago',
 'Farigiraf':'Trick Room 55 · Psychic 37 · Helping Hand 33 · Protect 16|Sitrus 86|Rillaboom, Heatran, Regidrago',
 'Froslass':'Blizzard 64 · Aurora Veil 41 · Protect 35 · Shadow Ball 30|Froslassite 99|Rillaboom, Heatran, Regieleki',
 'Kingambit':'Sucker Punch 60 · Kowtow Cleave 49 · Iron Head 20 · Protect 19 · Low Kick 8|Life Orb 52 · Chople 25|Sneasler, Rillaboom, Whimsicott',
 'Terrakion':'Rock Slide 55 · Protect 35 · Close Combat 29 · Sacred Sword 8|Life Orb 74|Whimsicott, Regidrago, Gholdengo',
 'Latios':'Draco Meteor 41 · Luster Purge 32 · Protect 24 · Tailwind 9|Latiosite 87|Heatran, Rillaboom, Regieleki',
 'Sinistcha':'Matcha Gotcha 44 · Rage Powder 41 · Trick Room 19 · Protect 13|Sitrus 57 · Leftovers 16|Incineroar, Heatran, Archaludon',
 'Grimmsnarl':'Light Screen 85 · Reflect 82 · Spirit Break 59 · Parting Shot 43|Rocky Helmet 43 · Light Clay 17|Archaludon, Pelipper, Garchomp',
 'Salamence':'Hyper Voice 56 · Tailwind 44 · Draco Meteor 36 · Protect 35|Salamencite 94|Rillaboom, Heatran, Sneasler',
 'Staraptor':'Close Combat 53 · Protect 41 · Brave Bird 39 · Tailwind 29|Staraptite 98|Rillaboom, Raichu, Gholdengo',
 'Floette-Eternal':'Dazzling Gleam 52 · Protect 40 · Moonblast 35 · Calm Mind 23 · Light of Ruin 10|Floettite 99|Rillaboom, Incineroar, Basculegion',
 'Zangoose':'Fake Out 62 · Facade 47 · Protect 18 · Knock Off 15|Toxic Orb 94|Whimsicott, Rillaboom, Heatran',
 'Milotic':'Scald 47 · Icy Wind 25 · Ice Beam 21 · Muddy Water 20|Leftovers 64|Rillaboom, Sneasler, Heatran',
 'Latias':'Mist Ball 35 · Tailwind 27 · Protect 22 · Dragon Pulse 18 · Draco Meteor 16|Latiasite 83 · Sitrus 7|Rillaboom, Heatran, Sneasler',
 'Gengar':'Protect 69 · Perish Song 55 · Sludge Bomb 30 · Shadow Ball 26|Gengarite 97|Incineroar, Rillaboom, Archaludon',
 'Gardevoir':'Hyper Voice 58 · Protect 43 · Expanding Force 41|Gardevoirite 99|Indeedee-F, Sneasler, Regidrago',
 'Armarouge':'Expanding Force 50 · Heat Wave 23 · Protect 20 · Armor Cannon 15|Weakness Policy 76|Indeedee-F, Sneasler, Gardevoir',
 'Regigigas':'Protect 38 · Drain Punch 26 · Body Slam 18 · Knock Off 17|Life Orb 33 · Leftovers 27|Rillaboom, Grafaiai, Starmie',
 'Dragonite':'Dragon Pulse 41 · Protect 29 · Tailwind 18 · Flamethrower 15 · Extreme Speed 12|Dragoninite 73|Basculegion, Incineroar, Rillaboom',
 'Swampert':'Ice Punch 37 · High Horsepower 36 · Protect 36 · Wave Crash 34|Swampertite 95|Pelipper, Archaludon, Regieleki',
 'Sylveon':'Hyper Voice 67 · Detect 24 · Hyper Beam 16 · Quick Attack 8|Leftovers 36 · Sitrus 18|Farigiraf, Kingambit, Rillaboom',
 'Golisopod':'Leech Life 67 · Sucker Punch 35 · Iron Head 32 · Protect 25|Golisopite 97|Pelipper, Archaludon, Basculegion-F',
 'Flamigo':'Close Combat 40 · Brave Bird 32 · Tailwind 11 · Detect 11|Life Orb 39 · Focus Sash 29|Dondozo, Tatsugiri, Rillaboom',
 'Arcanine-Hisui':'Flare Blitz 61 · Protect 35 · Head Smash 26 · Extreme Speed 25|Focus Sash 83|Raichu, Staraptor, Rillaboom',
 'Greninja':'Water Shuriken 39 · Protect 24 · Dark Pulse 22 · Ice Beam 16|Greninjite 52 · Focus Sash 28|Heatran, Rillaboom, Whimsicott',
 'Basculegion-F':'Protect 55 · Muddy Water 54 · Ice Beam 44 · Shadow Ball 29|Focus Sash 67 · Life Orb 29|Archaludon, Pelipper, Tsareena',
 'Tatsugiri-Droopy':'Protect 29 · Muddy Water 28 · Draco Meteor 17 · Icy Wind 13|Tatsugirinite 66 · Toxic Orb 30|Dondozo, Rillaboom, Heatran',
 'Glimmora':'Spiky Shield 40 · Sludge Bomb 38 · Earth Power 32 · Power Gem 30 · Mortal Spin 20|Glimmoranite 52 · Focus Sash 27|Dondozo, Tatsugiri, Rillaboom',
 'Politoed':'Protect 51 · Weather Ball 40 · Perish Song 30 · Ice Beam 16|Sitrus 89|Archaludon, Rillaboom, Incineroar',
 'Tyranitar':'Rock Slide 45 · Knock Off 43 · Protect 37 · Dragon Dance 10|Tyranitarite 88|Excadrill, Rillaboom, Heatran',
 'Talonflame':'Tailwind 71 · Brave Bird 22 · Protect 22 · Flare Blitz 21|Life Orb 52 · Focus Sash 15|Regidrago, Rillaboom, Garchomp',
 'Ninetales-Alola':'Blizzard 42 · Aurora Veil 37 · Freeze-Dry 26 · Protect 15|Focus Sash 44 · Life Orb 31|Heatran, Rillaboom, Incineroar',
 'Tsareena':'Triple Axel 29 · Power Whip 29 · Protect 22 · U-turn 15|Rocky Helmet 100|Regieleki, Pelipper, Archaludon'
};

const CORES = {
  two:[['Heatran + Rillaboom',25.6],['Rillaboom + Sneasler',25.1],['Regidrago + Whimsicott',18.5],['Mega Froslass + Rillaboom',16.3],['Primarina + Rillaboom',14.6]],
  four:[['Mega Froslass, Heatran, Rillaboom, Sneasler',8.8],['Mega Charizard Y, Gholdengo, Regidrago, Whimsicott',6.7],['Mega Froslass, Heatran, Regieleki, Rillaboom',5.9],['Gholdengo, Regidrago, Rillaboom, Whimsicott',5.8],['Mega Charizard Y, Regidrago, Sneasler, Whimsicott',5.4]]
};
const TOP_TEAMS = [
  ['Comedier','8-0','Regirock, Rillaboom, Floette-Eternal, Incineroar, Basculegion, Raichu-Mega-Y'],
  ['CueshiSsj','5-0','Latias-Mega, Rillaboom, Incineroar, Floette-Eternal, Gholdengo, Terrakion'],
  ['Scarlett01','5-0','Latias-Mega, Rillaboom, Incineroar, Sneasler, Heatran, Primarina'],
  ['FarigiBoy','6-1','Garchomp, Venusaur, Incineroar, Charizard-Mega-Y, Toxapex, Sylveon'],
  ['HollowedHollowed','7-0','Raichu-Mega-Y, Froslass-Mega, Heatran, Primarina, Regidrago, Rillaboom'],
  ['YamhVGC','10-2','Regieleki, Garchomp, Froslass-Mega, Sneasler, Rillaboom, Heatran'],
  ['Peppe','8-1','Farigiraf, Zangoose, Camerupt-Mega, Sylveon, Raichu-Mega-Y, Kingambit'],
  ['Angelo6710','5-1','Latias, Heatran-Mega, Rillaboom, Sneasler, Kingambit, Regidrago'],
  ['Magic_rana','5-0','Regirock, Primarina, Volcarona, Incineroar, Rillaboom, Garchomp-Mega-Z']
];
const NEW_IN_MD = 'Grumpig, Flygon, Zangoose, Seviper, Kecleon, Regirock, Regice, Registeel, Latias (+ Mega), Latios (+ Mega), Porygon-Z, Heatran (+ Mega), Regigigas, Cryogonal, Cobalion, Terrakion, Virizion, Greninja (Battle Bond), Regieleki, Regidrago, Grafaiai, Flamigo, Dondozo, Tatsugiri (+ 3 Megas). New items: Choice Band, Choice Specs, Assault Vest, Weakness Policy, Toxic Orb, Flame Orb, Adrenaline Orb, Mirror Herb.';

// Representative threat sets. key -> set. `u` links to a USAGE name.
const T = (u, species, item, ability, nature, sp, moves, extra={}) => ({u, species, item, ability, nature, sp, moves, ...extra});
const THREATS = {
 rill:T('Rillaboom','Rillaboom','Rocky Helmet','Grassy Surge','Adamant',[32,32,0,0,2,0],['Fake Out','Grassy Glide','Wood Hammer','High Horsepower'],{alt:'Life Orb 34%'}),
 sneas:T('Sneasler','Sneasler','White Herb','Poison Touch','Jolly',[2,32,0,0,0,32],['Close Combat','Dire Claw','Fake Out','Protect']),
 whim:T('Whimsicott','Whimsicott','Focus Sash','Prankster','Timid',[32,0,2,0,0,32],['Moonblast','Tailwind','Encore','Protect']),
 tranM:T('Heatran','Heatran-Mega','Mega Stone','Water Compaction','Modest',[32,0,0,32,2,0],['Heat Wave','Earth Power','Flash Cannon','Protect']),
 tran:T('Heatran','Heatran','Life Orb','Flash Fire','Modest',[32,0,0,32,2,0],['Heat Wave','Earth Power','Flash Cannon','Protect'],{alt:'Leftovers / Shuca'}),
 drago:T('Regidrago','Regidrago','Life Orb',"Dragon's Maw",'Modest',[32,0,0,32,2,0],['Dragon Energy','Draco Meteor','Earth Power','Protect']),
 ghold:T('Gholdengo','Gholdengo','Life Orb','Good as Gold','Modest',[2,0,0,32,0,32],['Make It Rain','Shadow Ball','Nasty Plot','Protect']),
 bascu:T('Basculegion','Basculegion','Life Orb','Adaptability','Adamant',[2,32,0,0,0,32],['Last Respects','Wave Crash','Aqua Jet','Protect'],{note:'Pikalytics lists Mold Breaker 50%; the rest is unlabelled (likely Adaptability).'}),
 incin:T('Incineroar','Incineroar','Sitrus Berry','Intimidate','Careful',[32,2,10,0,22,0],['Fake Out','Flare Blitz','Darkest Lariat','Parting Shot']),
 eleki:T('Regieleki','Regieleki','Focus Sash','Transistor','Timid',[2,0,0,32,0,32],['Electroweb','Thunderbolt','Volt Switch','Protect']),
 zardY:T('Charizard','Charizard-Mega-Y','Mega Stone','Drought','Timid',[2,0,0,32,0,32],['Heat Wave','Weather Ball','Solar Beam','Protect']),
 chomp:T('Garchomp','Garchomp','Life Orb','Rough Skin','Jolly',[2,32,0,0,0,32],['Earthquake','Dragon Claw','Rock Slide','Protect']),
 chompZ:T('Garchomp','Garchomp-Mega-Z','Mega Stone','Levitate','Timid',[2,0,0,32,0,32],['Draco Meteor','Earth Power','Dragon Pulse','Protect'],{note:'Moves split between physical and special in the data; this is a special estimate.'}),
 archa:T('Archaludon','Archaludon','Leftovers','Stamina','Modest',[32,0,0,32,2,0],['Electro Shot','Flash Cannon','Dragon Pulse','Protect']),
 peli:T('Pelipper','Pelipper','Sitrus Berry','Drizzle','Modest',[32,0,0,32,2,0],['Hurricane','Weather Ball','Tailwind','Wide Guard']),
 zozo:T('Dondozo','Dondozo','Leftovers','Unaware','Impish',[32,2,32,0,0,0],['Order Up','Wave Crash','Earthquake','Protect'],{note:'With Tatsugiri commanding it gets +2 to every stat.'}),
 raiY:T('Raichu','Raichu-Mega-Y','Mega Stone','No Guard','Timid',[2,0,0,32,0,32],['Zap Cannon','Focus Blast','Fake Out','Protect']),
 tatsuM:T('Tatsugiri','Tatsugiri-Mega','Mega Stone','Special Order','Timid',[2,0,0,32,0,32],['Muddy Water','Draco Meteor','Icy Wind','Protect'],{boosts:{spa:1}}),
 prim:T('Primarina','Primarina','Leftovers','Liquid Voice','Modest',[32,0,0,32,2,0],['Hyper Voice','Moonblast','Calm Mind','Protect']),
 indee:T('Indeedee-F','Indeedee-F','Sitrus Berry','Psychic Surge','Sassy',[32,0,32,0,2,0],['Psychic','Follow Me','Helping Hand','Trick Room']),
 fari:T('Farigiraf','Farigiraf','Sitrus Berry','Armor Tail','Quiet',[32,0,16,16,2,0],['Psychic','Trick Room','Helping Hand','Protect']),
 frosM:T('Froslass','Froslass-Mega','Mega Stone','Snow Warning','Timid',[2,0,0,32,0,32],['Blizzard','Shadow Ball','Aurora Veil','Protect']),
 gambit:T('Kingambit','Kingambit','Life Orb','Defiant','Adamant',[32,32,2,0,0,0],['Kowtow Cleave','Sucker Punch','Iron Head','Protect']),
 terra:T('Terrakion','Terrakion','Life Orb','Justified','Jolly',[2,32,0,0,0,32],['Rock Slide','Close Combat','Sacred Sword','Protect']),
 latiosM:T('Latios','Latios-Mega','Mega Stone','Levitate','Timid',[2,0,0,32,0,32],['Draco Meteor','Luster Purge','Tailwind','Protect']),
 sinis:T('Sinistcha','Sinistcha','Sitrus Berry','Hospitality','Relaxed',[32,0,32,0,2,0],['Matcha Gotcha','Rage Powder','Trick Room','Protect']),
 grimm:T('Grimmsnarl','Grimmsnarl','Rocky Helmet','Prankster','Careful',[32,0,16,0,18,0],['Spirit Break','Light Screen','Reflect','Parting Shot']),
 mence:T('Salamence','Salamence-Mega','Mega Stone','Aerilate','Timid',[2,0,0,32,0,32],['Hyper Voice','Draco Meteor','Tailwind','Protect']),
 raptor:T('Staraptor','Staraptor-Mega','Mega Stone','Contrary','Jolly',[2,32,0,0,0,32],['Close Combat','Brave Bird','Tailwind','Protect']),
 floM:T('Floette-Eternal','Floette-Mega','Mega Stone','Fairy Aura','Modest',[32,0,0,32,2,0],['Dazzling Gleam','Moonblast','Calm Mind','Protect']),
 zang:T('Zangoose','Zangoose','Toxic Orb','Toxic Boost','Jolly',[2,32,0,0,0,32],['Facade','Knock Off','Fake Out','Protect'],{status:'psn'}),
 milo:T('Milotic','Milotic','Leftovers','Competitive','Bold',[32,0,24,8,2,0],['Scald','Ice Beam','Icy Wind','Protect']),
 latiasM:T('Latias','Latias-Mega','Mega Stone','Levitate','Timid',[2,0,0,32,0,32],['Mist Ball','Dragon Pulse','Tailwind','Protect']),
 gengarM:T('Gengar','Gengar-Mega','Mega Stone','Shadow Tag','Timid',[2,0,0,32,0,32],['Sludge Bomb','Shadow Ball','Perish Song','Protect']),
 gardM:T('Gardevoir','Gardevoir-Mega','Mega Stone','Pixilate','Modest',[32,0,0,32,2,0],['Hyper Voice','Expanding Force','Thunderbolt','Protect']),
 armar:T('Armarouge','Armarouge','Weakness Policy','Weak Armor','Quiet',[32,0,2,32,0,0],['Expanding Force','Heat Wave','Armor Cannon','Protect']),
 niteM:T('Dragonite','Dragonite-Mega','Mega Stone','Multiscale','Modest',[32,0,0,32,2,0],['Dragon Pulse','Flamethrower','Tailwind','Protect']),
 pertM:T('Swampert','Swampert-Mega','Mega Stone','Swift Swim','Adamant',[32,32,0,0,2,0],['Wave Crash','High Horsepower','Ice Punch','Protect']),
 sylv:T('Sylveon','Sylveon','Leftovers','Pixilate','Modest',[32,0,0,32,2,0],['Hyper Voice','Hyper Beam','Quick Attack','Detect']),
 goliM:T('Golisopod','Golisopod-Mega','Mega Stone','Tough Claws','Adamant',[32,32,2,0,0,0],['Leech Life','Sucker Punch','Iron Head','Protect']),
 flami:T('Flamigo','Flamigo','Life Orb','Scrappy','Jolly',[2,32,0,0,0,32],['Close Combat','Brave Bird','Tailwind','Detect']),
 arcH:T('Arcanine-Hisui','Arcanine-Hisui','Focus Sash','Intimidate','Adamant',[2,32,0,0,0,32],['Flare Blitz','Head Smash','Extreme Speed','Protect']),
 grenM:T('Greninja','Greninja-Mega','Mega Stone','Protean','Timid',[2,0,0,32,0,32],['Water Shuriken','Dark Pulse','Ice Beam','Protect']),
 bascF:T('Basculegion-F','Basculegion-F','Focus Sash','Swift Swim','Modest',[2,0,0,32,0,32],['Muddy Water','Ice Beam','Shadow Ball','Protect']),
 glimM:T('Glimmora','Glimmora-Mega','Mega Stone','Adaptability','Modest',[32,0,0,32,2,0],['Sludge Bomb','Earth Power','Power Gem','Spiky Shield']),
 toed:T('Politoed','Politoed','Sitrus Berry','Drizzle','Calm',[32,0,16,0,18,0],['Weather Ball','Ice Beam','Perish Song','Protect']),
 ttarM:T('Tyranitar','Tyranitar-Mega','Mega Stone','Sand Stream','Adamant',[32,32,0,0,2,0],['Rock Slide','Knock Off','Low Kick','Protect']),
 talon:T('Talonflame','Talonflame','Life Orb','Gale Wings','Jolly',[2,32,0,0,0,32],['Brave Bird','Flare Blitz','Tailwind','Protect']),
 ninA:T('Ninetales-Alola','Ninetales-Alola','Focus Sash','Snow Warning','Timid',[2,0,0,32,0,32],['Blizzard','Freeze-Dry','Aurora Veil','Protect']),
 tsar:T('Tsareena','Tsareena','Rocky Helmet','Queenly Majesty','Adamant',[32,32,0,0,2,0],['Triple Axel','Power Whip','U-turn','Protect']),
 volca:T(null,'Volcarona','Leftovers','Flame Body','Timid',[2,0,0,32,0,32],['Heat Wave','Bug Buzz','Giga Drain','Protect']),
 kommo:T(null,'Kommo-o','Life Orb','Bulletproof','Timid',[2,0,0,32,0,32],['Clanging Scales','Aura Sphere','Flamethrower','Protect']),
 bax:T(null,'Baxcalibur','Life Orb','Thermal Exchange','Adamant',[2,32,0,0,0,32],['Glaive Rush','Icicle Crash','Ice Shard','Protect']),
 hippo:T(null,'Hippowdon','Sitrus Berry','Sand Stream','Impish',[32,2,32,0,0,0],['High Horsepower','Rock Slide','Yawn','Slack Off']),
 rock:T(null,'Regirock','Leftovers','Clear Body','Impish',[32,0,32,0,2,0],['Body Press','Rock Slide','Iron Defense','Protect']),
 pex:T(null,'Toxapex','Leftovers','Regenerator','Bold',[32,0,32,0,2,0],['Sludge Bomb','Baneful Bunker','Haze','Wide Guard']),
 venu:T(null,'Venusaur','Life Orb','Chlorophyll','Modest',[2,0,0,32,0,32],['Solar Beam','Sludge Bomb','Earth Power','Sleep Powder']),
 aero:T(null,'Aerodactyl','Focus Sash','Unnerve','Jolly',[2,32,0,0,0,32],['Rock Slide','Tailwind','Protect','Stone Edge']),
 camM:T(null,'Camerupt-Mega','Mega Stone','Sheer Force','Quiet',[32,0,0,32,2,0],['Heat Wave','Earth Power','Eruption','Protect'])
};
// Which representative set to use for a species name typed in team preview.
const SPECIES_TO_THREAT = {Rillaboom:'rill',Sneasler:'sneas',Whimsicott:'whim',Heatran:'tranM','Heatran-Mega':'tranM',Regidrago:'drago',Gholdengo:'ghold',Basculegion:'bascu',Incineroar:'incin',Regieleki:'eleki',Charizard:'zardY','Charizard-Mega-Y':'zardY',Garchomp:'chomp','Garchomp-Mega-Z':'chompZ',Archaludon:'archa',Pelipper:'peli',Dondozo:'zozo',Raichu:'raiY','Raichu-Mega-Y':'raiY',Tatsugiri:'tatsuM','Tatsugiri-Droopy':'tatsuM','Tatsugiri-Stretchy':'tatsuM','Tatsugiri-Mega':'tatsuM',Primarina:'prim','Indeedee-F':'indee',Farigiraf:'fari',Froslass:'frosM','Froslass-Mega':'frosM',Kingambit:'gambit',Terrakion:'terra',Latios:'latiosM','Latios-Mega':'latiosM',Sinistcha:'sinis',Grimmsnarl:'grimm',Salamence:'mence','Salamence-Mega':'mence',Staraptor:'raptor','Staraptor-Mega':'raptor','Floette-Eternal':'floM','Floette-Mega':'floM',Zangoose:'zang',Milotic:'milo',Latias:'latiasM','Latias-Mega':'latiasM',Gengar:'gengarM','Gengar-Mega':'gengarM',Gardevoir:'gardM','Gardevoir-Mega':'gardM',Armarouge:'armar',Dragonite:'niteM','Dragonite-Mega':'niteM',Swampert:'pertM','Swampert-Mega':'pertM',Sylveon:'sylv',Golisopod:'goliM','Golisopod-Mega':'goliM',Flamigo:'flami','Arcanine-Hisui':'arcH',Greninja:'grenM','Greninja-Mega':'grenM','Basculegion-F':'bascF',Glimmora:'glimM','Glimmora-Mega':'glimM',Politoed:'toed',Tyranitar:'ttarM','Tyranitar-Mega':'ttarM',Talonflame:'talon','Ninetales-Alola':'ninA',Tsareena:'tsar',Volcarona:'volca','Kommo-o':'kommo',Baxcalibur:'bax',Hippowdon:'hippo',Regirock:'rock',Toxapex:'pex',Venusaur:'venu',Aerodactyl:'aero',Camerupt:'camM','Camerupt-Mega':'camM'};

// CybertronVGC's 11 games from the video, as summarised in the notes you pasted.
// The summary wrote "Latios" in his picks; his team sheet runs Latias, so picks use Latias.
const GAMES = [
 {n:1, t:'23:45', label:'Mega Salamence', opp:['Salamence','Heatran','Rillaboom','Basculegion','Sneasler','Aerodactyl'], picks:['greninja','heatran','rillaboom','latias']},
 {n:2, t:'30:23', label:'Mega Floette', opp:['Heatran','Floette-Eternal','Regidrago','Sneasler','Basculegion','Whimsicott'], picks:['greninja','heatran','rillaboom','sneasler']},
 {n:3, t:'37:55', label:'Mega Charizard Y / Venusaur', opp:['Sylveon','Toxapex','Charizard','Venusaur','Garchomp','Regieleki'], picks:['greninja','heatran','latias','ninetales']},
 {n:4, t:'46:00', label:'Mega Heatran mirror', opp:['Heatran','Sylveon','Farigiraf','Garchomp','Rillaboom','Regieleki'], picks:['latias','rillaboom','ninetales','heatran']},
 {n:5, t:'1:04:43', label:'Mega Salamence', opp:['Salamence','Froslass','Regieleki','Sneasler','Heatran','Rillaboom'], picks:['greninja','latias','heatran','sneasler']},
 {n:6, t:'1:11:45', label:'Whimsicott / Dragonite', opp:['Heatran','Floette-Eternal','Regidrago','Sneasler','Basculegion','Whimsicott'], picks:['greninja','latias','heatran','ninetales'], flag:'Summary repeats game 2\'s roster here.'},
 {n:7, t:'1:18:24', label:'Mega Froslass', opp:['Dragonite','Sneasler','Froslass','Regieleki','Basculegion','Whimsicott'], picks:['greninja','latias','heatran','ninetales']},
 {n:8, t:'1:28:30', label:'Dondozo / Mega Tatsugiri', opp:['Dondozo','Tatsugiri','Regieleki','Garchomp','Heatran','Floette-Eternal'], picks:['rillaboom','latias','ninetales','sneasler']},
 {n:9, t:'1:40:33', label:'Mega Latios / rain', opp:['Pelipper','Terrakion','Latios','Volcarona','Rillaboom'], picks:['greninja','heatran','ninetales','latias'], flag:'Only five opposing Pokémon were listed.'},
 {n:10, t:'1:48:05', label:'Mega Garchomp Z / Regirock', opp:['Regirock','Garchomp','Basculegion','Hippowdon','Heatran','Floette-Eternal'], picks:['greninja','heatran','ninetales','rillaboom']},
 {n:11, t:'2:02:29', label:'Volcarona / Kommo-o', opp:['Baxcalibur','Rillaboom','Volcarona','Basculegion','Kommo-o','Ninetales-Alola'], picks:['rillaboom','sneasler','heatran','greninja']}
];

// Team-preview detection lists. Weather that only the Mega sets lists just the Mega (Charizard Y, Froslass), so the Mega toggle decides it.
const DETECT = {
  sun:['Charizard-Mega-Y','Camerupt-Mega','Meganium-Mega','Torkoal'], rain:['Pelipper','Politoed'], sand:['Tyranitar','Tyranitar-Mega','Hippowdon'],
  snow:['Froslass-Mega','Ninetales-Alola','Abomasnow','Abomasnow-Mega'],
  trickRoom:['Farigiraf','Indeedee-F','Sinistcha','Armarouge','Hatterene','Camerupt-Mega'],
  tailwind:['Whimsicott','Talonflame','Pelipper','Salamence','Latios','Latias','Staraptor','Dragonite','Flamigo','Aerodactyl'],
  redirect:['Indeedee-F','Sinistcha','Amoonguss','Togekiss'],
  priorityBlock:['Farigiraf','Tsareena'], psychicTerrain:['Indeedee-F','Indeedee'],
  intimidate:['Incineroar','Salamence','Staraptor','Arcanine-Hisui','Arcanine','Gyarados','Scrafty-Mega','Krookodile','Luxray','Wyrdeer','Manectric-Mega','Overqwil','Arbok','Mawile','Qwilfish','Squawkabilly'],
  wideGuard:['Pelipper','Armarouge','Flamigo','Toxapex'],
  dondozo:['Dondozo']
};
