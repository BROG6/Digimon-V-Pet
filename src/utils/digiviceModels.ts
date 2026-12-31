export type DigiviceModelId =
  | 'brick'
  | 'pendulum'
  | 'adventure-1999'
  | 'd3'
  | 'd-power';

export type DigiviceMenuStyle =
  | 'matrix-8'
  | 'pendulum-dials'
  | 'banner-scroll'
  | 'list-strip'
  | 'carousel-wheel';

export interface DigiviceScreenLayout {
  centerX: number;
  centerY: number;
  /** Native logical LCD width before scaling (adapts real screen aspect ratio) */
  logicalWidth: number;
  /** Native logical LCD height before scaling */
  logicalHeight: number;
  /** Scale factor to fit precisely into the hardware shell cutout */
  scale: number;
  /** Rounded corner class for the LCD aperture */
  roundedClass: string;
}

export interface DigiviceModelSpec {
  id: DigiviceModelId;
  name: string;
  shortName: string;
  era: string;
  description: string;
  baseWidth: number;
  baseHeight: number;
  menuStyle: DigiviceMenuStyle;
  menuLabel: string;
  screenLayout?: DigiviceScreenLayout;
}

export interface DigiviceModelColorway {
  id: string;
  modelId: Exclude<DigiviceModelId, 'brick'>;
  name: string;
  shortName: string;
  shellTop: string;
  shellMid: string;
  shellBottom: string;
  shellBorder: string;
  accentHex: string;
  accentDark: string;
  accentLight: string;
  btnTop: string;
  btnBottom: string;
  btnBorder: string;
  btnShadow: string;
  previewPrimary: string;
  previewSecondary: string;
  translucent?: boolean;
  ledHex?: string;
}

export const DIGIVICE_MODEL_SPECS: DigiviceModelSpec[] = [
  {
    id: 'brick',
    name: 'Digital Monster Brick',
    shortName: 'Brick',
    era: '1997',
    description: 'Classic rectangular cracked-brick V-Pet with steel cage.',
    baseWidth: 400,
    baseHeight: 256,
    menuStyle: 'matrix-8',
    menuLabel: '8-Icon Grid',
  },
  {
    id: 'pendulum',
    name: 'Digimon Pendulum',
    shortName: 'Pendulum',
    era: '1998',
    description: 'Chamfered shell, stepped bezel, circular dial icons & shake sensor.',
    baseWidth: 404,
    baseHeight: 260,
    menuStyle: 'pendulum-dials',
    menuLabel: 'Dial Medallions',
    screenLayout: {
      centerX: 132,
      centerY: 130,
      logicalWidth: 184,
      logicalHeight: 180,
      scale: 0.9,
      roundedClass: 'rounded-[10px]',
    },
  },
  {
    id: 'adventure-1999',
    name: 'Digivice (Original)',
    shortName: '1999',
    era: '1999',
    description: 'Compass shell with Digi-Code ring & pedometer banner menu.',
    baseWidth: 396,
    baseHeight: 304,
    menuStyle: 'banner-scroll',
    menuLabel: 'Scroll Banner',
    screenLayout: {
      centerX: 198,
      centerY: 156,
      logicalWidth: 194,
      logicalHeight: 164,
      scale: 0.67,
      roundedClass: 'rounded-[8px]',
    },
  },
  {
    id: 'd3',
    name: 'D-3 (Link System)',
    shortName: 'D-3',
    era: '2000',
    description: 'Tapered grip shell with pointed chin, crescent visor & list menu.',
    baseWidth: 360,
    baseHeight: 400,
    menuStyle: 'list-strip',
    menuLabel: 'List Menu',
    screenLayout: {
      centerX: 147,
      centerY: 136,
      logicalWidth: 192,
      logicalHeight: 164,
      scale: 0.6,
      roundedClass: 'rounded-[5px]',
    },
  },
  {
    id: 'd-power',
    name: 'D-Power / D-Ark',
    shortName: 'D-Power',
    era: '2001',
    description: 'Squared-wing silver shell, carabiner strap, ring bezel & carousel wheel.',
    baseWidth: 340,
    baseHeight: 420,
    menuStyle: 'carousel-wheel',
    menuLabel: 'Wheel Carousel',
    screenLayout: {
      centerX: 170,
      centerY: 224,
      logicalWidth: 184,
      logicalHeight: 150,
      scale: 0.58,
      roundedClass: 'rounded-[6px]',
    },
  },
];

