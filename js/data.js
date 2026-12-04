/* Pokémon Champions core data.
   Base stats: Serebii's Champions stat table (Dec 2026), plus the Reg M-D additions it caps off.
   Stat formula (Champions, level 50, IVs fixed): HP = base + SP + 75; other = floor((base + SP + 20) * nature). 66 SP total, 32 max per stat. */

const TYPES = ['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy'];

// attacking type -> defending type -> multiplier (only non-1 entries)
const CHART = {
  Normal:{Rock:.5,Ghost:0,Steel:.5},
  Fire:{Fire:.5,Water:.5,Grass:2,Ice:2,Bug:2,Rock:.5,Dragon:.5,Steel:2},
  Water:{Fire:2,Water:.5,Grass:.5,Ground:2,Rock:2,Dragon:.5},
  Electric:{Water:2,Electric:.5,Grass:.5,Ground:0,Flying:2,Dragon:.5},
  Grass:{Fire:.5,Water:2,Grass:.5,Poison:.5,Ground:2,Flying:.5,Bug:.5,Rock:2,Dragon:.5,Steel:.5},
  Ice:{Fire:.5,Water:.5,Grass:2,Ice:.5,Ground:2,Flying:2,Dragon:2,Steel:.5},
  Fighting:{Normal:2,Ice:2,Poison:.5,Flying:.5,Psychic:.5,Bug:.5,Rock:2,Ghost:0,Dark:2,Steel:2,Fairy:.5},
  Poison:{Grass:2,Poison:.5,Ground:.5,Rock:.5,Ghost:.5,Steel:0,Fairy:2},
  Ground:{Fire:2,Electric:2,Grass:.5,Poison:2,Flying:0,Bug:.5,Rock:2,Steel:2},
  Flying:{Electric:.5,Grass:2,Fighting:2,Bug:2,Rock:.5,Steel:.5},
  Psychic:{Fighting:2,Poison:2,Psychic:.5,Dark:0,Steel:.5},
  Bug:{Fire:.5,Grass:2,Fighting:.5,Poison:.5,Flying:.5,Psychic:2,Ghost:.5,Dark:2,Steel:.5,Fairy:.5},
  Rock:{Fire:2,Ice:2,Fighting:.5,Ground:.5,Flying:2,Bug:2,Steel:.5},
  Ghost:{Normal:0,Psychic:2,Ghost:2,Dark:.5},
  Dragon:{Dragon:2,Steel:.5,Fairy:0},
  Dark:{Fighting:.5,Psychic:2,Ghost:2,Dark:.5,Fairy:.5},
  Steel:{Fire:.5,Water:.5,Electric:.5,Ice:2,Rock:2,Steel:.5,Fairy:2},
  Fairy:{Fire:.5,Fighting:2,Poison:.5,Dragon:2,Dark:2,Steel:.5}
};

const TYPE_COLORS = {Normal:'#9a9a7a',Fire:'#ee7a34',Water:'#5a8ff0',Electric:'#e9c11a',Grass:'#5cb847',Ice:'#6fcfcc',Fighting:'#c2332d',Poison:'#a03fa0',Ground:'#d6b25a',Flying:'#9583ee',Psychic:'#f2507f',Bug:'#9fb21f',Rock:'#b39a3a',Ghost:'#6c5896',Dragon:'#6a3cf2',Dark:'#6d5848',Steel:'#a9a9c6',Fairy:'#e589b0'};

