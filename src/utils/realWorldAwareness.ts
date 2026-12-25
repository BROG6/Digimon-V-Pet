import { PetState, TamerBondProfile } from '../types/digimon';

export type PartnerPersonalityId =
  | 'loyal'
  | 'feisty'
  | 'shy'
  | 'goofy'
  | 'stoic'
  | 'cheerful';

export type TrustTierId = 'best_friend' | 'friendly' | 'wary' | 'distant';

export interface PartnerPersonalitySpec {
  id: PartnerPersonalityId;
  label: string;
  emoji: string;
  shortTrait: string;
  description: string;
}

export interface PartnerTrustProfile {
  tier: TrustTierId;
  label: string;
  emoji: string;
  accentClass: string;
  trainingMult: number;
  obediencePct: number;
  disobeyChance: number;
  bestFriendBonusDmgMult: number;
  hint: string;
}

export interface HolidayInfo {
  id: string;
  name: string;
  emoji: string;
  lines: string[];
}

export interface TrainingBonusSummary {
  isBirthday: boolean;
  birthdayMult: number;
  trust: PartnerTrustProfile;
  combinedMult: number;
  summaryTag: string | null;
}

export interface BattleObedienceResult {
  obeyed: boolean;
  bonusDmgMult: number;
  bestFriendTriggered?: boolean;
  popupText?: string;
  logText?: string;
}

export const PARTNER_PERSONALITY_SPECS: Record<PartnerPersonalityId, PartnerPersonalitySpec> = {
  loyal: {
    id: 'loyal',
    label: 'Loyal',
    emoji: '🛡️',
    shortTrait: 'Devoted & brave',
    description: 'Fiercely faithful and protective. Always wants to make you proud.',
  },
  feisty: {
    id: 'feisty',
    label: 'Feisty',
    emoji: '🔥',
    shortTrait: 'Bold & stubborn',
    description: 'Passionate competitor with a spark. Respects a Tamer who earns it.',
  },
  shy: {
    id: 'shy',
    label: 'Shy',
    emoji: '🌙',
    shortTrait: 'Gentle & sensitive',
    description: 'Quiet, observant heart that opens up deeply when treated kindly.',
  },
  goofy: {
    id: 'goofy',
    label: 'Goofy',
    emoji: '🎈',
    shortTrait: 'Playful prankster',
    description: 'Cracks jokes and gets distracted easily unless you keep them smiling.',
  },
  stoic: {
    id: 'stoic',
    label: 'Stoic',
    emoji: '⚔️',
    shortTrait: 'Calm & disciplined',
    description: 'Composed and perceptive. Values consistency, rest, and steady care.',
  },
  cheerful: {
    id: 'cheerful',
    label: 'Cheerful',
    emoji: '🌟',
    shortTrait: 'Bright & affectionate',
    description: 'Pure optimism and energy. Celebrates every small win with you.',
  },
};

const PERSONALITY_IDS: PartnerPersonalityId[] = [
  'loyal',
  'feisty',
  'shy',
  'goofy',
  'stoic',
  'cheerful',
];