export const PENDULUM_COLORWAYS: DigiviceModelColorway[] = [
  {
    id: 'pen-deep-savers-orange',
    modelId: 'pendulum',
    name: 'Deep Savers Blue & Orange',
    shortName: 'Blue/Orange',
    shellTop: '#2563eb',
    shellMid: '#1d4ed8',
    shellBottom: '#1e3a8a',
    shellBorder: '#0f172a',
    accentHex: '#f97316',
    accentDark: '#c2410c',
    accentLight: '#fb923c',
    btnTop: '#fb923c',
    btnBottom: '#ea580c',
    btnBorder: '#0f172a',
    btnShadow: '#7c2d12',
    previewPrimary: '#1d4ed8',
    previewSecondary: '#f97316',
  },
  {
    id: 'pen-nature-spirits',
    modelId: 'pendulum',
    name: 'Nature Spirits Silver & Green',
    shortName: 'Ver.1 Silver',
    shellTop: '#f1f5f9',
    shellMid: '#cbd5e1',
    shellBottom: '#94a3b8',
    shellBorder: '#334155',
    accentHex: '#15803d',
    accentDark: '#14532d',
    accentLight: '#4ade80',
    btnTop: '#22c55e',
    btnBottom: '#15803d',
    btnBorder: '#052e16',
    btnShadow: '#14532d',
    previewPrimary: '#cbd5e1',
    previewSecondary: '#15803d',
  },
  {
    id: 'pen-deep-savers-black',
    modelId: 'pendulum',
    name: 'Deep Savers Metallic Blue',
    shortName: 'Ver.2 Blue',
    shellTop: '#38bdf8',
    shellMid: '#0369a1',
    shellBottom: '#0c4a6e',
    shellBorder: '#082f49',
    accentHex: '#1e293b',
    accentDark: '#020617',
    accentLight: '#475569',
    btnTop: '#334155',
    btnBottom: '#0f172a',
    btnBorder: '#020617',
    btnShadow: '#000000',
    previewPrimary: '#0369a1',
    previewSecondary: '#1e293b',
  },
  {
    id: 'pen-nightmare-soldiers',
    modelId: 'pendulum',
    name: 'Nightmare Soldiers Red & Black',
    shortName: 'Ver.3 Red',
    shellTop: '#f87171',
    shellMid: '#dc2626',
    shellBottom: '#991b1b',
    shellBorder: '#450a0a',
    accentHex: '#18181b',
    accentDark: '#09090b',
    accentLight: '#3f3f46',
    btnTop: '#3f3f46',
    btnBottom: '#18181b',
    btnBorder: '#09090b',
    btnShadow: '#000000',
    previewPrimary: '#dc2626',
    previewSecondary: '#18181b',
  },
  {
    id: 'pen-wind-guardians',
    modelId: 'pendulum',
    name: 'Wind Guardians Green & Black',
    shortName: 'Ver.4 Green',
    shellTop: '#4ade80',
    shellMid: '#16a34a',
    shellBottom: '#166534',
    shellBorder: '#052e16',
    accentHex: '#1e293b',
    accentDark: '#020617',
    accentLight: '#475569',
    btnTop: '#334155',
    btnBottom: '#0f172a',
    btnBorder: '#020617',
    btnShadow: '#000000',
    previewPrimary: '#16a34a',
    previewSecondary: '#1e293b',
  },
  {
    id: 'pen-metal-empire',
    modelId: 'pendulum',
    name: 'Metal Empire Black & Red',
    shortName: 'Ver.5 Black',
    shellTop: '#52525b',
    shellMid: '#27272a',
    shellBottom: '#09090b',
    shellBorder: '#020617',
    accentHex: '#dc2626',
    accentDark: '#7f1d1d',
    accentLight: '#f87171',
    btnTop: '#ef4444',
    btnBottom: '#b91c1c',
    btnBorder: '#450a0a',
    btnShadow: '#450a0a',
    previewPrimary: '#27272a',
    previewSecondary: '#dc2626',
  },
  {
    id: 'pen-virus-busters',
    modelId: 'pendulum',
    name: 'Virus Busters White & Gold',
    shortName: 'Ver.0 Gold',
    shellTop: '#ffffff',
    shellMid: '#f1f5f9',
    shellBottom: '#cbd5e1',
    shellBorder: '#64748b',
    accentHex: '#d97706',
    accentDark: '#92400e',
    accentLight: '#fcd34d',
    btnTop: '#fbbf24',
    btnBottom: '#d97706',
    btnBorder: '#78350f',
    btnShadow: '#78350f',
    previewPrimary: '#f8fafc',
    previewSecondary: '#d97706',
  },
  {
    id: 'pen-dukemon',
    modelId: 'pendulum',
    name: '20th Dukemon Crimson & Gold',
    shortName: 'Dukemon',
    shellTop: '#ef4444',
    shellMid: '#b91c1c',
    shellBottom: '#7f1d1d',
    shellBorder: '#450a0a',
    accentHex: '#eab308',
    accentDark: '#854d0e',
    accentLight: '#fef08a',
    btnTop: '#fde047',
    btnBottom: '#eab308',
    btnBorder: '#713f12',
    btnShadow: '#713f12',
    previewPrimary: '#b91c1c',
    previewSecondary: '#eab308',
  },
  {
    id: 'pen-beelzebumon',
    modelId: 'pendulum',
    name: '20th Beelzebumon Purple & Silver',
    shortName: 'Beelzebumon',
    shellTop: '#9333ea',
    shellMid: '#6b21a8',
    shellBottom: '#3b0764',
    shellBorder: '#1e1b4b',
    accentHex: '#cbd5e1',
    accentDark: '#475569',
    accentLight: '#f8fafc',
    btnTop: '#e2e8f0',
    btnBottom: '#94a3b8',
    btnBorder: '#1e293b',
    btnShadow: '#334155',
    previewPrimary: '#6b21a8',
    previewSecondary: '#cbd5e1',
  },
  {
    id: 'pen-20th-silver-blue',
    modelId: 'pendulum',
    name: '20th Original Silver & Blue',
    shortName: '20th Silver',
    shellTop: '#f8fafc',
    shellMid: '#cbd5e1',
    shellBottom: '#94a3b8',
    shellBorder: '#334155',
    accentHex: '#1d4ed8',
    accentDark: '#1e3a8a',
    accentLight: '#60a5fa',
    btnTop: '#3b82f6',
    btnBottom: '#1d4ed8',
    btnBorder: '#172554',
    btnShadow: '#1e3a8a',
    previewPrimary: '#cbd5e1',
    previewSecondary: '#1d4ed8',
  },
];