// name:types:hp.atk.def.spa.spd.spe
const ROSTER_RAW = `Dragonite-Mega:dragon/flying:91.124.115.145.125.100
Tyranitar-Mega:rock/dark:100.164.150.95.120.71
Salamence-Mega:dragon/flying:95.145.130.120.90.120
Metagross-Mega:steel/psychic:80.145.150.105.110.110
Latias-Mega:dragon/psychic:80.100.120.140.150.110
Latios-Mega:dragon/psychic:80.130.100.160.120.110
Garchomp-Mega:dragon/ground:108.170.115.120.95.92
Garchomp-Mega-Z:dragon:108.130.85.141.85.151
Heatran-Mega:fire/steel:91.120.106.175.141.67
Regigigas:normal:110.160.110.80.110.100
Floette-Mega:fairy:74.85.87.155.148.102
Gyarados-Mega:water/dark:95.155.109.70.130.81
Swampert-Mega:water/ground:100.150.110.95.110.70
Charizard-Mega-X:fire/dragon:78.130.111.130.85.100
Charizard-Mega-Y:fire/flying:78.104.78.159.115.100
Delphox-Mega:fire/psychic:75.69.72.159.125.134
Blastoise-Mega:water:79.103.120.135.115.78
Feraligatr-Mega:water/dragon:85.160.125.89.93.78
Sceptile-Mega:grass/dragon:70.110.75.145.85.145
Blaziken-Mega:fire/fighting:80.160.80.130.80.100
Aggron-Mega:steel:70.140.230.60.80.50
Chesnaught-Mega:grass/fighting:88.137.172.74.115.44
Greninja-Mega:water/dark:72.125.77.133.81.142
Golisopod-Mega:bug/steel:75.150.175.70.120.40
Emboar-Mega:fire/fighting:110.148.75.110.110.75
Venusaur-Mega:grass/poison:80.100.123.122.120.80
Meganium-Mega:grass/fairy:80.92.115.143.115.80
Lucario-Mega:fighting/steel:70.145.88.140.70.112
Lucario-Mega-Z:fighting/steel:70.100.70.164.70.151
Starmie-Mega:water/psychic:60.100.105.130.105.120
Chandelure-Mega:ghost/fire:60.75.110.175.110.90
Gardevoir-Mega:psychic/fairy:68.85.65.165.135.100
Gallade-Mega:psychic/fighting:68.165.95.65.115.110
Aerodactyl-Mega:rock/flying:80.135.85.70.95.150
Eelektross-Mega:electric:85.145.80.135.90.80
Ampharos-Mega:electric/dragon:90.95.105.165.110.45
Steelix-Mega:steel/ground:75.125.230.55.95.30
Excadrill-Mega:ground/steel:110.165.100.65.65.103
Pyroar-Mega:fire/normal:86.88.92.129.86.126
Dragonite:dragon/flying:91.134.95.100.100.80
Tyranitar:rock/dark:100.134.110.95.100.61
Salamence:dragon/flying:95.135.80.110.80.100
Metagross:steel/psychic:80.135.130.95.90.70
Latias:dragon/psychic:80.80.90.110.130.110
Latios:dragon/psychic:80.90.80.130.110.110
Garchomp:dragon/ground:108.130.95.80.85.102
Heatran:fire/steel:91.90.106.130.106.77
Hydreigon:dark/dragon:92.105.90.125.90.98
Goodra:dragon:90.100.70.110.150.80
Kommo-o:dragon/fighting:75.110.125.100.105.85
Dragapult:dragon/ghost:88.120.75.100.75.142
Baxcalibur:dragon/ice:115.145.92.75.86.87
Archaludon:steel/dragon:90.105.130.125.65.85
Alakazam-Mega:psychic:55.50.65.175.105.150
Gengar-Mega:ghost/poison:60.65.80.170.95.130
Pinsir-Mega:bug/flying:65.155.120.65.90.105
Scizor-Mega:bug/steel:70.150.140.65.100.75
Heracross-Mega:bug/fighting:80.185.115.40.105.75
Houndoom-Mega:dark/fire:75.90.90.140.90.115
Barbaracle-Mega:rock/fighting:72.140.130.64.106.88
Hawlucha-Mega:fighting/flying:78.137.100.74.93.118
Goodra-Hisui:steel/dragon:80.100.100.110.150.60
Abomasnow-Mega:grass/ice:90.132.105.132.105.30
Dragalge-Mega:poison/dragon:65.85.105.132.163.44
Victreebel-Mega:grass/poison:80.125.85.135.95.70
Slowbro-Mega:water/psychic:95.75.180.130.80.30
Kangaskhan-Mega:normal:105.125.100.60.100.100
Altaria-Mega:dragon/fairy:75.110.110.110.105.80
Scrafty-Mega:dark/fighting:65.130.135.55.135.68
Raichu-Mega-X:electric:60.135.95.90.95.110
Raichu-Mega-Y:electric:60.100.55.160.80.130
Staraptor-Mega:fighting/flying:85.140.100.60.90.110
Scolipede-Mega:bug/poison:60.140.149.75.99.62
Drampa-Mega:normal/dragon:78.85.110.160.116.36
Clefable-Mega:fairy/flying:95.80.93.135.110.70
Golurk-Mega:ground/ghost:89.159.105.70.105.55
Malamar-Mega:dark/psychic:86.102.88.98.120.88
Regirock:rock:80.100.200.50.100.50
Regice:ice:80.50.100.100.200.50
Registeel:steel:80.75.150.75.150.50
Cobalion:steel/fighting:91.90.129.90.72.108
Terrakion:rock/fighting:91.129.90.72.90.108
Virizion:grass/fighting:91.90.72.90.129.108
Regieleki:electric:80.100.50.100.50.200
Regidrago:dragon:200.100.50.100.50.80
Glalie-Mega:ice:80.120.80.120.80.100
Lopunny-Mega:normal/fighting:65.136.94.54.96.135
Froslass-Mega:ice/ghost:70.80.70.140.100.120
Pidgeot-Mega:normal/flying:83.80.80.135.80.121
Crabominable-Mega:fighting/ice:97.157.122.62.107.33
Manectric-Mega:electric:70.75.80.135.80.135
Falinks-Mega:fighting:65.135.135.70.65.100
Meowstic-Mega:psychic:74.48.76.143.101.124
Skarmory-Mega:steel/flying:65.140.110.40.100.110
Absol-Mega:dark:65.150.60.115.60.115
Absol-Mega-Z:dark/ghost:65.154.60.75.60.151
Sharpedo-Mega:water/dark:70.140.70.110.65.105
Camerupt-Mega:fire/ground:70.120.100.145.105.20
Arcanine:fire:90.110.80.100.80.95
Arcanine-Hisui:fire/rock:95.115.80.95.80.90
Banette-Mega:ghost:64.165.75.93.83.75
Chimecho-Mega:psychic/steel:75.50.110.135.120.65
Florges:fairy:78.65.68.112.154.75
Floette-Eternal:fairy:74.65.67.125.128.92
Volcarona:bug/fire:85.60.65.135.105.100
Kingambit:dark/steel:100.135.120.60.85.50
Gholdengo:steel/ghost:87.60.95.133.91.84
Audino-Mega:normal/fairy:103.60.126.80.126.50
Gyarados:water/flying:95.125.79.60.100.81
Snorlax:normal:160.110.65.65.110.30
Milotic:water:95.60.79.100.125.81
Hydrapple:grass/dragon:106.80.110.120.80.44
Swampert:water/ground:100.110.90.85.90.60
Rhyperior:ground/rock:115.140.130.55.55.40
Porygon-Z:normal:85.80.70.135.75.90
Vanilluxe:ice:71.95.85.110.95.79
Noivern:flying/dragon:85.70.80.97.80.123
Annihilape:fighting/ghost:110.115.80.50.90.90
Charizard:fire/flying:78.84.78.109.85.100
Typhlosion:fire:78.84.78.109.85.100
Infernape:fire/fighting:76.104.71.104.71.108
Delphox:fire/psychic:75.69.72.114.100.104
Typhlosion-Hisui:fire/ghost:73.84.78.119.85.95
Gogoat:grass:123.100.62.97.81.68
Blastoise:water:79.83.100.85.105.78
Feraligatr:water:85.105.100.79.83.78
Sceptile:grass:70.85.65.105.85.120
Blaziken:fire/fighting:80.120.70.110.70.80
Aggron:steel/rock:70.110.180.60.60.50
Empoleon:water/steel:84.86.88.111.101.60
Mamoswine:ice/ground:110.130.80.70.60.80
Chesnaught:grass/fighting:88.107.122.74.75.64
Greninja:water/dark:72.95.67.103.71.122
Decidueye:grass/ghost:78.107.75.100.100.70
Incineroar:fire/dark:95.115.90.80.90.60
Primarina:water/fairy:80.74.74.126.116.60
Golisopod:bug/water:75.125.140.60.90.40
Rillaboom:grass:100.125.90.60.70.85
Cinderace:fire:80.116.75.65.75.119
Inteleon:water:70.85.65.125.65.120
Basculegion:water/ghost:120.112.65.80.75.78
Basculegion-F:water/ghost:120.92.65.100.75.78
Meowscarada:grass/dark:76.110.70.81.70.123
Skeledirge:fire/ghost:104.75.100.110.75.66
Quaquaval:water/fighting:85.120.80.85.75.85
Dondozo:water:150.100.115.65.65.35
Decidueye-Hisui:grass/fighting:88.112.80.95.95.60
Serperior:grass:75.75.95.75.95.113
Emboar:fire/fighting:110.123.65.100.65.65
Samurott:water:95.100.85.108.70.70
Samurott-Hisui:water/dark:90.108.80.100.65.85
Venusaur:grass/poison:80.82.83.100.100.80
Vaporeon:water:130.65.60.110.95.65
Jolteon:electric:65.65.60.110.95.130
Flareon:fire:65.130.60.95.110.65
Meganium:grass:80.82.100.83.100.80
Espeon:psychic:65.65.60.130.95.110
Umbreon:dark:95.65.110.60.130.65
Torterra:grass/ground:95.109.105.75.85.56
Lucario:fighting/steel:70.110.70.115.70.90
Hippowdon:ground:108.112.118.68.72.47
Leafeon:grass:65.110.130.60.65.95
Glaceon:ice:65.60.110.130.95.65
Sylveon:fairy:95.65.65.110.130.60
Wyrdeer:normal/psychic:103.105.72.105.75.65
Armarouge:fire/psychic:85.60.100.125.80.75
Ceruledge:fire/ghost:75.125.80.60.100.85
Glimmora:rock/poison:83.55.90.130.81.86
Luxray:electric:80.120.79.95.79.70
Tyrantrum:rock/dragon:82.121.119.69.59.71
Aurorus:rock/ice:123.77.72.99.92.58
Starmie:water/psychic:60.75.85.100.85.115
Flygon:ground/dragon:80.100.80.80.80.100
Chandelure:ghost/fire:60.55.90.145.90.80
Mr. Rime:ice/psychic:80.85.75.110.100.70
Farigiraf:normal/psychic:120.90.70.110.70.60
Rotom-Heat:electric/fire:50.65.107.105.107.86
Rotom-Wash:electric/water:50.65.107.105.107.86
Rotom-Fan:electric/flying:50.65.107.105.107.86
Rotom-Mow:electric/grass:50.65.107.105.107.86
Krookodile:ground/dark:95.117.80.65.70.92
Gardevoir:psychic/fairy:68.65.65.125.115.80
Gallade:psychic/fighting:68.125.65.65.115.80
Aerodactyl:rock/flying:80.105.65.60.75.130
Roserade:grass/poison:60.70.65.125.105.90
Eelektross:electric:85.115.80.105.80.50
Cryogonal:ice:80.50.50.95.135.105
Avalugg:ice:95.117.184.44.46.28
Avalugg-Hisui:ice/rock:95.127.184.34.36.38
Ampharos:electric:90.75.85.115.90.55
Steelix:steel/ground:75.85.200.55.65.30
Weavile:dark/ice:70.120.65.45.85.125
Gliscor:ground/flying:75.95.125.45.75.95
Zoroark:dark:60.105.60.120.60.105
Tsareena:grass:72.120.98.50.98.72
Sandaconda:ground:72.107.125.65.70.71
Hatterene:psychic/fairy:57.90.95.136.103.29
Grimmsnarl:dark/fairy:95.120.65.95.75.60
Sneasler:fighting/poison:80.130.60.40.80.120
Overqwil:dark/poison:85.115.95.65.65.85
Arboliva:grass/normal:78.69.90.125.109.39
Medicham-Mega:fighting/psychic:60.100.85.80.85.100
Zoroark-Hisui:normal/ghost:55.100.60.125.60.110
Excadrill:ground/steel:110.135.60.50.65.88
Polteageist:ghost:60.65.65.134.114.70
Sinistcha:grass/ghost:71.60.106.121.80.70
Pyroar:fire/normal:86.68.72.109.66.106
Sirfetch'd:fighting:62.135.95.68.82.65
Tinkaton:fairy/steel:85.75.77.70.105.94
Ninetales:fire:73.76.75.81.100.100
Machamp:fighting:90.130.80.65.85.55
Conkeldurr:fighting:105.140.95.55.65.45
Beartic:ice:95.130.80.70.80.50
Mabosstiff:dark:80.120.90.60.70.85
Ninetales-Alola:ice/fairy:73.67.75.81.100.109
Toxtricity:electric/poison:75.98.70.114.70.75
Alakazam:psychic:55.50.45.135.95.120
Gengar:ghost/poison:60.65.60.130.75.110
Pinsir:bug:65.125.100.55.70.85
Politoed:water:90.75.75.90.100.70
Scizor:bug/steel:70.130.100.55.80.65
Heracross:bug/fighting:80.125.75.40.95.85
Houndoom:dark/fire:75.90.50.110.80.95
Aegislash:steel/ghost:60.50.140.50.140.60
Aegislash-Blade:steel/ghost:60.140.50.140.50.60
Barbaracle:rock/water:72.105.115.54.86.68
Clawitzer:water:71.73.88.120.89.59
Hawlucha:fighting/flying:78.92.75.74.63.118
Mudsdale:ground:100.125.100.55.85.35
Kleavor:bug/rock:70.135.95.45.70.85
Garganacl:rock:100.100.130.45.90.35
Flamigo:flying/fighting:82.115.74.75.64.90
Talonflame:fire/flying:78.81.71.74.69.126
Simisage:grass:75.98.63.98.63.101
Simisear:fire:75.98.63.98.63.101
Simipour:water:75.98.63.98.63.101
Rampardos:rock:97.165.60.65.50.58
Bastiodon:rock/steel:60.52.168.47.138.30
Pangoro:fighting/dark:95.124.78.69.71.58
Toxapex:poison/water:50.63.152.53.142.35
Corviknight:flying/steel:98.87.105.53.85.67
Alcremie:fairy:65.60.75.110.121.64
Bellibolt:electric:109.64.91.103.83.45
Beedrill-Mega:bug/poison:65.150.40.15.80.145
Abomasnow:grass/ice:90.92.75.92.85.60
Dragalge:poison/dragon:65.75.90.97.123.44
Gourgeist:ghost/grass:65.90.122.58.75.84
Gourgeist-Small:ghost/grass:55.85.122.58.75.99
Gourgeist-Large:ghost/grass:75.95.122.58.75.69
Gourgeist-Super:ghost/grass:85.100.122.58.75.54
Vileplume:grass/poison:75.80.85.110.90.50
Victreebel:grass/poison:80.105.65.100.70.70
Slowbro:water/psychic:95.75.110.100.80.30
Kangaskhan:normal:105.95.80.40.80.90
Tauros:normal:75.100.95.40.70.110
Slowking:water/psychic:95.75.80.100.110.30
Altaria:dragon/flying:75.70.90.70.105.80
Toxicroak:poison/fighting:83.106.65.86.65.85
Reuniclus:psychic:110.65.75.125.85.30
Oranguru:normal/psychic:90.60.80.90.110.60
Passimian:fighting:100.120.90.40.60.80
Pawmot:electric/fighting:70.115.70.70.60.105
Slowbro-Galar:poison/psychic:95.100.95.100.70.30
Tauros-Paldea-Combat:fighting:75.110.105.30.70.100
Tauros-Paldea-Blaze:fighting/fire:75.110.105.30.70.100
Tauros-Paldea-Aqua:fighting/water:75.110.105.30.70.100
Slowking-Galar:poison/psychic:95.65.80.110.110.30
Scrafty:dark/fighting:65.90.115.45.115.58
Houndstone:ghost:72.101.100.50.97.68
Musharna:psychic:116.55.85.107.95.29
Lycanroc:rock:75.115.65.55.65.112
Lycanroc-Midnight:rock:85.115.75.55.75.82
Lycanroc-Dusk:rock:75.117.65.55.65.110
Scovillain:grass/fire:65.108.65.108.65.75
Raichu:electric:60.90.55.90.80.110
Staraptor:normal/flying:85.120.70.50.60.100
Spiritomb:ghost/dark:50.92.108.92.108.35
Scolipede:bug/poison:60.100.89.55.69.112
Toucannon:normal/flying:80.120.75.75.75.60
Drampa:normal/dragon:78.60.85.135.91.36
Flapple:grass/dragon:70.110.80.95.60.70
Appletun:grass/dragon:110.85.80.100.80.30
Grafaiai:poison/normal:63.95.65.80.72.110
Raichu-Alola:electric/psychic:60.85.50.95.85.110
Clefable:fairy:95.70.73.95.90.60
Cofagrigus:ghost:58.50.145.95.105.30
Golurk:ground/ghost:89.124.80.55.80.55
Runerigus:ground/ghost:58.95.145.50.105.30
Malamar:dark/psychic:86.92.88.68.75.73
Heliolisk:electric/normal:62.55.52.109.94.109
Espathra:psychic:95.60.60.101.60.105
Glalie:ice:80.80.80.80.80.80
Lopunny:normal:65.76.84.54.96.105
Froslass:ice/ghost:70.80.70.80.70.110
Whimsicott:grass/fairy:60.67.85.77.75.116
Slurpuff:fairy:82.80.86.85.75.72
Salazzle:poison/fire:68.64.60.111.60.117
Grapploct:fighting:80.118.90.70.80.42
Orthworm:steel:70.85.145.60.55.65
Sableye-Mega:dark/ghost:50.85.125.85.115.20
Pelipper:water/flying:60.50.100.95.70.65
Indeedee-F:psychic/normal:70.55.65.95.105.85
Indeedee:psychic/normal:60.65.55.105.95.95
Tatsugiri:dragon/water:68.50.60.120.95.82
Tatsugiri-Droopy:dragon/water:68.50.60.120.95.82
Tatsugiri-Stretchy:dragon/water:68.50.60.120.95.82
Tatsugiri-Mega:dragon/water:68.65.90.135.125.92
Zangoose:normal:73.115.60.60.60.90
Baxcalibur-Mega:dragon/ice:115.175.117.105.101.87
Glimmora-Mega:rock/poison:83.90.105.150.96.101
Scovillain-Mega:grass/fire:65.138.85.138.85.75
Grumpig:psychic:80.45.65.90.110.80
Seviper:poison:73.100.60.100.60.65
Kecleon:normal:60.90.70.60.120.40
Beedrill:bug/poison:65.90.40.45.80.75
Pidgeot:normal/flying:83.80.75.70.70.101
Arbok:poison:60.95.69.65.79.80
Pikachu:electric:35.55.40.50.50.90
Wigglytuff:normal/fairy:140.70.45.85.50.45
Persian:normal:65.70.60.65.65.115
Persian-Alola:dark:65.60.60.75.65.115
Farfetch'd:normal/flying:52.90.55.58.62.60
Mr. Mime:psychic/fairy:40.45.65.100.120.90
Ditto:normal:48.48.48.48.48.48
Ariados:bug/poison:70.90.70.60.70.40
Azumarill:water/fairy:100.50.80.60.80.50
Forretress:bug/steel:75.90.140.60.60.40
Qwilfish:water/poison:65.95.85.55.55.85
Skarmory:steel/flying:65.80.140.40.70.70
Sableye:dark/ghost:50.75.75.65.65.50
Mawile:steel/fairy:50.85.85.55.55.50
Mawile-Mega:steel/fairy:50.105.125.55.95.50
Medicham:fighting/psychic:60.60.75.60.75.80
Manectric:electric:70.75.60.105.60.105
Swalot:poison:100.73.83.73.83.55
Sharpedo:water/dark:70.120.40.95.40.95
Camerupt:fire/ground:70.100.70.105.75.40
Torkoal:fire:70.85.140.85.70.20
Castform:normal:70.70.70.70.70.70
Banette:ghost:64.115.65.83.63.65
Chimecho:psychic:75.50.80.95.90.65
Absol:dark:65.130.60.75.60.75
Rotom:electric/ghost:50.50.77.95.77.91
Watchog:normal:60.85.69.60.69.77
Liepard:dark:64.88.50.88.50.106
Audino:normal:103.60.86.60.86.50
Garbodor:poison:80.95.82.60.82.75
Emolga:electric/flying:55.75.60.75.60.103
Stunfisk:ground/electric:109.66.84.81.99.32
Stunfisk-Galar:ground/steel:109.81.99.66.84.32
Diggersby:normal/ground:85.56.77.50.77.78
Vivillon:bug/flying:80.52.50.90.50.89
Furfrou:normal:75.80.60.65.90.102
Meowstic:psychic:74.48.76.83.81.104
Aromatisse:fairy:101.72.72.99.89.29
Dedenne:electric/fairy:67.58.57.81.67.101
Klefki:steel/fairy:57.80.91.80.87.75
Trevenant:ghost/grass:85.110.76.65.82.56
Crabominable:fighting/ice:97.132.77.62.67.43
Araquanid:water/bug:68.70.92.50.132.42
Mimikyu:ghost/fairy:55.90.80.50.105.96
Thievul:dark:70.58.58.87.92.90
Perrserker:steel:70.110.100.50.60.50
Falinks:fighting:65.100.100.70.60.75
Pincurchin:electric:48.101.95.91.85.15
Morpeko:electric/dark:58.95.58.70.58.97
Maushold:normal:74.75.70.65.75.111
Squawkabilly:normal/flying:82.96.51.45.51.92
Palafin:water:100.70.72.53.62.100
Palafin-Hero:water:100.160.97.106.87.100`;

