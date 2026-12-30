import React from 'react';
import { PixelGridIcon } from './PixelItemIcons';

interface FurniturePixelSpec {
  grid: string[];
  palette: Record<string, string>;
  label: string;
}

// High-detail 16/32-bit era pixel-art sprites (multi-tone shading, rim highlights & crisp dark-ink sel-out)

const MEAT_GRILL_SPEC: FurniturePixelSpec = {
  label: 'Big Meat Rotisserie',
  palette: {
    k: '#1c110d', // Deep espresso ink outline
    s: '#cbd5e1', // Rising steam puff
    w: '#fff7ed', // Bone & metal specular highlight
    b: '#e7cfa6', // Bone warm midtone
    m: '#e59a5a', // Roast meat golden highlight
    r: '#c26534', // Roast meat caramel body
    d: '#8c3b1b', // Roast meat sear shadow
    f: '#fbbf24', // Hot ember core
    o: '#ea580c', // Charcoal glow
    e: '#991b1b', // Deep coal bed
    i: '#94a3b8', // Brushed iron highlight
    g: '#64748b', // Iron midtone
    a: '#334155', // Iron shadow
    n: '#1e293b', // Leg dark steel
  },
  grid: [
    '.......ss......ss.......',
    '......ss........ss......',
    '........ss....ss........',
    '........................',
    '..kk........kk......kk..',
    '.kwwk..kkkkkmmkkk..kwwk.',
    '.kbbkiimmmmmmmmmrkikbbk.',
    '..kkkwwmrrrrrrddriikkk..',
    '....kggmrrdddrrddggk....',
    '....kaakddddddddkaak....',
    '....kaakkkkkkkkkkaak....',
    '..kkggggggggggggggggkk..',
    '.kiiiiiiiiiiiiiiiiiiiik.',
    '.kaaooffoofffooffooaaak.',
    '.kggkeeeeeeeeeeeeekgggk.',
    '.kggaaaaaaaaaaaaaaaaggk.',
    '.kaaaaaaaaaaaaaaaaaaaak.',
    '..kkkkkkkkkkkkkkkkkkkk..',
    '...kaak..........kaak...',
    '...kggk..........kggk...',
    '...kaak..........kaak...',
    '...knnk..........knnk...',
    '..knnkk..........kknnk..',
    '..kkkk............kkkk..',
  ],
};

const COZY_CUSHION_SPEC: FurniturePixelSpec = {
  label: 'File Island Beanbag',
  palette: {
    k: '#2c1317', // Deep plum-brown outline
    h: '#fda4af', // Plush coral highlight
    l: '#fb7185', // Soft rose fabric
    m: '#e11d48', // Rich crimson cushion body
    d: '#9f1239', // Crease & underside shadow
    x: '#881337', // Deep fold shadow
    c: '#fef08a', // Golden piping & crest button
    y: '#eab308', // Warm gold shade
    w: '#fff1f2', // Specular sheen
  },
  grid: [
    '................................',
    '...........kkkkkkkkkk...........',
    '.......kkkkhhhhhhhhhhkkkk.......',
    '.....kkhhhwwwwhhhhhhhhlllkk.....',
    '....khhwwhhhhhhhhhhllllmmmmk....',
    '...khhwhhhhhhhhhllllllmmmmmmk...',
    '..khhllllllllllmmmmcmmmmmmdddk..',
    '..khllllllmmmmmmmmcycmdddddddk..',
    '.khhllllmmmmmmmmdmmcmddddddxxdk.',
    '.khllmmmmmmmmdddddmmddddxxxxddk.',
    '.kmllmmmmdddccccdddddddxxdddddk.',
    '.kmmmmmmdddcyyyycddddddxdddddxk.',
    '.kmmmmddddddccccddddddddddddxxk.',
    '.kmmddddddddddddddddddddddxxxxk.',
    '..kddddddddddddddddddddxxxxxxk..',
    '..kdddxxxxxxxxxxxxxxxxxxxxxxdk..',
    '...kxxxxxxxxxxxxxxxxxxxxxxxxk...',
    '....kkkkkkkkkkkkkkkkkkkkkkkk....',
    '................................',
  ],
};