const SPECIES_PERSONALITY_DEFAULTS: Record<string, PartnerPersonalityId> = {
  agumon: 'loyal',
  gabumon: 'shy',
  patamon: 'cheerful',
  palmon: 'feisty',
  tentomon: 'stoic',
  gomamon: 'goofy',
  biyomon: 'cheerful',
  gatomon: 'stoic',
  veemon: 'feisty',
  terriermon: 'goofy',
  guilmon: 'loyal',
  renamon: 'stoic',
  impmon: 'feisty',
  wormmon: 'shy',
  lopmon: 'shy',
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function resolvePartnerPersonality(input: {
  speciesId?: string;
  eggId?: string;
  nickname?: string;
  birthTimestamp?: number;
  tamerProfile?: TamerBondProfile;
}): PartnerPersonalitySpec {
  const saved = input.tamerProfile?.personalityArchetype;
  if (saved && PARTNER_PERSONALITY_SPECS[saved]) {
    return PARTNER_PERSONALITY_SPECS[saved];
  }
  const sp = (input.speciesId || '').toLowerCase();
  const baseKey = sp.split('-')[0];
  if (SPECIES_PERSONALITY_DEFAULTS[sp]) {
    return PARTNER_PERSONALITY_SPECS[SPECIES_PERSONALITY_DEFAULTS[sp]];
  }
  if (SPECIES_PERSONALITY_DEFAULTS[baseKey]) {
    return PARTNER_PERSONALITY_SPECS[SPECIES_PERSONALITY_DEFAULTS[baseKey]];
  }
  const seed = hashSeed(`${input.eggId || 'egg'}-${input.nickname || ''}-${sp}-${input.birthTimestamp || 0}`);
  const id = PERSONALITY_IDS[seed % PERSONALITY_IDS.length];
  return PARTNER_PERSONALITY_SPECS[id];
}

// ---------------------------------------------------------------------------
// Birthday Helpers
// ---------------------------------------------------------------------------

export function parseBirthdayParts(birthday?: string): { month: number; day: number } | null {
  if (!birthday) return null;
  const clean = birthday.trim();
  // Accept YYYY-MM-DD or MM-DD
  let m = clean.match(/^\d{4}-(\d{2})-(\d{2})$/);
  if (!m) {
    m = clean.match(/^(\d{2})-(\d{2})$/);
  }
  if (!m) return null;
  const month = Number(m[1]);
  const day = Number(m[2]);
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  if (!Number.isInteger(day) || day < 1 || day > 31) return null;
  return { month, day };
}

export function isTamerBirthdayToday(birthday?: string, date: Date = new Date()): boolean {
  const parts = parseBirthdayParts(birthday);
  if (!parts) return false;
  const curMonth = date.getMonth() + 1;
  const curDay = date.getDate();
  if (parts.month === curMonth && parts.day === curDay) return true;
  // Celebrate Feb 29 birthdays on Feb 28 in non-leap years
  const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  if (parts.month === 2 && parts.day === 29 && !isLeap(date.getFullYear())) {
    return curMonth === 2 && curDay === 28;
  }
  return false;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatBirthdayLabel(birthday?: string): string {
  const parts = parseBirthdayParts(birthday);
  if (!parts) return 'Not set';
  return `${MONTH_NAMES[parts.month - 1]} ${parts.day}`;
}

export function getDaysUntilBirthday(birthday?: string, date: Date = new Date()): number | null {
  const parts = parseBirthdayParts(birthday);
  if (!parts) return null;
  if (isTamerBirthdayToday(birthday, date)) return 0;
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  let next = new Date(date.getFullYear(), parts.month - 1, parts.day);
  if (next.getTime() < today.getTime()) {
    next = new Date(date.getFullYear() + 1, parts.month - 1, parts.day);
  }
  return Math.round((next.getTime() - today.getTime()) / 86_400_000);
}

// ---------------------------------------------------------------------------
// Real-World Holiday & Day-of-Week Awareness
// ---------------------------------------------------------------------------

export function getActiveHolidayInfo(date: Date = new Date()): HolidayInfo | null {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const key = `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  switch (key) {
    case '01-01':
      return {
        id: 'new_years_day',
        name: "New Year's Day",
        emoji: '🎆',
        lines: [
          "Happy New Year, Tamer!! Ready to make this year our strongest yet? 🎆",
          "New year, fresh energy, same unbeatable team! Happy New Year! ✨",
        ],
      };
    case '02-14':
      return {
        id: 'valentines',
        name: "Valentine's Day",
        emoji: '💖',
        lines: [
          "Happy Valentine's Day, Tamer! You're my #1 partner in every world! 💖",
          "Sending digital chocolates and maximum friendship points today! 🍫✨",
        ],
      };
    case '03-17':
      return {
        id: 'st_patricks',
        name: "St. Patrick's Day",
        emoji: '🍀',
        lines: [
          "Feeling lucky today—must be all those clovers... and having you as my Tamer! 🍀",
        ],
      };
    case '04-01':
      return {
        id: 'april_fools',
        name: "April Fools' Day",
        emoji: '😜',
        lines: [
          "Tamer! A wild Machinedramon is right behind you! ...Just kidding, April Fools'! 😜",
          "Don't trust any shady vending machines today—it's April Fools'! 🎭",
        ],
      };
    case '04-22':
      return {
        id: 'earth_day',
        name: 'Earth Day',
        emoji: '🌍',
        lines: [
          "Happy Earth Day, Tamer! File Island and your world both deserve good care! 🌍🌿",
        ],
      };
    case '10-31':
      return {
        id: 'halloween',
        name: 'Halloween',
        emoji: '🎃',
        lines: [
          "Happy Halloween, Tamer! Any spooky Bakemon hiding in the dark tonight? 🎃👻",
          "Trick or treat! ...Okay, mostly treat. Got any Sirloin? 🎃🍖",
        ],
      };
    case '12-24':
      return {
        id: 'christmas_eve',
        name: 'Christmas Eve',
        emoji: '🎄',
        lines: [
          "It's Christmas Eve, Tamer! Stay cozy—maybe leave a snack out for Santa-mon! 🎄✨",
          "Sparkling lights everywhere for Christmas Eve... glad I get to spend it with you! 🎁",
        ],
      };
    case '12-25':
      return {
        id: 'christmas',
        name: 'Christmas',
        emoji: '🎅',
        lines: [
          "Merry Christmas, Tamer!! Having you as my partner is the best gift I could ask for! 🎄🎁",
          "Merry Christmas! Hope your day is warm, happy, and full of awesome food! 🎅✨",
        ],
      };
    case '12-26':
      return {
        id: 'boxing_day',
        name: 'Boxing Day',
        emoji: '🎁',
        lines: [
          "Relaxed post-Christmas vibes today! Perfect day to chill together, Tamer! 🎁☕",
        ],
      };
    case '12-31':
      return {
        id: 'new_years_eve',
        name: "New Year's Eve",
        emoji: '🥂',
        lines: [
          "Last day of the year, Tamer! Thanks for every battle, meal, and adventure together! 🎆",
          "Almost time to count down to the new year! Staying right here with you! ⏳✨",
        ],
      };
    default:
      return null;
  }
}

const DAY_OF_WEEK_LINES: string[][] = [
  // Sunday (0)
  [
    "Easy Sunday vibes today, Tamer. Good day to rest up and recharge! ☀️",
    "Sundays feel so peaceful... glad we're hanging out together! 🛋️",
  ],
  // Monday (1)
  [
    "Monday again! Shake off the sleepies—we've got this week handled, Tamer! 💪",
    "Fresh Monday start! Let's take it one step at a time together! 🌅",
  ],
  // Tuesday (2)
  [
    "Tuesday grind! Little bit of focus today goes a long way! ⚡",
    "How's your Tuesday going, Tamer? I'm ready for a drill whenever you are! 🥊",
  ],
  // Wednesday (3)
  [
    "Midweek Wednesday already! We're halfway through the week! ✨",
    "Happy Wednesday, Tamer! Keep pushing—the weekend isn't far off! 🌟",
  ],
  // Thursday (4)
  [
    "Thursday energy! One more push and Friday's right around the corner! 🔥",
    "Hope your Thursday treats you kindly, Tamer! I'm cheering for you! 🤝",
  ],
  // Friday (5)
  [
    "It's FRIDAY, Tamer!! Weekend energy is officially unlocked! 🎉",
    "Finally Friday! Celebrate surviving the week—maybe grab a great snack! 🍖🎉",
  ],
  // Saturday (6)
  [
    "Saturday!! No rushing today—just adventures and good vibes! 🕹️✨",
    "Happy Saturday, Tamer! Wanna train hard or just relax together? 😎",
  ],
];

export function getDayOfWeekName(date: Date = new Date()): string {
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][date.getDay()];
}

export function pickDayOfWeekLine(date: Date = new Date()): string {
  const pool = DAY_OF_WEEK_LINES[date.getDay()] || DAY_OF_WEEK_LINES[0];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickBirthdayLine(playerName?: string, personality?: PartnerPersonalityId): string {
  const name = playerName?.trim() || 'Tamer';
  const map: Record<PartnerPersonalityId, string[]> = {
    loyal: [
      `HAPPY BIRTHDAY, ${name}!! You're my hero and best friend—I'll train extra hard for you today! 🎂🔥`,
      `Happy Birthday, ${name}! I pledge to give 200% in every drill and battle for you today! 🛡️🎉`,
    ],
    feisty: [
      `Hey! HAPPY BIRTHDAY, ${name}! Today's all about you, so I'm crushing every training record! 🎂⚡`,
    ],
    shy: [
      `Um... Happy Birthday, ${name}... I'm really glad we ended up as partners. Have the sweetest day! 🎂💙`,
    ],
    goofy: [
      `WHOA, HAPPY BIRTHDAY ${name}!! Save me a massive slice of cake—and watch me train like a rocket! 🎂🎈`,
    ],
    stoic: [
      `Happy Birthday, ${name}. Another year stronger. Today, I will push my training further than usual in your honor. 🎂✨`,
    ],
    cheerful: [
      `YAY!! HAPPY BIRTHDAY, ${name}!! Confetti everywhere! Let's celebrate with bonus training gains today! 🎂🥳`,
    ],
  };
  const list = map[personality || 'loyal'] || map.loyal;
  return list[Math.floor(Math.random() * list.length)];
}