const cap = s => s[0].toUpperCase() + s.slice(1);
const DEX = {};
for (const line of ROSTER_RAW.split('\n')) {
  const [name, t, s] = line.trim().split(':');
  DEX[name] = { name, types: t.split('/').map(cap), bs: s.split('.').map(Number) };
}

// Default and alternative abilities for Pokémon that matter for calcs (first = default).
const ABIL = {
  'Dragonite':['Inner Focus','Multiscale'],'Dragonite-Mega':['Multiscale'],
  'Tyranitar':['Sand Stream'],'Tyranitar-Mega':['Sand Stream'],
  'Salamence':['Intimidate','Moxie'],'Salamence-Mega':['Aerilate'],
  'Metagross':['Clear Body'],'Metagross-Mega':['Tough Claws'],
  'Latias':['Levitate'],'Latios':['Levitate'],'Latias-Mega':['Levitate'],'Latios-Mega':['Levitate'],
  'Garchomp':['Rough Skin','Sand Veil'],'Garchomp-Mega':['Sand Force'],'Garchomp-Mega-Z':['Levitate'],
  'Heatran':['Flash Fire','Flame Body'],'Heatran-Mega':['Water Compaction'],
  'Regigigas':['Slow Start'],'Floette-Eternal':['Flower Veil','Symbiosis'],'Floette-Mega':['Fairy Aura'],
  'Gyarados':['Intimidate','Moxie'],'Gyarados-Mega':['Mold Breaker'],
  'Swampert':['Torrent','Damp'],'Swampert-Mega':['Swift Swim'],
  'Charizard':['Blaze','Solar Power'],'Charizard-Mega-X':['Tough Claws'],'Charizard-Mega-Y':['Drought'],
  'Delphox-Mega':['Levitate'],'Blastoise-Mega':['Mega Launcher'],'Feraligatr-Mega':['Dragonize'],
  'Sceptile-Mega':['Lightning Rod'],'Blaziken-Mega':['Speed Boost'],'Aggron-Mega':['Filter'],
  'Chesnaught-Mega':['Bulletproof'],'Greninja':['Battle Bond','Protean','Torrent'],'Greninja-Mega':['Protean'],
  'Golisopod':['Emergency Exit'],'Golisopod-Mega':['Tough Claws'],'Emboar-Mega':['Mold Breaker'],
  'Venusaur':['Chlorophyll','Overgrow'],'Venusaur-Mega':['Thick Fat'],'Meganium-Mega':['Mega Sol'],
  'Lucario':['Inner Focus','Justified'],'Lucario-Mega':['Adaptability'],'Lucario-Mega-Z':['Aura Guard'],
  'Starmie-Mega':['Huge Power'],'Chandelure-Mega':['Infiltrator'],'Chandelure':['Flash Fire','Infiltrator'],
  'Gardevoir':['Trace','Telepathy'],'Gardevoir-Mega':['Pixilate'],'Gallade-Mega':['Inner Focus'],'Gallade':['Sharpness'],
  'Aerodactyl':['Unnerve','Pressure'],'Aerodactyl-Mega':['Tough Claws'],
  'Eelektross':['Levitate'],'Eelektross-Mega':['Eelevate'],'Ampharos-Mega':['Mold Breaker'],
  'Steelix-Mega':['Sand Force'],'Excadrill':['Sand Rush','Mold Breaker'],'Excadrill-Mega':['Piercing Drill'],
  'Pyroar-Mega':['Fire Mane'],'Hydreigon':['Levitate'],'Goodra':['Sap Sipper'],'Goodra-Hisui':['Sap Sipper'],
  'Kommo-o':['Bulletproof','Soundproof'],'Dragapult':['Clear Body','Infiltrator'],
  'Baxcalibur':['Thermal Exchange'],'Baxcalibur-Mega':['Thermal Exchange'],'Archaludon':['Stamina','Sturdy'],
  'Alakazam-Mega':['Trace'],'Gengar':['Cursed Body'],'Gengar-Mega':['Shadow Tag'],'Pinsir-Mega':['Aerilate'],
  'Scizor':['Technician'],'Scizor-Mega':['Technician'],'Heracross-Mega':['Skill Link'],'Houndoom-Mega':['Solar Power'],
  'Barbaracle-Mega':['Tough Claws'],'Hawlucha':['Unburden'],'Hawlucha-Mega':['No Guard'],
  'Abomasnow':['Snow Warning'],'Abomasnow-Mega':['Snow Warning'],'Dragalge-Mega':['Regenerator'],
  'Victreebel-Mega':['Innards Out'],'Slowbro-Mega':['Shell Armor'],'Kangaskhan-Mega':['Parental Bond'],
  'Altaria-Mega':['Pixilate'],'Scrafty-Mega':['Intimidate'],'Raichu':['Lightning Rod'],
  'Raichu-Mega-X':['Electric Surge'],'Raichu-Mega-Y':['No Guard'],'Staraptor':['Intimidate','Reckless'],
  'Staraptor-Mega':['Contrary'],'Scolipede-Mega':['Shell Armor'],'Drampa':['Berserk'],'Drampa-Mega':['Berserk'],
  'Clefable-Mega':['Magic Bounce'],'Golurk-Mega':['Unseen Fist'],'Malamar-Mega':['Contrary'],
  'Regirock':['Clear Body','Sturdy'],'Regice':['Clear Body'],'Registeel':['Clear Body'],
  'Cobalion':['Justified'],'Terrakion':['Justified'],'Virizion':['Justified'],
  'Regieleki':['Transistor'],'Regidrago':["Dragon's Maw"],'Glalie-Mega':['Refrigerate'],'Lopunny-Mega':['Scrappy'],
  'Froslass':['Cursed Body','Snow Cloak'],'Froslass-Mega':['Snow Warning'],'Pidgeot-Mega':['No Guard'],
  'Crabominable-Mega':['Iron Fist'],'Manectric-Mega':['Intimidate'],'Falinks-Mega':['Defiant'],
  'Meowstic-Mega':['Trace'],'Skarmory-Mega':['Stalwart'],'Absol-Mega':['Magic Bounce'],'Absol-Mega-Z':['Sharpness'],
  'Sharpedo-Mega':['Strong Jaw'],'Camerupt-Mega':['Sheer Force'],'Arcanine':['Intimidate'],
  'Arcanine-Hisui':['Intimidate','Rock Head'],'Banette-Mega':['Prankster'],'Chimecho-Mega':['Levitate'],
  'Volcarona':['Flame Body','Swarm'],'Kingambit':['Defiant','Supreme Overlord'],'Gholdengo':['Good as Gold'],
  'Snorlax':['Thick Fat','Gluttony'],'Milotic':['Competitive','Marvel Scale'],'Hydrapple':['Regenerator'],
  'Rhyperior':['Solid Rock','Lightning Rod'],'Porygon-Z':['Adaptability'],'Annihilape':['Defiant'],
  'Empoleon':['Competitive'],'Mamoswine':['Thick Fat'],'Incineroar':['Intimidate'],
  'Primarina':['Liquid Voice','Torrent'],'Rillaboom':['Grassy Surge'],'Cinderace':['Libero'],'Inteleon':['Sniper'],
  'Basculegion':['Adaptability','Mold Breaker','Swift Swim'],'Basculegion-F':['Swift Swim','Adaptability','Mold Breaker'],
  'Meowscarada':['Protean'],'Skeledirge':['Unaware'],'Dondozo':['Unaware','Oblivious'],'Serperior':['Contrary'],
  'Samurott-Hisui':['Sharpness'],'Vaporeon':['Water Absorb'],'Jolteon':['Volt Absorb'],'Flareon':['Guts'],
  'Hippowdon':['Sand Stream'],'Sylveon':['Pixilate'],'Wyrdeer':['Intimidate'],'Armarouge':['Weak Armor','Flash Fire'],
  'Ceruledge':['Flash Fire','Weak Armor'],'Glimmora':['Toxic Debris'],'Glimmora-Mega':['Adaptability'],
  'Luxray':['Intimidate'],'Tyrantrum':['Strong Jaw'],'Flygon':['Levitate'],'Farigiraf':['Armor Tail'],
  'Rotom-Heat':['Levitate'],'Rotom-Wash':['Levitate'],'Rotom-Fan':['Levitate'],'Rotom-Mow':['Levitate'],
  'Krookodile':['Intimidate'],'Cryogonal':['Levitate'],'Gliscor':['Poison Heal'],'Tsareena':['Queenly Majesty'],
  'Hatterene':['Magic Bounce'],'Grimmsnarl':['Prankster'],'Sneasler':['Unburden','Poison Touch'],
  'Overqwil':['Intimidate'],'Medicham-Mega':['Pure Power'],'Sinistcha':['Hospitality'],'Tinkaton':['Mold Breaker'],
  'Ninetales-Alola':['Snow Warning'],'Toxtricity':['Punk Rock'],'Politoed':['Drizzle'],'Clawitzer':['Mega Launcher'],
  'Talonflame':['Gale Wings'],'Toxapex':['Regenerator'],'Corviknight':['Mirror Armor'],'Pelipper':['Drizzle'],
  'Indeedee-F':['Psychic Surge'],'Indeedee':['Psychic Surge'],'Tatsugiri':['Commander'],'Tatsugiri-Droopy':['Commander'],
  'Tatsugiri-Stretchy':['Commander'],'Tatsugiri-Mega':['Special Order'],'Zangoose':['Toxic Boost'],
  'Whimsicott':['Prankster'],'Flamigo':['Scrappy','Costar'],'Garganacl':['Purifying Salt'],'Grafaiai':['Prankster'],
  'Scovillain-Mega':['Spicy Spray'],'Kecleon':['Protean'],'Lycanroc-Dusk':['Tough Claws'],'Conkeldurr':['Guts'],
  'Machamp':['No Guard'],'Golurk':['Iron Fist'],'Infernape':['Blaze'],'Typhlosion-Hisui':['Blaze'],'Weavile':['Pressure'],
  // Added Dec 2026: species in Serebii's Champions list that were missing here
  'Torkoal':['Drought','White Smoke','Shell Armor'],'Azumarill':['Huge Power','Thick Fat','Sap Sipper'],'Mawile':['Intimidate','Sheer Force'],'Mawile-Mega':['Huge Power'],
  'Mimikyu':['Disguise'],'Sableye':['Prankster'],'Klefki':['Prankster'],'Palafin':['Zero to Hero'],'Palafin-Hero':['Zero to Hero'],'Maushold':['Technician','Friend Guard'],
  'Camerupt':['Solid Rock','Anger Point'],'Manectric':['Lightning Rod','Static'],'Medicham':['Pure Power'],'Sharpedo':['Speed Boost','Rough Skin'],'Ditto':['Imposter'],
  'Castform':['Forecast'],'Absol':['Super Luck','Justified'],'Rotom':['Levitate'],'Stunfisk':['Static'],'Stunfisk-Galar':['Mimicry'],'Pikachu':['Lightning Rod','Static'],
  'Arbok':['Intimidate'],'Persian':['Technician'],'Persian-Alola':['Fur Coat','Technician'],'Qwilfish':['Intimidate','Swift Swim'],'Skarmory':['Sturdy'],'Forretress':['Sturdy'],
  'Wigglytuff':['Competitive'],'Liepard':['Prankster'],'Audino':['Regenerator'],'Emolga':['Motor Drive'],'Diggersby':['Huge Power'],'Vivillon':['Compound Eyes'],
  'Furfrou':['Fur Coat'],'Meowstic':['Prankster'],'Aromatisse':['Aroma Veil'],'Dedenne':['Cheek Pouch'],'Trevenant':['Harvest'],'Crabominable':['Iron Fist'],
  'Araquanid':['Water Bubble'],'Perrserker':['Tough Claws'],'Falinks':['Defiant'],'Pincurchin':['Electric Surge'],'Morpeko':['Hunger Switch'],'Squawkabilly':['Intimidate'],
  'Beedrill':['Sniper'],'Pidgeot':['Big Pecks'],"Farfetch'd":['Defiant'],'Mr. Mime':['Filter'],'Ariados':['Sniper'],'Swalot':['Gluttony'],'Banette':['Frisk'],
  'Chimecho':['Levitate'],'Watchog':['Analytic'],'Garbodor':['Weak Armor'],'Thievul':['Unburden']
};