const PUNCHING_BAG_SPEC: FurniturePixelSpec = {
  label: 'Digital Punching Bag',
  palette: {
    k: '#180d0b', // Crisp dark outline
    i: '#cbd5e1', // Steel pipe highlight
    g: '#64748b', // Steel midtone
    a: '#334155', // Steel dark shadow
    n: '#1e293b', // Weighted base charcoal
    y: '#facc15', // Brass carabiner / ring
    h: '#f87171', // Leather red specular
    l: '#ef4444', // Bright boxing red
    m: '#b91c1c', // Deep leather crimson
    d: '#7f1d1d', // Bag shadow side
    t: '#fde68a', // Canvas tape strap
    s: '#d97706', // Strap shadow
  },
  grid: [
    '.......kkkkkkkkkk.......',
    '......kiiiiiiiiiik......',
    '......kggggaaaaagk......',
    '......kggggk..kaak......',
    '......kgggk....kk.......',
    '......kggk..............',
    '......kggk....kyyk......',
    '......kggk...kssssk.....',
    '......kggk..khhhhmmk....',
    '......kggk.khhlllmmmk...',
    '......kggk.khhllmmmmmk..',
    '......kggk.khhllmmmdmk..',
    '......kggk.kllmmmmdddk..',
    '......kggk.kttttttsssk..',
    '......kggk.khhlllmmddk..',
    '......kggk.khhllmmmddk..',
    '......kggk.kllmmmddddk..',
    '......kggk.kllmmmddddk..',
    '......kggk.kmmdddddddk..',
    '......kggk.kmmdddddxdk..',
    '......kggk..kdddddkkk...',
    '......kggk...kkkkk......',
    '......kggk..............',
    '......kggk..............',
    '....kkkiigkkk...........',
    '..kkiiiiiiiaakk.........',
    '.kgggggggggaaaak........',
    '.knnnnnnnnnnnnnk........',
    '..kkkkkkkkkkkkk.........',
  ],
};

const DIGIVICE_PEDESTAL_SPEC: FurniturePixelSpec = {
  label: '1999 Digivice Shrine',
  palette: {
    k: '#111827', // Ink outline
    c: '#67e8f9', // Hologram cyan glow
    e: '#22d3ee', // Mid cyan energy
    w: '#f8fafc', // Digivice white shell
    l: '#cbd5e1', // Digivice silver shade
    b: '#3b82f6', // Digivice blue grip
    g: '#22c55e', // Screen pixel glow
    y: '#facc15', // Brass trim
    o: '#b45309', // Brass shadow
    p: '#e2e8f0', // Marble top highlight
    s: '#94a3b8', // Marble pillar midtone
    d: '#475569', // Marble pillar shadow
  },
  grid: [
    '.........kkkkkk.........',
    '........kcccccck........',
    '.......kcwwwwwwck.......',
    '......kcwwbbbbwwck......',
    '......kcwbkggkbwck......',
    '......kcwbkggkbwck......',
    '......kcwwllllwwck......',
    '.......kcwwwwwwck.......',
    '........kceeeeck........',
    '.......kkkkkkkkkk.......',
    '......kyyyyyyyyyyk......',
    '.....kpppppppppppsk.....',
    '.....kssssssssssddk.....',
    '......kkkkkkkkkkkk......',
    '.......kpsssdsddk.......',
    '.......kpsssdsddk.......',
    '.......kpsssdsddk.......',
    '.......kpsssdsddk.......',
    '.......kpsssdsddk.......',
    '.......kpsssdsddk.......',
    '.......kpsssdsddk.......',
    '......koyyyyyyyyok......',
    '.....kppppppppppddk.....',
    '....kssssssssdddddk.....',
    '....kkkkkkkkkkkkkkk.....',
  ],
};

const COLOSSEUM_TROPHY_SPEC: FurniturePixelSpec = {
  label: 'Tamer Gold Cup',
  palette: {
    k: '#251404', // Warm dark umber outline
    w: '#fef9c3', // Specular gold gleam
    y: '#fde047', // Bright gold
    g: '#eab308', // Rich gold body
    o: '#ca8a04', // Burnished gold shade
    d: '#854d0e', // Deep gold shadow
    b: '#38bdf8', // Center jewel
    m: '#78350f', // Mahogany base highlight
    n: '#451a03', // Mahogany base dark
  },
  grid: [
    '.....kkkkkkkkkkkkkk.....',
    '....kwwwwyyyyyyyyggk....',
    '..kkkwwyyyyyyyyyyggkkk..',
    '.kywkwwyyybbbbbyyggkgyk.',
    '.kyk.kwyyybbbbbyyggk.gyk',
    '.kyk.kwyyyyyyyyyoggk.gyk',
    '.koykkwyyyyyyyyooggkkyok',
    '..koodwyyyyyyooooggdook.',
    '...kkkkyyyyyooooodkkkk..',
    '......kyyyyyoooodk......',
    '.......kkyyyooodk.......',
    '........kkyyoodk........',
    '.........kyyook.........',
    '.........kyyook.........',
    '........kwyyoook........',
    '.......kwwwwyyyyk.......',
    '......kggggooooodk......',
    '.....kmmmmmmmmmmmmk.....',
    '....kmmmyyyyyyyymmnk....',
    '....kmmnnnnnnnnnnnnk....',
    '....kkkkkkkkkkkkkkkk....',
  ],
};