// ---------------------------------------------------------------------------
// Trust / Relationship Tier & Gameplay Impact
// ---------------------------------------------------------------------------

export function getPartnerTrustProfile(state: {
  happiness?: number;
  hunger?: number;
  careMistakes?: number;
  discipline?: number;
  tamerProfile?: TamerBondProfile;
}): PartnerTrustProfile {
  const happiness = state.happiness ?? 70;
  const hunger = state.hunger ?? 70;
  const careMistakes = state.careMistakes ?? 0;
  const bondScore = Math.max(0, state.tamerProfile?.bondScore ?? 0);

  if (happiness < 22 || (careMistakes >= 6 && happiness < 45 && bondScore < 60)) {
    return {
      tier: 'distant',
      label: 'Distant',
      emoji: '💢',
      accentClass: 'bg-rose-950/75 border-rose-500/50 text-rose-200',
      trainingMult: 0.7,
      obediencePct: 70,
      disobeyChance: 0.3,
      bestFriendBonusDmgMult: 1.0,
      hint: 'Upset from poor care or neglect. Feed, rest, talk & praise to rebuild trust.',
    };
  }

  if (happiness < 40 || hunger < 20 || (careMistakes >= 4 && bondScore < 45)) {
    return {
      tier: 'wary',
      label: 'Wary',
      emoji: '😒',
      accentClass: 'bg-amber-950/70 border-amber-500/45 text-amber-200',
      trainingMult: 0.85,
      obediencePct: 84,
      disobeyChance: 0.16,
      bestFriendBonusDmgMult: 1.0,
      hint: 'Feeling neglected or grumpy. Might hesitate in battle and hold back in training.',
    };
  }

  if ((bondScore >= 55 && happiness >= 65 && careMistakes <= 3) || (bondScore >= 120 && happiness >= 55)) {
    return {
      tier: 'best_friend',
      label: 'Best Friend',
      emoji: '💖',
      accentClass: 'bg-emerald-950/70 border-emerald-400/50 text-emerald-200',
      trainingMult: 1.2,
      obediencePct: 100,
      disobeyChance: 0,
      bestFriendBonusDmgMult: 1.1,
      hint: 'Deeply trusts you! +20% Training gains, 100% obedience & +10% battle resolve!',
    };
  }

  return {
    tier: 'friendly',
    label: 'Friendly',
    emoji: '🤝',
    accentClass: 'bg-sky-950/70 border-sky-500/40 text-sky-200',
    trainingMult: 1.0,
    obediencePct: 100,
    disobeyChance: 0,
    bestFriendBonusDmgMult: 1.0,
    hint: 'Likes hanging out with you. Keep building Bond & Happiness to reach Best Friend!',
  };
}