// Abilities the calculator understands (others can be picked but do nothing).
const CALC_ABILITIES = ['—','Adaptability','Aerilate','Aura Guard','Battle Bond','Blaze','Dragonize','Dragon\'s Maw','Dry Skin','Earth Eater','Eelevate','Fairy Aura','Filter','Fire Mane','Flash Fire','Flash Fire (active)','Fluffy','Fur Coat','Grass Pelt','Guts','Heatproof','Huge Power','Hustle','Ice Scales','Infiltrator','Iron Fist','Levitate','Libero','Lightning Rod','Liquid Voice','Marvel Scale','Mega Launcher','Mega Sol','Mold Breaker','Motor Drive','Multiscale','Overgrow','Parental Bond','Pixilate','Prism Armor','Protean','Punk Rock','Pure Power','Purifying Salt','Reckless','Refrigerate','Sand Force','Sap Sipper','Scrappy','Shadow Shield','Sharpness','Sheer Force','Skill Link','Sniper','Solar Power','Solid Rock','Steelworker','Storm Drain','Strong Jaw','Swarm','Technician','Thick Fat','Tinted Lens','Torrent','Tough Claws','Toxic Boost','Transistor','Unaware','Unseen Fist','Volt Absorb','Water Absorb','Water Bubble','Water Compaction','Well-Baked Body'];