const EGG_INCUBATOR_SPEC: FurniturePixelSpec = {
  label: 'Data Egg Incubator',
  palette: {
    k: '#0f172a', // Deep slate ink
    c: '#e0f2fe', // Glass dome sheen
    t: '#7dd3fc', // Glass cyan tint
    w: '#fffbeb', // Eggshell cream
    e: '#fde68a', // Eggshell warm midtone
    r: '#ef4444', // Crest flame spot
    y: '#facc15', // Brass rim
    o: '#b45309', // Brass shadow
    i: '#cbd5e1', // Chrome chamber top
    g: '#64748b', // Steel base midtone
    a: '#334155', // Steel shadow
    l: '#34d399', // Status LED green
  },
  grid: [
    '........kkkkkkkk........',
    '......kkcccccccckk......',
    '.....kcccttttttttck.....',
    '....kccctttwwwwtttck....',
    '...kccttttwwrrwwtttck...',
    '...kcctttwwrrrrwwttck...',
    '...kcctttwwweeewwttck...',
    '...kcctttweewwweetkck...',
    '...kcctttweeeeeeeetck...',
    '....kccttteeeeeeetck....',
    '....kkkkkkkkkkkkkkkk....',
    '...kyyyyyyyyyyyyyyyok...',
    '..kiiiiiiiiiiiiiiiigak..',
    '..kiggggkllkllkggaaaak..',
    '..kigggggggggggaaaaaak..',
    '...kggaaaaaaaaaaaaaak...',
    '...kgggaaaaaaaaaaaaak...',
    '..kaakkkkkkkkkkkkkkaak..',
    '..kkkk............kkkk..',
  ],
};

const CREST_BANNER_SPEC: FurniturePixelSpec = {
  label: 'Sacred Crest Banner',
  palette: {
    k: '#1c120b', // Dark ink outline
    y: '#fde047', // Gold finial & crest
    o: '#d97706', // Gold shadow
    w: '#78350f', // Wood rod
    h: '#fb7185', // Crimson weave highlight
    r: '#e11d48', // Royal tapestry red
    d: '#9f1239', // Tapestry fold shadow
    x: '#6b0f2a', // Deep tapestry edge
    s: '#fff7ed', // Crest inner spark
  },
  grid: [
    '.kk..................kk.',
    'kyokkkkkkkkkkkkkkkkkkoyk',
    '.kkwwwwwwwwwwwwwwwwwwkk.',
    '...khhhhhhhhhhhhhhhdk...',
    '...khhrrrrrrrrrrrrddk...',
    '...khhrrrrryyrrrrrddk...',
    '...khhrrryyyyyyrrrddk...',
    '...khhrryyssssyyrrddk...',
    '...khhrryyswwsyyrrddk...',
    '...khhrrryyssyyrrrddk...',
    '...khhrrrrryyrrrrrddk...',
    '...khhrrrrryyrrrrrddk...',
    '...khhrrryyyyyyrrrddk...',
    '...khhrrrrrrrrrrrrddk...',
    '...krrddddddddddddxxk...',
    '...koyoyoyoyoyoyoyook...',
    '....krrrrrrrrrrrrddk....',
    '.....krrrrddddddxxk.....',
    '......krrddddddxxk......',
    '.......kddddxxxxk.......',
    '........kddxxxxk........',
    '.........kxxxxk.........',
    '..........kkkk..........',
  ],
};