export const ADVENTURE_1999_COLORWAYS: DigiviceModelColorway[] = [
  {
    id: 'adv-orange',
    modelId: 'adventure-1999',
    name: 'Taichi Clear Orange',
    shortName: 'Taichi Orange',
    shellTop: '#fbbf24',
    shellMid: '#f59e0b',
    shellBottom: '#c2410c',
    shellBorder: '#7c2d12',
    accentHex: '#2563eb',
    accentDark: '#1e3a8a',
    accentLight: '#60a5fa',
    btnTop: '#3b82f6',
    btnBottom: '#1d4ed8',
    btnBorder: '#172554',
    btnShadow: '#1e3a8a',
    previewPrimary: '#f59e0b',
    previewSecondary: '#2563eb',
    translucent: true,
  },
  {
    id: 'adv-blue',
    modelId: 'adventure-1999',
    name: 'Yamato Clear Blue',
    shortName: 'Yamato Blue',
    shellTop: '#38bdf8',
    shellMid: '#2563eb',
    shellBottom: '#1e3a8a',
    shellBorder: '#172554',
    accentHex: '#f97316',
    accentDark: '#9a3412',
    accentLight: '#fdba74',
    btnTop: '#fb923c',
    btnBottom: '#ea580c',
    btnBorder: '#7c2d12',
    btnShadow: '#9a3412',
    previewPrimary: '#2563eb',
    previewSecondary: '#f97316',
    translucent: true,
  },
  {
    id: 'adv-grey',
    modelId: 'adventure-1999',
    name: 'Original Anime Grey',
    shortName: 'Anime Grey',
    shellTop: '#f1f5f9',
    shellMid: '#cbd5e1',
    shellBottom: '#94a3b8',
    shellBorder: '#475569',
    accentHex: '#1e293b',
    accentDark: '#0f172a',
    accentLight: '#64748b',
    btnTop: '#475569',
    btnBottom: '#1e293b',
    btnBorder: '#020617',
    btnShadow: '#0f172a',
    previewPrimary: '#cbd5e1',
    previewSecondary: '#334155',
    translucent: false,
  },
  {
    id: 'adv-red',
    modelId: 'adventure-1999',
    name: 'Sora Clear Red',
    shortName: 'Sora Red',
    shellTop: '#fb7185',
    shellMid: '#ef4444',
    shellBottom: '#b91c1c',
    shellBorder: '#7f1d1d',
    accentHex: '#facc15',
    accentDark: '#a16207',
    accentLight: '#fef08a',
    btnTop: '#fde047',
    btnBottom: '#eab308',
    btnBorder: '#713f12',
    btnShadow: '#854d0e',
    previewPrimary: '#ef4444',
    previewSecondary: '#facc15',
    translucent: true,
  },
  {
    id: 'adv-purple',
    modelId: 'adventure-1999',
    name: 'Koushiro Clear Purple',
    shortName: 'Koushiro Purple',
    shellTop: '#c084fc',
    shellMid: '#7c3aed',
    shellBottom: '#4c1d95',
    shellBorder: '#2e1065',
    accentHex: '#38bdf8',
    accentDark: '#0369a1',
    accentLight: '#bae6fd',
    btnTop: '#7dd3fc',
    btnBottom: '#0284c7',
    btnBorder: '#0c4a6e',
    btnShadow: '#075985',
    previewPrimary: '#7c3aed',
    previewSecondary: '#38bdf8',
    translucent: true,
  },
  {
    id: 'adv-green',
    modelId: 'adventure-1999',
    name: 'Mimi Clear Green',
    shortName: 'Mimi Green',
    shellTop: '#4ade80',
    shellMid: '#16a34a',
    shellBottom: '#166534',
    shellBorder: '#14532d',
    accentHex: '#f472b6',
    accentDark: '#be185d',
    accentLight: '#fbcfe8',
    btnTop: '#f9a8d4',
    btnBottom: '#ec4899',
    btnBorder: '#831843',
    btnShadow: '#9d174d',
    previewPrimary: '#16a34a',
    previewSecondary: '#f472b6',
    translucent: true,
  },
  {
    id: 'adv-smoke',
    modelId: 'adventure-1999',
    name: 'Joe Clear Smoke',
    shortName: 'Joe Smoke',
    shellTop: '#94a3b8',
    shellMid: '#475569',
    shellBottom: '#1e293b',
    shellBorder: '#0f172a',
    accentHex: '#38bdf8',
    accentDark: '#0284c7',
    accentLight: '#bae6fd',
    btnTop: '#38bdf8',
    btnBottom: '#0369a1',
    btnBorder: '#082f49',
    btnShadow: '#0c4a6e',
    previewPrimary: '#475569',
    previewSecondary: '#38bdf8',
    translucent: true,
  },
  {
    id: 'adv-yellow',
    modelId: 'adventure-1999',
    name: 'Takeru Amber Yellow',
    shortName: 'Takeru Yellow',
    shellTop: '#fef08a',
    shellMid: '#eab308',
    shellBottom: '#a16207',
    shellBorder: '#713f12',
    accentHex: '#22c55e',
    accentDark: '#15803d',
    accentLight: '#86efac',
    btnTop: '#4ade80',
    btnBottom: '#16a34a',
    btnBorder: '#14532d',
    btnShadow: '#166534',
    previewPrimary: '#eab308',
    previewSecondary: '#22c55e',
    translucent: true,
  },
  {
    id: 'adv-pink',
    modelId: 'adventure-1999',
    name: 'Hikari Clear Pink',
    shortName: 'Hikari Pink',
    shellTop: '#fbcfe8',
    shellMid: '#f472b6',
    shellBottom: '#be185d',
    shellBorder: '#831843',
    accentHex: '#f8fafc',
    accentDark: '#94a3b8',
    accentLight: '#ffffff',
    btnTop: '#f8fafc',
    btnBottom: '#cbd5e1',
    btnBorder: '#475569',
    btnShadow: '#64748b',
    previewPrimary: '#f472b6',
    previewSecondary: '#f8fafc',
    translucent: true,
  },
  {
    id: 'adv-black',
    modelId: 'adventure-1999',
    name: 'Clear Black (Ver.15th)',
    shortName: 'Clear Black',
    shellTop: '#3f3f46',
    shellMid: '#18181b',
    shellBottom: '#09090b',
    shellBorder: '#020617',
    accentHex: '#facc15',
    accentDark: '#a16207',
    accentLight: '#fef08a',
    btnTop: '#facc15',
    btnBottom: '#ca8a04',
    btnBorder: '#713f12',
    btnShadow: '#422006',
    previewPrimary: '#18181b',
    previewSecondary: '#facc15',
    translucent: true,
  },
];