// [name, type, category P/S/St, bp, acc, priority, flags]
// flags: s = hits both foes, a = hits all adjacent, c = contact, p = punch, b = bite, l = pulse, k = slicing, n = sound, u = bullet, r = recoil, e = secondary effect, m = multi-hit
const MOVE_RAW = [
['Fake Out','Normal','P',40,100,3,'ce'],['Grassy Glide','Grass','P',55,100,0,'c'],['Wood Hammer','Grass','P',120,100,0,'cr'],
['High Horsepower','Ground','P',95,95,0,'c'],['U-turn','Bug','P',70,100,0,'c'],['Knock Off','Dark','P',65,100,0,'c'],
['Close Combat','Fighting','P',120,100,0,'c'],['Dire Claw','Poison','P',80,100,0,'cek'],['Rock Slide','Rock','P',75,95,0,'se'],
['Gunk Shot','Poison','P',120,80,0,'e'],['Poison Jab','Poison','P',80,100,0,'ce'],['Throat Chop','Dark','P',80,100,0,'ce'],
['Moonblast','Fairy','S',95,100,0,'e'],['Heat Wave','Fire','S',95,90,0,'se'],['Earth Power','Ground','S',90,100,0,'e'],
['Flash Cannon','Steel','S',80,100,0,'e'],['Magma Storm','Fire','S',100,75,0,''],['Body Press','Fighting','P',80,100,0,'c'],
['Power Gem','Rock','S',80,100,0,''],['Heavy Slam','Steel','P',120,100,0,'c'],['Flamethrower','Fire','S',90,100,0,'e'],
['Dragon Energy','Dragon','S',150,100,0,'s'],['Draco Meteor','Dragon','S',130,90,0,''],['Dragon Pulse','Dragon','S',85,100,0,'l'],
['Ancient Power','Rock','S',60,100,0,'e'],['Make It Rain','Steel','S',120,95,0,'s'],['Shadow Ball','Ghost','S',80,100,0,'eu'],
['Thunderbolt','Electric','S',90,100,0,'e'],['Dazzling Gleam','Fairy','S',80,100,0,'s'],['Last Respects','Ghost','P',50,100,0,''],
['Aqua Jet','Water','P',40,100,1,'c'],['Wave Crash','Water','P',120,100,0,'cr'],['Flip Turn','Water','P',60,100,0,'c'],
['Liquidation','Water','P',85,100,0,'ce'],['Psychic Fangs','Psychic','P',85,100,0,'cb'],['Flare Blitz','Fire','P',120,100,0,'cre'],
['Darkest Lariat','Dark','P',85,100,0,'c'],['Snarl','Dark','S',55,95,0,'sne'],['Electroweb','Electric','S',55,95,0,'se'],
['Volt Switch','Electric','S',70,100,0,''],['Rising Voltage','Electric','S',70,100,0,''],['Weather Ball','Normal','S',50,100,0,'u'],
['Solar Beam','Grass','S',120,100,0,''],['Scorching Sands','Ground','S',70,100,0,'e'],['Hurricane','Flying','S',110,70,0,'e'],
['Overheat','Fire','S',130,90,0,''],['Dragon Claw','Dragon','P',80,100,0,'ck'],['Earthquake','Ground','P',100,100,0,'a'],
['Stomping Tantrum','Ground','P',75,100,0,'c'],['Electro Shot','Electric','S',130,100,0,''],['Aura Sphere','Fighting','S',80,0,0,'lu'],
['Muddy Water','Water','S',90,85,0,'se'],['Order Up','Dragon','P',80,100,0,''],['Zap Cannon','Electric','S',120,50,0,'eu'],
['Focus Blast','Fighting','S',120,70,0,'eu'],['Volt Tackle','Electric','P',120,100,0,'cre'],['Feint','Normal','P',30,100,2,''],
['Hyper Voice','Normal','S',90,100,0,'sn'],['Sparkling Aria','Water','S',90,100,0,'an'],['Psychic','Psychic','S',90,100,0,'e'],
['Mystical Fire','Fire','S',75,100,0,'e'],['Twin Beam','Psychic','S',40,100,0,'m'],['Expanding Force','Psychic','S',80,100,0,''],
['Blizzard','Ice','S',110,70,0,'se'],['Frost Breath','Ice','S',60,100,0,''],['Sucker Punch','Dark','P',70,100,1,'c'],
['Kowtow Cleave','Dark','P',85,0,0,'ck'],['Iron Head','Steel','P',80,100,0,'ce'],['Low Kick','Fighting','P',80,100,0,'c'],
['Sacred Sword','Fighting','P',90,100,0,'ck'],['Upper Hand','Fighting','P',65,100,3,'c'],['Luster Purge','Psychic','S',95,100,0,'e'],
['Matcha Gotcha','Grass','S',80,90,0,'se'],['Spirit Break','Fairy','P',75,100,0,'ce'],['Brave Bird','Flying','P',120,100,0,'cr'],
['Dual Wingbeat','Flying','P',40,90,0,'cm'],['Light of Ruin','Fairy','S',140,90,0,'r'],['Draining Kiss','Fairy','S',50,100,0,'c'],
['Giga Drain','Grass','S',75,100,0,''],['Facade','Normal','P',70,100,0,'c'],['Quick Attack','Normal','P',40,100,1,'c'],
['Scald','Water','S',80,100,0,'e'],['Icy Wind','Ice','S',55,95,0,'se'],['Ice Beam','Ice','S',90,100,0,'e'],
['Sludge Bomb','Poison','S',90,100,0,'eu'],['Armor Cannon','Fire','S',120,100,0,''],['Drain Punch','Fighting','P',75,100,0,'cp'],
['Body Slam','Normal','P',85,100,0,'ce'],['Crush Grip','Normal','P',120,100,0,'c'],['Double-Edge','Normal','P',120,100,0,'cr'],
['Extreme Speed','Normal','P',80,100,2,'c'],['Ice Punch','Ice','P',75,100,0,'cpe'],['Waterfall','Water','P',80,100,0,'ce'],
['Leech Life','Bug','P',80,100,0,'c'],['First Impression','Bug','P',100,100,2,'c'],['Drill Run','Ground','P',80,95,0,'c'],
['Head Smash','Rock','P',150,80,0,'cr'],['Mortal Spin','Poison','P',30,100,0,'sc'],['Sludge Wave','Poison','S',95,100,0,'ae'],
['Triple Axel','Ice','P',20,90,0,'cm'],['Power Whip','Grass','P',120,85,0,'c'],['High Jump Kick','Fighting','P',130,90,0,'c'],
['Trop Kick','Grass','P',85,100,0,'ce'],['Zen Headbutt','Psychic','P',80,90,0,'ce'],['Water Shuriken','Water','S',15,100,1,'m'],
['Dark Pulse','Dark','S',80,100,0,'le'],['Mist Ball','Psychic','S',95,100,0,'eu'],['Freeze-Dry','Ice','S',70,100,0,''],
['Hydro Pump','Water','S',110,80,0,''],['Surf','Water','S',90,100,0,'a'],['Thunder','Electric','S',110,70,0,'e'],
['Psyshock','Psychic','S',80,100,0,''],['Energy Ball','Grass','S',90,100,0,'eu'],['Leaf Storm','Grass','S',130,90,0,''],
['Fire Blast','Fire','S',110,85,0,'e'],['Air Slash','Flying','S',75,95,0,'ek'],['Bullet Punch','Steel','P',40,100,1,'cp'],
['Stone Edge','Rock','P',100,80,0,''],['Play Rough','Fairy','P',90,90,0,'ce'],['Superpower','Fighting','P',120,100,0,'c'],
['Mach Punch','Fighting','P',40,100,1,'cp'],['Shadow Sneak','Ghost','P',40,100,1,'c'],['Ice Shard','Ice','P',40,100,1,''],
['Icicle Crash','Ice','P',85,90,0,'e'],['Glaive Rush','Dragon','P',120,100,0,'c'],['Outrage','Dragon','P',120,100,0,'c'],
['Eruption','Fire','S',150,100,0,'s'],['Clanging Scales','Dragon','S',110,100,0,'sn'],['Bug Buzz','Bug','S',90,100,0,'ne'],
['Bitter Blade','Fire','P',90,100,0,'ck'],['Shadow Claw','Ghost','P',70,100,0,'ck'],['Crunch','Dark','P',80,100,0,'cbe'],
['Breaking Swipe','Dragon','P',60,100,0,'sc'],['Bulldoze','Ground','P',60,100,0,'ae'],['Acrobatics','Flying','P',55,100,0,'c'],
['Thunder Punch','Electric','P',75,100,0,'cpe'],['Fire Punch','Fire','P',75,100,0,'cpe'],['Bullet Seed','Grass','P',25,100,0,'mu'],
['Discharge','Electric','S',80,100,0,'ae'],['Foul Play','Dark','P',95,100,0,'c'],['Poltergeist','Ghost','P',110,90,0,''],
['Dragon Darts','Dragon','P',50,100,0,'m'],['Meteor Mash','Steel','P',90,90,0,'cpe'],['Leaf Blade','Grass','P',90,100,0,'ck'],
['Wild Charge','Electric','P',90,100,0,'cr'],['Hyper Beam','Normal','S',150,90,0,''],['Psycho Cut','Psychic','P',70,100,0,'k'],
['Moonlight','Fairy','St',0,0,0,''],
...['Protect','Detect','Spiky Shield','Baneful Bunker','Tailwind','Trick Room','Swords Dance','Nasty Plot','Calm Mind','Dragon Dance',
'Quiver Dance','Encore','Helping Hand','Follow Me','Rage Powder','Parting Shot','Light Screen','Reflect','Aurora Veil','Wide Guard',
'Quick Guard','Recover','Roost','Slack Off','Substitute','Taunt','Will-O-Wisp','Thunder Wave','Sleep Powder','Spore','Yawn','Hypnosis',
'Perish Song','Haze','Endure','Coil','Iron Defense','Curse','Clangorous Soul','Trick','Skill Swap','Imprison','Life Dew','Strength Sap',
'Scary Face','Charm','Fake Tears','Psych Up','Disable','Toxic Spikes','Rest'].map(n=>[n,'Normal','St',0,0,
  ({Protect:4,Detect:4,'Spiky Shield':4,'Baneful Bunker':4,'Wide Guard':3,'Quick Guard':3,'Follow Me':2,'Rage Powder':2,'Helping Hand':5,'Trick Room':-7,Endure:4})[n]||0,''])
];
const STATUS_TYPES = {Tailwind:'Flying','Trick Room':'Psychic','Aurora Veil':'Ice','Swords Dance':'Normal','Nasty Plot':'Dark','Calm Mind':'Psychic','Dragon Dance':'Dragon','Quiver Dance':'Bug',Encore:'Normal','Follow Me':'Normal','Rage Powder':'Bug','Parting Shot':'Dark','Light Screen':'Psychic',Reflect:'Psychic','Wide Guard':'Rock','Quick Guard':'Fighting',Recover:'Normal',Roost:'Flying','Slack Off':'Normal',Taunt:'Dark','Will-O-Wisp':'Fire','Thunder Wave':'Electric','Sleep Powder':'Grass',Spore:'Grass',Yawn:'Normal',Hypnosis:'Psychic','Perish Song':'Normal',Haze:'Ice','Spiky Shield':'Grass','Baneful Bunker':'Poison','Iron Defense':'Steel',Curse:'Ghost','Clangorous Soul':'Dragon',Trick:'Psychic','Skill Swap':'Psychic',Imprison:'Psychic','Life Dew':'Water','Strength Sap':'Grass',Charm:'Fairy','Fake Tears':'Dark','Toxic Spikes':'Poison',Moonlight:'Fairy'};
const MOVES = {};
for (const [name,type,cat,bp,acc,prio,f] of MOVE_RAW) MOVES[name] = {name, type: cat==='St' ? (STATUS_TYPES[name]||type) : type, cat, bp, acc, prio, f};
// Multi-hit specs: [min, max] hits; Triple Axel escalates
const MULTI = {'Water Shuriken':[2,5],'Bullet Seed':[2,5],'Dual Wingbeat':[2,2],'Twin Beam':[2,2],'Dragon Darts':[2,2],'Triple Axel':[3,3]};