export function getTrainingBonusSummary(
  pet: PetState,
  date: Date = new Date()
): TrainingBonusSummary {
  const isBirthday = isTamerBirthdayToday(pet.tamerProfile?.tamerBirthday, date);
  const birthdayMult = isBirthday ? 1.35 : 1.0;
  const trust = getPartnerTrustProfile(pet);
  const combinedMult = Math.round(birthdayMult * trust.trainingMult * 100) / 100;

  const parts: string[] = [];
  if (isBirthday) parts.push('🎂 Birthday +35%');
  if (trust.tier === 'best_friend') parts.push('💖 Best Friend +20%');
  if (trust.tier === 'wary') parts.push('😒 Wary -15%');
  if (trust.tier === 'distant') parts.push('💢 Distant -30%');

  return {
    isBirthday,
    birthdayMult,
    trust,
    combinedMult,
    summaryTag: parts.length > 0 ? parts.join(' · ') : null,
  };
}

const DISOBEY_LINES: Record<PartnerPersonalityId, { log: (n: string) => string; popup: string }[]> = {
  loyal: [
    { log: (n) => `${n} hesitated and looked away... they're feeling hurt by how they've been treated.`, popup: 'HESITATED!' },
    { log: (n) => `${n} lowered their guard instead of listening... rebuild their trust!`, popup: 'DISTRUST!' },
  ],
  feisty: [
    { log: (n) => `${n} crossed their arms and ignored the order! "Treat me better first!"`, popup: 'REFUSED!' },
    { log: (n) => `${n} glared back and refused to attack!`, popup: 'DEFIANT!' },
  ],
  shy: [
    { log: (n) => `${n} curled up nervously and couldn't follow the command...`, popup: 'SCARED!' },
    { log: (n) => `${n} trembled and backed down from the order...`, popup: 'HESITATED!' },
  ],
  goofy: [
    { log: (n) => `${n} loafed around making silly faces instead of attacking!`, popup: 'LOAFING!' },
    { log: (n) => `${n} chased a floating pixel and completely ignored you!`, popup: 'DISTRACTED!' },
  ],
  stoic: [
    { log: (n) => `${n} stood motionless. "Trust must be earned before I follow."`, popup: 'IGNORED!' },
    { log: (n) => `${n} deliberately held back their strike.`, popup: 'HELD BACK!' },
  ],
  cheerful: [
    { log: (n) => `${n} pouted and turned away! "I'm not in the mood right now..."`, popup: 'POUTING!' },
    { log: (n) => `${n} yawned and sat down instead of obeying!`, popup: 'LAZY TURN!' },
  ],
};