export const D3_COLORWAYS: DigiviceModelColorway[] = [
  {
    id: 'd3-blue',
    modelId: 'd3',
    name: 'Daisuke Blue & White',
    shortName: 'Daisuke Blue',
    shellTop: '#faf9f5',
    shellMid: '#eceae2',
    shellBottom: '#cfccc2',
    shellBorder: '#9b978c',
    accentHex: '#1d7d9e',
    accentDark: '#12566e',
    accentLight: '#49a5c4',
    btnTop: '#3e3d3c',
    btnBottom: '#1c1c1e',
    btnBorder: '#09090b',
    btnShadow: '#050507',
    previewPrimary: '#eceae2',
    previewSecondary: '#1d7d9e',
  },
  {
    id: 'd3-black',
    modelId: 'd3',
    name: 'Ken Matte Black',
    shortName: 'Ken Black',
    shellTop: '#3f3f46',
    shellMid: '#18181b',
    shellBottom: '#09090b',
    shellBorder: '#020617',
    accentHex: '#27272a',
    accentDark: '#09090b',
    accentLight: '#52525b',
    btnTop: '#52525b',
    btnBottom: '#18181b',
    btnBorder: '#09090b',
    btnShadow: '#000000',
    previewPrimary: '#18181b',
    previewSecondary: '#16a34a',
  },
  {
    id: 'd3-green',
    modelId: 'd3',
    name: 'Takeru Green & White',
    shortName: 'Takeru Green',
    shellTop: '#ffffff',
    shellMid: '#f1f5f9',
    shellBottom: '#cbd5e1',
    shellBorder: '#94a3b8',
    accentHex: '#16a34a',
    accentDark: '#166534',
    accentLight: '#4ade80',
    btnTop: '#334155',
    btnBottom: '#0f172a',
    btnBorder: '#020617',
    btnShadow: '#020617',
    previewPrimary: '#f8fafc',
    previewSecondary: '#16a34a',
  },
  {
    id: 'd3-pink',
    modelId: 'd3',
    name: 'Hikari Pink & White',
    shortName: 'Hikari Pink',
    shellTop: '#ffffff',
    shellMid: '#f1f5f9',
    shellBottom: '#cbd5e1',
    shellBorder: '#94a3b8',
    accentHex: '#ec4899',
    accentDark: '#be185d',
    accentLight: '#f9a8d4',
    btnTop: '#334155',
    btnBottom: '#0f172a',
    btnBorder: '#020617',
    btnShadow: '#020617',
    previewPrimary: '#f8fafc',
    previewSecondary: '#ec4899',
  },
  {
    id: 'd3-red',
    modelId: 'd3',
    name: 'Miyako Red & White',
    shortName: 'Miyako Red',
    shellTop: '#ffffff',
    shellMid: '#f1f5f9',
    shellBottom: '#cbd5e1',
    shellBorder: '#94a3b8',
    accentHex: '#dc2626',
    accentDark: '#991b1b',
    accentLight: '#f87171',
    btnTop: '#334155',
    btnBottom: '#0f172a',
    btnBorder: '#020617',
    btnShadow: '#020617',
    previewPrimary: '#f8fafc',
    previewSecondary: '#dc2626',
  },
  {
    id: 'd3-yellow',
    modelId: 'd3',
    name: 'Iori Yellow & White',
    shortName: 'Iori Yellow',
    shellTop: '#ffffff',
    shellMid: '#f1f5f9',
    shellBottom: '#cbd5e1',
    shellBorder: '#94a3b8',
    accentHex: '#eab308',
    accentDark: '#a16207',
    accentLight: '#fef08a',
    btnTop: '#334155',
    btnBottom: '#0f172a',
    btnBorder: '#020617',
    btnShadow: '#020617',
    previewPrimary: '#f8fafc',
    previewSecondary: '#eab308',
  },
  {
    id: 'd3-paildramon',
    modelId: 'd3',
    name: 'Paildramon Clear Ice',
    shortName: 'Paildramon',
    shellTop: '#bae6fd',
    shellMid: '#0ea5e9',
    shellBottom: '#0369a1',
    shellBorder: '#0c4a6e',
    accentHex: '#1e293b',
    accentDark: '#020617',
    accentLight: '#475569',
    btnTop: '#38bdf8',
    btnBottom: '#0284c7',
    btnBorder: '#082f49',
    btnShadow: '#0c4a6e',
    previewPrimary: '#0ea5e9',
    previewSecondary: '#1e293b',
    translucent: true,
  },
  {
    id: 'd3-gold',
    modelId: 'd3',
    name: 'Imperial Gold & White',
    shortName: 'Imperial Gold',
    shellTop: '#fffbeb',
    shellMid: '#fef3c7',
    shellBottom: '#e5e7eb',
    shellBorder: '#b45309',
    accentHex: '#d97706',
    accentDark: '#92400e',
    accentLight: '#fcd34d',
    btnTop: '#eab308',
    btnBottom: '#a16207',
    btnBorder: '#713f12',
    btnShadow: '#78350f',
    previewPrimary: '#fffbeb',
    previewSecondary: '#d97706',
  },
];