const NATURES = {Hardy:[],Lonely:['atk','def'],Brave:['atk','spe'],Adamant:['atk','spa'],Naughty:['atk','spd'],Bold:['def','atk'],Docile:[],Relaxed:['def','spe'],Impish:['def','spa'],Lax:['def','spd'],Timid:['spe','atk'],Hasty:['spe','def'],Serious:[],Jolly:['spe','spa'],Naive:['spe','spd'],Modest:['spa','atk'],Mild:['spa','def'],Quiet:['spa','spe'],Bashful:[],Rash:['spa','spd'],Calm:['spd','atk'],Gentle:['spd','def'],Sassy:['spd','spe'],Careful:['spd','spa'],Quirky:[]};
const STATS = ['hp','atk','def','spa','spd','spe'];
const STAT_LABEL = {hp:'HP',atk:'Atk',def:'Def',spa:'SpA',spd:'SpD',spe:'Spe'};

const RESIST_BERRIES = {'Occa Berry':'Fire','Passho Berry':'Water','Wacan Berry':'Electric','Rindo Berry':'Grass','Yache Berry':'Ice','Chople Berry':'Fighting','Kebia Berry':'Poison','Shuca Berry':'Ground','Coba Berry':'Flying','Payapa Berry':'Psychic','Tanga Berry':'Bug','Charti Berry':'Rock','Kasib Berry':'Ghost','Haban Berry':'Dragon','Colbur Berry':'Dark','Babiri Berry':'Steel','Roseli Berry':'Fairy'};
const TYPE_ITEMS = {'Charcoal':'Fire','Mystic Water':'Water','Magnet':'Electric','Miracle Seed':'Grass','Never-Melt Ice':'Ice','Black Belt':'Fighting','Poison Barb':'Poison','Soft Sand':'Ground','Sharp Beak':'Flying','Twisted Spoon':'Psychic','Silver Powder':'Bug','Hard Stone':'Rock','Spell Tag':'Ghost','Dragon Fang':'Dragon','Black Glasses':'Dark','Metal Coat':'Steel','Silk Scarf':'Normal','Fairy Feather':'Fairy'};
const ITEMS = ['(none)','Mega Stone','Life Orb','Choice Band','Choice Specs','Choice Scarf','Assault Vest','Expert Belt','Focus Sash','Sitrus Berry','Leftovers','Rocky Helmet','Light Clay','Grassy Seed','Psychic Seed','Electric Seed','Misty Seed','White Herb','Mirror Herb','Air Balloon','Weakness Policy','Toxic Orb','Flame Orb','Normal Gem','Muscle Band','Wise Glasses','Eject Button','Red Card','Lum Berry','Chesto Berry','Quick Claw','Scope Lens','Adrenaline Orb', ...Object.keys(RESIST_BERRIES), ...Object.keys(TYPE_ITEMS)];