export function rollBattleObedience(
  pet: PetState,
  partnerName: string
): BattleObedienceResult {
  const trust = getPartnerTrustProfile(pet);
  const personality = resolvePartnerPersonality({
    speciesId: pet.currentSpeciesId,
    eggId: pet.eggId,
    nickname: pet.nickname,
    birthTimestamp: pet.birthTimestamp,
    tamerProfile: pet.tamerProfile,
  });

  if (trust.disobeyChance > 0 && Math.random() < trust.disobeyChance) {
    const pool = DISOBEY_LINES[personality.id] || DISOBEY_LINES.loyal;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    return {
      obeyed: false,
      bonusDmgMult: 1.0,
      popupText: picked.popup,
      logText: picked.log(partnerName),
    };
  }

  if (trust.tier === 'best_friend') {
    const triggerSparkle = Math.random() < 0.28;
    return {
      obeyed: true,
      bonusDmgMult: trust.bestFriendBonusDmgMult,
      bestFriendTriggered: triggerSparkle,
      popupText: triggerSparkle ? 'BEST FRIEND +10%!' : undefined,
      logText: triggerSparkle
        ? `${partnerName} gives it everything for their best friend! (+10% Resolve!)`
        : undefined,
    };
  }

  return { obeyed: true, bonusDmgMult: 1.0 };
}

export function pickDiscontentQuote(params: {
  playerName?: string;
  personality: PartnerPersonalityId;
  tier: TrustTierId;
}): string {
  const name = params.playerName?.trim() || 'Tamer';
  if (params.tier === 'distant') {
    const map: Record<PartnerPersonalityId, string> = {
      loyal: `I try to stay loyal, ${name}... but it really hurts when you ignore me.`,
      feisty: `Don't expect me to jump when you snap your fingers, ${name}. Treat me like a real partner!`,
      shy: `Oh... it's you, ${name}. I'm just gonna stay quiet over here for a bit...`,
      goofy: `Usually I'd crack a joke, ${name}, but even I'm bummed out right now...`,
      stoic: `Our bond is fragile right now, ${name}. Actions matter more than words.`,
      cheerful: `I hate feeling sad like this, ${name}... could we spend some real care time together?`,
    };
    return map[params.personality] || map.loyal;
  }
  const map: Record<PartnerPersonalityId, string> = {
    loyal: `Feeling a little left out lately, ${name}... could use some food or a kind word.`,
    feisty: `Hmph. I'm not giving 100% until you step up your care game, ${name}.`,
    shy: `Um, ${name}... I'm feeling a bit lonely. Are we still friends?`,
    goofy: `Hey ${name}, remember me? A snack and a pat would really brighten my mood!`,
    stoic: `Focus is slipping. Let's get back to proper care routines, ${name}.`,
    cheerful: `Missing our fun hangouts, ${name}! Let's cheer back up together?`,
  };
  return map[params.personality] || map.loyal;
}