const ARCADE_CAB_SPEC: FurniturePixelSpec = {
  label: 'Holo-Arcade Cabinet',
  palette: {
    k: '#090d16', // Deep obsidian outline
    p: '#a855f7', // Neon violet cabinet body
    v: '#7e22ce', // Deep purple shade
    d: '#4c1d95', // Cabinet shadow panel
    c: '#22d3ee', // Cyan trim & screen glow
    b: '#0284c7', // CRT screen deep blue
    y: '#fde047', // Marquee & coin slot gold
    r: '#f43f5e', // Joystick & button red
    w: '#f8fafc', // Marquee white
    g: '#334155', // Control deck slate
  },
  grid: [
    '....kkkkkkkkkkkkkkkk....',
    '...kppppppppppppppppk...',
    '...kpkyyyyywwyyyyykpv...',
    '...kpkycccwwwwcccykpv...',
    '...kpkkkkkkkkkkkkkkpv...',
    '..kppkbbbbbbbbbbbbkppk..',
    '..kppkbccccbbbbccbkppk..',
    '..kppkbcwwcbbbbcwbkppk..',
    '..kppkbcggcbbbbccbkppk..',
    '..kppkbbbbbbbbbbbbkppk..',
    '..kppkkkkkkkkkkkkkkppk..',
    '.kppggggggggggggggggppk.',
    '.kppggrggrcggcggggggppk.',
    '.kppggggggggggggggggpvk.',
    '..kppppppppppppppppppk..',
    '..kpppddddddddddddppvk..',
    '..kpppddkkkkkkkkddppvk..',
    '..kpppddkyyddyykddppvk..',
    '..kpppddkyyddyykddppvk..',
    '..kpppddkkkkkkkkddppvk..',
    '..kpppddddddddddddppvk..',
    '..kvvvddddddddddddvvvk..',
    '..kvvvvvvvvvvvvvvvvvvk..',
    '..kkkkkkkkkkkkkkkkkkkk..',
  ],
};

const KNIGHT_STATUE_SPEC: FurniturePixelSpec = {
  label: 'Royal Knight Statue',
  palette: {
    k: '#111827', // Ink outline
    w: '#f8fafc', // Chrome armor highlight
    s: '#cbd5e1', // Silver armor plate
    g: '#94a3b8', // Steel midtone
    d: '#475569', // Steel shadow
    y: '#facc15', // Gold crest & trim
    o: '#ca8a04', // Gold shade
    b: '#3b82f6', // Royal cape / shield sapphire
    n: '#1e3a8a', // Deep shield blue
    p: '#64748b', // Stone plinth
    a: '#334155', // Stone plinth dark
  },
  grid: [
    '.........kkkkkk.........',
    '........kyyyyyyk........',
    '........kwwssssk........',
    '.......kwwskkssgk.......',
    '.......kwsgyygsgk.......',
    '......kkksssssskkk......',
    '....kkwwssssssssggkk....',
    '...kwwssyssssssyssggk...',
    '..kwwskkssyyyysskkggdk..',
    '..kwskwsksbbbbssskgdkk..',
    '..ksskwsksbbwwbssskgdk..',
    '..ksskwsksbbwwbssskgdk..',
    '..kdgkggksbbbbnssskgdk..',
    '...kkkyykssbnnssskkdk...',
    '.....ksssksssssssdk.....',
    '.....kssgkssggssddk.....',
    '.....kssgkssggssddk.....',
    '.....kggdkkkggddddk.....',
    '....kppppppppppppppk....',
    '...kppppppggggggaaaak...',
    '...kppppaaaaaaaaaaaak...',
    '...kkkkkkkkkkkkkkkkkk...',
  ],
};

const SOVEREIGN_THRONE_SPEC: FurniturePixelSpec = {
  label: 'Sovereign Data Throne',
  palette: {
    k: '#1f0d0a', // Deep espresso ink
    w: '#fef9c3', // Gold gleam
    y: '#facc15', // Royal gold frame
    o: '#ca8a04', // Gold bevel
    b: '#b45309', // Deep gold shade
    h: '#fb7185', // Velvet crimson highlight
    r: '#e11d48', // Royal velvet red
    d: '#9f1239', // Velvet shade
    x: '#6b0f2a', // Deep velvet crease
    c: '#38bdf8', // Crown jewel azure
  },
  grid: [
    '..........kkkk..........',
    '........kkwyywkk........',
    '.......kyyyccyyyk.......',
    '.....kkkyyyyyyyykkk.....',
    '....kyyyrrrrrrrrryyk....',
    '....kyorrrhhhhhrrrok....',
    '....kyorrhhrrrrrrokk....',
    '....kyorrrrrrrrrddok....',
    '....kyorrrddddddddok....',
    '...kkyorrrdddddddxokkk..',
    '..kyyyorrrdddddddxoyyyk.',
    '..kyworrrrrrrrrddxowoyk.',
    '..kywkhhhhhhhhhrrxkwoyk.',
    '..kyokrrrrrrrrrddxkobok.',
    '..kbokddddddddxxxxkobok.',
    '..kbbkkkkkkkkkkkkkkbbbk.',
    '...kyyoooooooooooobbk...',
    '...kbbk..........kbbk...',
    '..kbbkk..........kkbbk..',
    '..kkkk............kkkk..',
  ],
};