export const D_POWER_COLORWAYS: DigiviceModelColorway[] = [
  {
    id: 'dp-blue',
    modelId: 'd-power',
    name: 'Silver & Royal Blue (EU)',
    shortName: 'Royal Blue',
    shellTop: '#e2e8f0',
    shellMid: '#cbd5e1',
    shellBottom: '#94a3b8',
    shellBorder: '#475569',
    accentHex: '#1d4ed8',
    accentDark: '#1e3a8a',
    accentLight: '#60a5fa',
    btnTop: '#3b82f6',
    btnBottom: '#1d4ed8',
    btnBorder: '#1e3a8a',
    btnShadow: '#172554',
    previewPrimary: '#cbd5e1',
    previewSecondary: '#1d4ed8',
    ledHex: '#ef4444',
  },
  {
    id: 'dp-red',
    modelId: 'd-power',
    name: 'Takato Crimson Red',
    shortName: 'Takato Red',
    shellTop: '#e2e8f0',
    shellMid: '#cbd5e1',
    shellBottom: '#94a3b8',
    shellBorder: '#475569',
    accentHex: '#dc2626',
    accentDark: '#991b1b',
    accentLight: '#f87171',
    btnTop: '#ef4444',
    btnBottom: '#b91c1c',
    btnBorder: '#7f1d1d',
    btnShadow: '#450a0a',
    previewPrimary: '#cbd5e1',
    previewSecondary: '#dc2626',
    ledHex: '#38bdf8',
  },
  {
    id: 'dp-ruki',
    modelId: 'd-power',
    name: 'Ruki Sapphire Blue',
    shortName: 'Ruki Blue',
    shellTop: '#e5e7eb',
    shellMid: '#cbd5e1',
    shellBottom: '#9ca3af',
    shellBorder: '#4b5563',
    accentHex: '#0284c7',
    accentDark: '#075985',
    accentLight: '#38bdf8',
    btnTop: '#38bdf8',
    btnBottom: '#0284c7',
    btnBorder: '#0c4a6e',
    btnShadow: '#082f49',
    previewPrimary: '#cbd5e1',
    previewSecondary: '#0284c7',
    ledHex: '#facc15',
  },
  {
    id: 'dp-green',
    modelId: 'd-power',
    name: 'Jenrya Emerald Green',
    shortName: 'Jenrya Green',
    shellTop: '#e2e8f0',
    shellMid: '#cbd5e1',
    shellBottom: '#94a3b8',
    shellBorder: '#475569',
    accentHex: '#15803d',
    accentDark: '#14532d',
    accentLight: '#4ade80',
    btnTop: '#22c55e',
    btnBottom: '#15803d',
    btnBorder: '#14532d',
    btnShadow: '#052e16',
    previewPrimary: '#cbd5e1',
    previewSecondary: '#15803d',
    ledHex: '#f97316',
  },
  {
    id: 'dp-gold',
    modelId: 'd-power',
    name: 'Ultimate Gold Edition',
    shortName: 'Ultimate Gold',
    shellTop: '#fef9c3',
    shellMid: '#fde68a',
    shellBottom: '#d97706',
    shellBorder: '#92400e',
    accentHex: '#b45309',
    accentDark: '#78350f',
    accentLight: '#facc15',
    btnTop: '#facc15',
    btnBottom: '#ca8a04',
    btnBorder: '#713f12',
    btnShadow: '#451a03',
    previewPrimary: '#fde68a',
    previewSecondary: '#b45309',
    ledHex: '#22d3ee',
  },
  {
    id: 'dp-silver',
    modelId: 'd-power',
    name: 'Classic Brushed Silver (US)',
    shortName: 'Brushed Silver',
    shellTop: '#f8fafc',
    shellMid: '#cbd5e1',
    shellBottom: '#64748b',
    shellBorder: '#334155',
    accentHex: '#475569',
    accentDark: '#1e293b',
    accentLight: '#94a3b8',
    btnTop: '#64748b',
    btnBottom: '#334155',
    btnBorder: '#0f172a',
    btnShadow: '#020617',
    previewPrimary: '#e2e8f0',
    previewSecondary: '#475569',
    ledHex: '#ef4444',
  },
  {
    id: 'dp-dark',
    modelId: 'd-power',
    name: 'Dark Cyber (Ver.2)',
    shortName: 'Dark Cyber',
    shellTop: '#475569',
    shellMid: '#1e293b',
    shellBottom: '#0f172a',
    shellBorder: '#020617',
    accentHex: '#dc2626',
    accentDark: '#7f1d1d',
    accentLight: '#fb7185',
    btnTop: '#ef4444',
    btnBottom: '#991b1b',
    btnBorder: '#450a0a',
    btnShadow: '#000000',
    previewPrimary: '#1e293b',
    previewSecondary: '#dc2626',
    ledHex: '#ef4444',
  },
  {
    id: 'dp-15th',
    modelId: 'd-power',
    name: 'Takato 15th Anniversary',
    shortName: '15th Crimson',
    shellTop: '#f3f4f6',
    shellMid: '#d1d5db',
    shellBottom: '#9ca3af',
    shellBorder: '#4b5563',
    accentHex: '#b91c1c',
    accentDark: '#7f1d1d',
    accentLight: '#fca5a5',
    btnTop: '#dc2626',
    btnBottom: '#991b1b',
    btnBorder: '#450a0a',
    btnShadow: '#450a0a',
    previewPrimary: '#e5e7eb',
    previewSecondary: '#b91c1c',
    ledHex: '#22d3ee',
  },
];