export const FURNITURE_PIXEL_SPECS: Record<string, FurniturePixelSpec> = {
  'meat-grill': MEAT_GRILL_SPEC,
  'cozy-cushion': COZY_CUSHION_SPEC,
  'punching-bag': PUNCHING_BAG_SPEC,
  'digivice-pedestal': DIGIVICE_PEDESTAL_SPEC,
  'colosseum-trophy': COLOSSEUM_TROPHY_SPEC,
  'egg-incubator': EGG_INCUBATOR_SPEC,
  'crest-banner': CREST_BANNER_SPEC,
  'neon-arcade-cab': ARCADE_CAB_SPEC,
  'knight-statue': KNIGHT_STATUE_SPEC,
  'sovereign-throne': SOVEREIGN_THRONE_SPEC,
};

export const FURNITURE_HD_SPRITES: Record<string, string> = {
  'meat-grill': '/assets/furniture/meat-grill.png',
  'cozy-cushion': '/assets/furniture/cozy-cushion.png',
  'punching-bag': '/assets/furniture/punching-bag.png',
  'digivice-pedestal': '/assets/furniture/digivice-pedestal.png',
  'colosseum-trophy': '/assets/furniture/colosseum-trophy.png',
  'egg-incubator': '/assets/furniture/egg-incubator.png',
  'crest-banner': '/assets/furniture/crest-banner.png',
  'neon-arcade-cab': '/assets/furniture/neon-arcade-cab.png',
  'knight-statue': '/assets/furniture/knight-statue.png',
  'sovereign-throne': '/assets/furniture/sovereign-throne.png',
};

export const PixelFurnitureSprite: React.FC<{
  furnitureId: string;
  className?: string;
}> = ({ furnitureId, className = 'w-16 h-16' }) => {
  const [failed, setFailed] = React.useState(false);
  const spec = FURNITURE_PIXEL_SPECS[furnitureId] || COLOSSEUM_TROPHY_SPEC;
  const hdSrc = FURNITURE_HD_SPRITES[furnitureId];

  React.useEffect(() => {
    setFailed(false);
  }, [furnitureId]);

  if (hdSrc && !failed) {
    return (
      <img
        src={hdSrc}
        alt={spec.label}
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${className} object-contain select-none pointer-events-none`}
      />
    );
  }

  return (
    <PixelGridIcon
      grid={spec.grid}
      palette={spec.palette}
      className={className}
      label={spec.label}
    />
  );
};

// Crisp Pixel Room Details (replacing scattered emoji details in Room backdrops)
const PIXEL_SHELL_SPEC: FurniturePixelSpec = {
  label: 'Pixel Seashell',
  palette: {
    k: '#4a2511',
    w: '#fff1f2',
    p: '#fbcfe8',
    s: '#f472b6',
  },
  grid: [
    '....kkkk....',
    '..kkwwwwkk..',
    '.kwwppppppk.',
    '.kwppsppspk.',
    '.kpppsssspk.',
    '..kksssskk..',
    '....kkkk....',
  ],
};

const PIXEL_STARFISH_SPEC: FurniturePixelSpec = {
  label: 'Pixel Starfish',
  palette: {
    k: '#451a03',
    h: '#fde047',
    o: '#fb923c',
    d: '#ea580c',
  },
  grid: [
    '....kk....',
    '...khhk...',
    'kkkkohkkkk',
    'khhhoooook',
    '.kkkoookk.',
    '..koooook.',
    '.kddk..kdk',
    '.kkk....kk',
  ],
};

const PIXEL_FLOWER_SPEC: FurniturePixelSpec = {
  label: 'Pixel Flower',
  palette: {
    k: '#14532d',
    y: '#fde047',
    w: '#ffffff',
    p: '#f472b6',
    g: '#22c55e',
  },
  grid: [
    '..kk..kk..',
    '.kwwkkwwk.',
    'kwppyyppwk',
    '.kwpyypwk.',
    '..kkkkkk..',
    '....kgk...',
    '..kggkgk..',
    '...kkkk...',
  ],
};

const PIXEL_CROWN_CREST_SPEC: FurniturePixelSpec = {
  label: 'Pixel Sovereign Crown',
  palette: {
    k: '#271406',
    w: '#fef9c3',
    y: '#facc15',
    o: '#ca8a04',
    r: '#e11d48',
    c: '#38bdf8',
  },
  grid: [
    '.kk....kk....kk.',
    'kwwk..kcck..kwwk',
    'kyyk..kyyk..kyyk',
    'kyykkkkyykkkkyyk',
    'kwyyyyryyryyyyyk',
    'kyyyoorooorooook',
    'kooooooooooooook',
    '.kkkkkkkkkkkkkk.',
  ],
};

export const PixelRoomShellIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-3.5' }) => (
  <PixelGridIcon grid={PIXEL_SHELL_SPEC.grid} palette={PIXEL_SHELL_SPEC.palette} className={className} />
);

export const PixelRoomStarfishIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <PixelGridIcon grid={PIXEL_STARFISH_SPEC.grid} palette={PIXEL_STARFISH_SPEC.palette} className={className} />
);

export const PixelRoomFlowerIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <PixelGridIcon grid={PIXEL_FLOWER_SPEC.grid} palette={PIXEL_FLOWER_SPEC.palette} className={className} />
);

export const PixelRoomCrownIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-4' }) => (
  <PixelGridIcon grid={PIXEL_CROWN_CREST_SPEC.grid} palette={PIXEL_CROWN_CREST_SPEC.palette} className={className} />
);

// === INTERACTIVE PIXEL TOYS (Room & Float Mode) ===

const PIXEL_TOY_BALL_SPEC: FurniturePixelSpec = {
  label: 'Bouncy Digi-Ball',
  palette: {
    k: '#0f172a',
    w: '#ffffff',
    c: '#22d3ee',
    b: '#0284c7',
    r: '#f43f5e',
    d: '#be123c',
    y: '#fde047',
    s: '#cbd5e1',
  },
  grid: [
    '....kkkkkk....',
    '..kkwwwwyykk..',
    '.kwwwwwyyyyyk.',
    '.kccccwwyyyrrk',
    'kccccccwyyrrrr',
    'kcccbbccyrrrrk',
    'kccbbbbccrrrdk',
    'kcbbbbbbccsssk',
    '.kbbbbbccsssk.',
    '.kbbbccsssssk.',
    '..kksssssskk..',
    '....kkkkkk....',
  ],
};

const PIXEL_LASER_ORB_SPEC: FurniturePixelSpec = {
  label: 'Holo Laser Dot',
  palette: {
    w: '#ffffff',
    p: '#f472b6',
    m: '#e879f9',
    c: '#22d3ee',
  },
  grid: [
    '....cccc....',
    '..ccmmmmcc..',
    '.cmppppppmc.',
    '.cppwwwwppc.',
    'cmppwwwwppmc',
    'cmppwwwwppmc',
    '.cppwwwwppc.',
    '.cmppppppmc.',
    '..ccmmmmcc..',
    '....cccc....',
  ],
};

const PIXEL_TOY_BONE_SPEC: FurniturePixelSpec = {
  label: 'Pixel Chew Bone',
  palette: {
    k: '#271406',
    w: '#fffbeb',
    b: '#fde68a',
    s: '#d97706',
  },
  grid: [
    '.kkk........kkk.',
    'kwwwk......kwwwk',
    'kwwbkkkkkkkkbwwk',
    '.kkbbbbbbbbbbkk.',
    '.kkbbsssssssskk.',
    'kbbwkkkkkkkkwbbk',
    'ksssk......ksssk',
    '.kkk........kkk.',
  ],
};

export const PixelToyBallIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <PixelGridIcon grid={PIXEL_TOY_BALL_SPEC.grid} palette={PIXEL_TOY_BALL_SPEC.palette} className={className} label={PIXEL_TOY_BALL_SPEC.label} />
);

export const PixelLaserOrbIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <PixelGridIcon grid={PIXEL_LASER_ORB_SPEC.grid} palette={PIXEL_LASER_ORB_SPEC.palette} className={className} label={PIXEL_LASER_ORB_SPEC.label} />
);

export const PixelToyBoneIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-5' }) => (
  <PixelGridIcon grid={PIXEL_TOY_BONE_SPEC.grid} palette={PIXEL_TOY_BONE_SPEC.palette} className={className} label={PIXEL_TOY_BONE_SPEC.label} />
);

// === CRISP PIXEL ROOM SCENERY SPRITES ===

const PIXEL_CLOUD_SPEC: FurniturePixelSpec = {
  label: 'Pixel Cloud',
  palette: {
    w: '#ffffff',
    l: '#f1f5f9',
    s: '#cbd5e1',
  },
  grid: [
    '......wwwwww........',
    '....wwwwwwwwww......',
    '..wwwwwwwwwwwwww....',
    '.wwwwwwwwwwwwwwwwl..',
    'wwwwwwwwwwwwwwwwllls',
    'llllllllllllllllssss',
    '.ssssssssssssssssss.',
  ],
};

const PIXEL_SUN_SPEC: FurniturePixelSpec = {
  label: 'Pixel Sun',
  palette: {
    w: '#fef9c3',
    y: '#fde047',
    o: '#fbbf24',
    a: '#f59e0b',
  },
  grid: [
    '......yy......',
    '..o..yyyy..o..',
    '...ooywwyoo...',
    '..oyywwwwyyo..',
    '.ooywwwwwwyoo.',
    '.yyywwwwwwyyy.',
    'yyyywwwwwwyyyy',
    'yyyywwwwwwyyyy',
    '.yyywwwwwwyyy.',
    '.ooyywwwwyyoo.',
    '..oyyyyyyyyo..',
    '...ooyyyyoo...',
    '..o..oooo..o..',
    '......oo......',
  ],
};

const PIXEL_MOON_SPEC: FurniturePixelSpec = {
  label: 'Pixel Crescent Moon',
  palette: {
    w: '#fef9c3',
    y: '#fde68a',
    a: '#eab308',
  },
  grid: [
    '....yyyy....',
    '..yywwww....',
    '.ywwww......',
    'ywwww.......',
    'ywww........',
    'ywww........',
    'ywwww.......',
    '.ywwwwy.....',
    '..yywwwyy...',
    '....yyyyy...',
  ],
};

const PIXEL_PALM_DAY_SPEC: FurniturePixelSpec = {
  label: 'Pixel Palm Tree',
  palette: {
    k: '#142616',
    g: '#22c55e',
    l: '#4ade80',
    d: '#15803d',
    x: '#166534',
    t: '#92400e',
    b: '#78350f',
    s: '#451a03',
    c: '#57280a',
  },
  grid: [
    '....kkkk....kkkk....',
    '..kkllllk..kllllkk..',
    '.klggggglkklggggglk.',
    'kkggddddgkkgddddggkk',
    'kddxxkkggccggkkxxddk',
    '.kkk..kddccddk..kkk.',
    '.....kddksskddk.....',
    '.....kkk.ktbk.......',
    '........kttbk.......',
    '........kttbk.......',
    '.......kttbkk.......',
    '.......kttbk........',
    '......kttbkk........',
    '......kttbk.........',
    '.....kttbkk.........',
    '.....kttbk..........',
    '....kttbkk..........',
    '....kttbk...........',
    '...kttbkk...........',
    '...ksssk............',
  ],
};

const PIXEL_PALM_NIGHT_SPEC: FurniturePixelSpec = {
  label: 'Pixel Night Palm',
  palette: {
    k: '#090d16',
    g: '#1e293b',
    l: '#334155',
    d: '#0f172a',
    x: '#090d16',
    t: '#1e293b',
    b: '#0f172a',
    s: '#090d16',
    c: '#0f172a',
  },
  grid: PIXEL_PALM_DAY_SPEC.grid,
};

const PIXEL_PEAKS_DAY_SPEC: FurniturePixelSpec = {
  label: 'Pixel Island Peaks',
  palette: {
    k: '#064e3b',
    t: '#0f766e',
    g: '#15803d',
    l: '#22c55e',
    h: '#34d399',
    s: '#d1fae5',
  },
  grid: [
    '.....................ss.................................',
    '....................shhs................................',
    '...................sghhhs...............................',
    '........tt........sgghhhhs.............tt...............',
    '.......thht......sggghhhhhs...........thht..............',
    '......tthhht....sgggghhhhhhs.........tthhht.............',
    '.....ttthhhht..sggggghhhhhhhs.......ttthhhht............',
    '....tttthhhhhtsgggggghhhhhhhhs.....tttthhhhht...........',
    '...ttttthhhhhgggggggghhhhhhhhhs...ttttthhhhhht..........',
    '..tttttthhhhhgggggggghhhhhhhhhhs.tttttthhhhhhht.........',
    '.ttttttthhhhhgggggggghhhhhhhhhhhttttttthhhhhhhht........',
    'kkkkkkkgggggggggggggghhhhhhhhhhhttttttthhhhhhhhhtkkkkkkk',
  ],
};

const PIXEL_PEAKS_NIGHT_SPEC: FurniturePixelSpec = {
  label: 'Pixel Night Peaks',
  palette: {
    k: '#090d16',
    t: '#1e1b4b',
    g: '#0f172a',
    l: '#1e293b',
    h: '#312e81',
    s: '#6366f1',
  },
  grid: PIXEL_PEAKS_DAY_SPEC.grid,
};

const PIXEL_CRADLE_BLUE_SPEC: FurniturePixelSpec = {
  label: 'Pixel Digi-Egg Cradle',
  palette: {
    k: '#1e293b',
    w: '#ffffff',
    c: '#bae6fd',
    p: '#f472b6',
    y: '#fde68a',
    o: '#d97706',
  },
  grid: [
    '....kkkk....',
    '..kkwwwwkk..',
    '.kwwwccwwwk.',
    '.kwwppccwwk.',
    '.kwwppcccwk.',
    '.kcccccccwk.',
    'kkyyyyyyyykk',
    'koyyyyyyyyok',
    '.koooooooook',
    '..kkkkkkkkk.',
  ],
};

const PIXEL_CRADLE_PINK_SPEC: FurniturePixelSpec = {
  label: 'Pixel Pastel Egg Cradle',
  palette: {
    k: '#1e293b',
    w: '#fff1f2',
    c: '#fbcfe8',
    p: '#34d399',
    y: '#e9d5ff',
    o: '#9333ea',
  },
  grid: PIXEL_CRADLE_BLUE_SPEC.grid,
};

const PIXEL_TORCH_SPEC: FurniturePixelSpec = {
  label: 'Pixel Wall Torch',
  palette: {
    k: '#1c1917',
    w: '#fef08a',
    y: '#facc15',
    o: '#f97316',
    r: '#ef4444',
    i: '#94a3b8',
    g: '#475569',
  },
  grid: [
    '...ww...',
    '..wyyw..',
    '.wyooyw.',
    '.yooroy.',
    '.krrrrk.',
    '..kggk..',
    '..kiik..',
    '..kggk..',
    '..kggk..',
    '...kk...',
  ],
};

export const PixelCloud: React.FC<{ className?: string }> = ({ className = 'w-16 h-6' }) => (
  <PixelGridIcon grid={PIXEL_CLOUD_SPEC.grid} palette={PIXEL_CLOUD_SPEC.palette} className={className} />
);

export const PixelSun: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <PixelGridIcon grid={PIXEL_SUN_SPEC.grid} palette={PIXEL_SUN_SPEC.palette} className={className} />
);

export const PixelMoon: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <PixelGridIcon grid={PIXEL_MOON_SPEC.grid} palette={PIXEL_MOON_SPEC.palette} className={className} />
);

export const PixelPalmTree: React.FC<{ silhouette?: boolean; flipped?: boolean; className?: string }> = ({
  silhouette = false,
  flipped = false,
  className = 'w-20 h-20',
}) => {
  const spec = silhouette ? PIXEL_PALM_NIGHT_SPEC : PIXEL_PALM_DAY_SPEC;
  return (
    <span className={`inline-block ${flipped ? '-scale-x-100' : ''}`}>
      <PixelGridIcon grid={spec.grid} palette={spec.palette} className={className} />
    </span>
  );
};

export const PixelIslandPeaks: React.FC<{ dark?: boolean; className?: string }> = ({
  dark = false,
  className = 'w-full h-14',
}) => {
  const spec = dark ? PIXEL_PEAKS_NIGHT_SPEC : PIXEL_PEAKS_DAY_SPEC;
  return <PixelGridIcon grid={spec.grid} palette={spec.palette} className={className} />;
};

export const PixelCradleEgg: React.FC<{ variant?: 'blue' | 'pink'; className?: string }> = ({
  variant = 'blue',
  className = 'w-8 h-7',
}) => {
  const spec = variant === 'pink' ? PIXEL_CRADLE_PINK_SPEC : PIXEL_CRADLE_BLUE_SPEC;
  return <PixelGridIcon grid={spec.grid} palette={spec.palette} className={className} />;
};

export const PixelTorchSconce: React.FC<{ className?: string }> = ({ className = 'w-5 h-7' }) => (
  <PixelGridIcon grid={PIXEL_TORCH_SPEC.grid} palette={PIXEL_TORCH_SPEC.palette} className={className} />
);