export const DIGIVICE_MODEL_COLORWAYS: Record<
  Exclude<DigiviceModelId, 'brick'>,
  DigiviceModelColorway[]
> = {
  pendulum: PENDULUM_COLORWAYS,
  'adventure-1999': ADVENTURE_1999_COLORWAYS,
  d3: D3_COLORWAYS,
  'd-power': D_POWER_COLORWAYS,
};

const KEY_MODEL = 'digipet_digivice_model_v1';
const KEY_MODEL_COLORS = 'digipet_digivice_model_colors_v1';

export function loadDigiviceModel(): DigiviceModelId {
  try {
    const raw = localStorage.getItem(KEY_MODEL);
    if (
      raw === 'brick' ||
      raw === 'pendulum' ||
      raw === 'adventure-1999' ||
      raw === 'd3' ||
      raw === 'd-power'
    ) {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'brick';
}

export function saveDigiviceModel(model: DigiviceModelId): void {
  try {
    localStorage.setItem(KEY_MODEL, model);
  } catch {
    // ignore storage errors
  }
}

export function loadDigiviceModelColors(): Partial<Record<Exclude<DigiviceModelId, 'brick'>, string>> {
  try {
    const raw = localStorage.getItem(KEY_MODEL_COLORS);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveDigiviceModelColor(
  model: Exclude<DigiviceModelId, 'brick'>,
  colorId: string
): void {
  try {
    const current = loadDigiviceModelColors();
    current[model] = colorId;
    localStorage.setItem(KEY_MODEL_COLORS, JSON.stringify(current));
  } catch {
    // ignore storage errors
  }
}

export function getActiveModelColorway(
  model: Exclude<DigiviceModelId, 'brick'>,
  colorId?: string
): DigiviceModelColorway {
  const list = DIGIVICE_MODEL_COLORWAYS[model];
  if (colorId) {
    const match = list.find((c) => c.id === colorId);
    if (match) return match;
  }
  return list[0];
}
