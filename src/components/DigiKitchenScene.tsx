import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BentoRecipeId, DigimonSpecies, PetState } from '../types/digimon';
import { BentoRecipeSpec } from '../utils/tamerFeaturesEngine';
import { DigimonSprite } from './DigimonSprite';
import {
  PixelBerryIcon,
  PixelGridIcon,
  PixelMeatIcon,
  PixelMushroomIcon,
  PixelSirloinIcon,
} from './PixelItemIcons';
import {
  PixelCloud,
  PixelFurnitureSprite,
  PixelIslandPeaks,
  PixelPalmTree,
  PixelSun,
  PixelTorchSconce,
} from './PixelFurnitureIcons';
import { sound, triggerHaptic } from '../utils/audio';

// ============================================================================
// HD 16/32-BIT PIXEL ART KITCHEN PROPS (crisp espresso ink sel-out & shading)
// Matching the exact style & palette of PixelFurnitureIcons.tsx
// ============================================================================

const CHEF_HAT_SPEC = {
  label: 'Pixel Chef Toque',
  palette: {
    k: '#1c110d', // Deep espresso ink outline
    w: '#ffffff', // Bright linen highlight
    l: '#f1f5f9', // Soft cream crown
    m: '#cbd5e1', // Fold shadow
    d: '#94a3b8', // Underside shadow
    r: '#dc2626', // Classic red crest band
    y: '#facc15', // Gold crest stitch
  },
  grid: [
    '.....kkkkkkkkkk.....',
    '...kkwwwwwwwwllkk...',
    '..kwwlwwlwwlwwllmk..',
    '.kwwlmwwlmwwlmwllmk.',
    '.kwwlmwwlmwwlmwlmdk.',
    '..klllmllllmlllmmk..',
    '...kmmmmmmmmmmmmk...',
    '...kllllllllllllk...',
    '...krrrryyrrrrrrk...',
    '...kddddddddddddk...',
    '....kkkkkkkkkkkk....',
  ],
};

const PIXEL_FRIDGE_SPEC = {
  label: 'File City Icebox',
  palette: {
    k: '#1c110d',
    h: '#99f6e4', // Mint specular
    l: '#5eead4', // Teal body
    m: '#14b8a6', // Side midtone
    d: '#0f766e', // Shadow trim
    s: '#f8fafc', // Chrome handle highlight
    g: '#94a3b8', // Chrome handle shadow
    r: '#ef4444', // Crest magnet
    y: '#facc15', // Gold magnet
    b: '#38bdf8', // Cold badge
    n: '#1e293b', // Feet
  },
  grid: [
    '..kkkkkkkkkkkkkk..',
    '.khhhhhhhhhhhhmlk.',
    '.khlllllllllllmmd.',
    '.khlrryllllllssmd.',
    '.khllllllllllggmd.',
    '.khlbllllllllssmd.',
    '.khlllllllllllmmd.',
    '.kddddddddddddddk.',
    '.khhhhhhhhhhhhmlk.',
    '.khlllllllllllmmd.',
    '.khllllllllllssmd.',
    '.khlllllllyylggmd.',
    '.khllllllllllggmd.',
    '.khllllllllllggmd.',
    '.khllllllllllssmd.',
    '.khlbbllllllllmmd.',
    '.khlllllllllllmmd.',
    '.kmmmmmmmmmmmmddk.',
    '.kddddddddddddddk.',
    '..kkkkkkkkkkkkkk..',
    '..knnkk....kknnk..',
    '..kkkk......kkkk..',
  ],
};

const PIXEL_COUNTER_SPEC = {
  label: 'Timber Prep Counter',
  palette: {
    k: '#1c110d',
    t: '#fde68a', // Butcher block highlight
    b: '#e5a967', // Butcher block warm mid
    c: '#c27c3e', // Counter bevel shadow
    w: '#9a5b35', // Oak cabinet front
    m: '#7c492c', // Oak mid shadow
    d: '#522c18', // Deep wood groove
    g: '#facc15', // Brass knob
    i: '#e2e8f0', // Knife blade highlight
    a: '#64748b', // Knife blade shadow
    p: '#f3d9b1', // Cutting board
    r: '#dc2626', // Spice lid
    e: '#22c55e', // Herb sprig
  },
  grid: [
    '............kk....k.k..e..',
    '...........krrk..kppk.eee.',
    '..kiiiia...kbbk..kbbk..e..',
    '.kkkkkkkkkkkkkkkkkkkkkkkk.',
    'kttttttpppppbbbbbbbbbttttk',
    'kbbbbbbppppbbbbbbbbbbbbbbk',
    'kcccccccccccccccccccccccck',
    'kddddddddddddddddddddddddk',
    '.kwwwwwmdwwwwwwwmdwwwwwmk.',
    '.kwmmwmmdwmmmmwmmdwmmwmmk.',
    '.kwmwwmmdwmwmgwmmdwmwwmmk.',
    '.kwmwwmmdwmwwgwmmdwmwwmmk.',
    '.kwmwwmmdwmwwwgmmdwmwwmmk.',
    '.kwmwwmmdwmwwwwmmdwmwwmmk.',
    '.kmmmmmmkmmmmmmmmkmmmmmmk.',
    '.kddddddddddddddddddddddk.',
    '.kkkkkkkkkkkkkkkkkkkkkkkk.',
  ],
};

const PIXEL_HEARTH_POT_SPEC = {
  label: 'Cast-Iron Cauldron',
  palette: {
    k: '#1c110d',
    i: '#94a3b8', // Iron rim highlight
    g: '#64748b', // Iron mid
    a: '#334155', // Iron dark
    n: '#1e293b', // Underside
    y: '#fde047', // Golden broth highlight
    o: '#f59e0b', // Amber broth
    d: '#b45309', // Broth edge
    e: '#4ade80', // Herb fleck
    r: '#fb7185', // Berry/meat fleck
  },
  grid: [
    '....kkkkkkkkkkkkkkkk....',
    '..kkiyyyyooyyrrooyyikk..',
    '.kiyyooooeooooooooyyyik.',
    '.kaddddddddddddddddddak.',
    'kggkggggggggggggggggkggk',
    'kaakiiiiiiiiiiiiiiiiakak',
    '.kkkggggggggggggggggkkk.',
    '...kaaaaaaaaaaaaaaaak...',
    '...kaagggaaaaagggaaak...',
    '...knnnnnnnnnnnnnnnnk...',
    '....knnnnnnnnnnnnnnk....',
    '.....kkkkkkkkkkkkkk.....',
  ],
};

const PIXEL_STONE_STOVE_SPEC = {
  label: 'File City Stone Hearth',
  palette: {
    k: '#1c110d',
    s: '#cbd5e1', // Stone rim highlight
    l: '#94a3b8', // Stone light
    m: '#64748b', // Stone mid
    d: '#475569', // Stone shadow
    n: '#1e293b', // Soot interior
    g: '#facc15', // Brass dial
    w: '#e2e8f0', // Handle chrome
    o: '#f97316', // Ember glow
    r: '#dc2626', // Deep fire
  },
  grid: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kssssssssssssssssssssssssk',
    'kllllmmmmllllmmmmllllmmmmk',
    'kddddddddddddddddddddddddk',
    'kmggkmmggkmmggkmmggkmmmmmk',
    'kddddddddddddddddddddddddk',
    'klllkkkkkkkkkkkkkkkkkklllk',
    'kmmkwwwwwwwwwwwwwwwwwwkmmk',
    'kmmknnnnnnnnnnnnnnnnnnkmmk',
    'kmmknnnnoorroooorrnnnnkmmk',
    'kmmknnnrrrrrrrrrrrrnnnkmmk',
    'kmmknnnnnnnnnnnnnnnnnnkmmk',
    'kddkkkkkkkkkkkkkkkkkkkkddk',
    'kddddddddddddddddddddddddk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
};

export const PixelChefHat: React.FC<{ className?: string }> = ({ className = 'w-9 h-6' }) => (
  <PixelGridIcon
    grid={CHEF_HAT_SPEC.grid}
    palette={CHEF_HAT_SPEC.palette}
    className={className}
    label={CHEF_HAT_SPEC.label}
  />
);

export const PixelBentoDishIcon: React.FC<{ recipeId: BentoRecipeId; className?: string }> = ({
  recipeId,
  className = 'w-9 h-9',
}) => {
  if (recipeId === 'circuit_salad') {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`pixel-art ${className}`}>
        <rect x="2" y="9" width="12" height="4" fill="#1c110d" />
        <rect x="3" y="9" width="10" height="3" fill="#92400e" />
        <rect x="4" y="12" width="8" height="1" fill="#451a03" />
        <rect x="2" y="6" width="12" height="4" fill="#1c110d" />
        <rect x="3" y="6" width="10" height="3" fill="#22c55e" />
        <rect x="4" y="5" width="8" height="2" fill="#4ade80" />
        <rect x="5" y="6" width="2" height="2" fill="#f472b6" />
        <rect x="9" y="5" width="2" height="2" fill="#fb7185" />
        <rect x="7" y="7" width="2" height="2" fill="#fef08a" />
      </svg>
    );
  }
  if (recipeId === 'titan_bento') {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`pixel-art ${className}`}>
        <rect x="1" y="4" width="14" height="10" fill="#1c110d" />
        <rect x="2" y="5" width="12" height="8" fill="#991b1b" />
        <rect x="3" y="6" width="5" height="6" fill="#f8fafc" />
        <rect x="5" y="8" width="1" height="2" fill="#ef4444" />
        <rect x="9" y="6" width="4" height="6" fill="#ea580c" />
        <rect x="10" y="7" width="2" height="2" fill="#fed7aa" />
        <rect x="2" y="5" width="12" height="1" fill="#fbbf24" />
      </svg>
    );
  }
  if (recipeId === 'iron_stew') {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`pixel-art ${className}`}>
        <rect x="1" y="8" width="14" height="2" fill="#1c110d" />
        <rect x="2" y="7" width="12" height="7" fill="#1c110d" />
        <rect x="3" y="7" width="10" height="6" fill="#475569" />
        <rect x="4" y="12" width="8" height="1" fill="#1e293b" />
        <rect x="4" y="6" width="8" height="3" fill="#f59e0b" />
        <rect x="5" y="6" width="2" height="1" fill="#fef08a" />
        <rect x="8" y="7" width="2" height="1" fill="#4ade80" />
        <rect x="6" y="2" width="1" height="3" fill="#f8fafc" />
        <rect x="10" y="1" width="1" height="4" fill="#e2e8f0" />
      </svg>
    );
  }
  if (recipeId === 'starberry_parfait') {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`pixel-art ${className}`}>
        <rect x="4" y="12" width="8" height="2" fill="#1c110d" />
        <rect x="5" y="12" width="6" height="1" fill="#bae6fd" />
        <rect x="7" y="10" width="2" height="2" fill="#7dd3fc" />
        <rect x="3" y="5" width="10" height="6" fill="#1c110d" />
        <rect x="4" y="6" width="8" height="4" fill="#f472b6" />
        <rect x="5" y="7" width="6" height="2" fill="#fdf2f8" />
        <rect x="5" y="4" width="6" height="2" fill="#ffffff" />
        <rect x="7" y="1" width="2" height="3" fill="#e11d48" />
        <rect x="10" y="3" width="2" height="2" fill="#facc15" />
      </svg>
    );
  }
  if (recipeId === 'deep_sea_sushi') {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`pixel-art ${className}`}>
        <rect x="1" y="9" width="14" height="5" fill="#1c110d" />
        <rect x="2" y="10" width="12" height="3" fill="#92400e" />
        <rect x="2" y="12" width="12" height="1" fill="#451a03" />
        <rect x="2" y="5" width="4" height="5" fill="#f8fafc" />
        <rect x="2" y="4" width="4" height="2" fill="#fb7185" />
        <rect x="7" y="5" width="3" height="5" fill="#1e293b" />
        <rect x="8" y="6" width="1" height="2" fill="#fb923c" />
        <rect x="11" y="5" width="3" height="5" fill="#f8fafc" />
        <rect x="11" y="4" width="3" height="2" fill="#f97316" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`pixel-art ${className}`}>
      <rect x="1" y="9" width="14" height="5" fill="#1c110d" />
      <rect x="2" y="10" width="12" height="3" fill="#eab308" />
      <rect x="3" y="5" width="10" height="5" fill="#dc2626" />
      <rect x="4" y="4" width="8" height="3" fill="#f97316" />
      <rect x="6" y="3" width="4" height="2" fill="#fde047" />
      <rect x="7" y="1" width="2" height="2" fill="#fef08a" />
      <rect x="2" y="8" width="2" height="2" fill="#4ade80" />
      <rect x="12" y="8" width="2" height="2" fill="#f472b6" />
    </svg>
  );
};

interface DigiKitchenSceneProps {
  pet: PetState;
  species?: DigimonSpecies;
  weightClass: string;
  isDisabledForPet: boolean;
  cookingTrigger: { nonce: number; recipe: BentoRecipeSpec } | null;
}

type KitchenPhase = 'idle' | 'sizzle' | 'served';

const CHEF_IDLE_QUIPS = [
  'File City Special coming up! ♪',
  'Grill is hot & ready!',
  'Let me cook something epic!',
  'Smells like fresh Big Meat! ♥',
];

export const DigiKitchenScene: React.FC<DigiKitchenSceneProps> = ({
  pet,
  species,
  weightClass,
  isDisabledForPet,
  cookingTrigger,
}) => {
  const [phase, setPhase] = useState<KitchenPhase>('idle');
  const [activeRecipe, setActiveRecipe] = useState<BentoRecipeSpec | null>(null);
  const [chefQuip, setChefQuip] = useState<string | null>(null);
  const [hopNonce, setHopNonce] = useState<number>(0);
  const quipIdxRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    if (!cookingTrigger) return;
    clearTimers();
    const { recipe } = cookingTrigger;
    setActiveRecipe(recipe);
    setPhase('sizzle');
    setChefQuip(`Cooking ${recipe.name}!`);
    sound.playHappy();

    const serveTimer = window.setTimeout(() => {
      setPhase('served');
      setChefQuip('Order up! Hot & fresh! ★');
      sound.playChirp();
      triggerHaptic('light');
    }, 1550);

    const idleTimer = window.setTimeout(() => {
      setPhase('idle');
      setChefQuip(null);
      setActiveRecipe(null);
    }, 4200);

    timersRef.current = [serveTimer, idleTimer];
  }, [cookingTrigger]);

  const handleTapChef = () => {
    if (isDisabledForPet) return;
    sound.playChirp();
    triggerHaptic('light');
    setHopNonce((n) => n + 1);
    if (phase === 'idle') {
      const line = CHEF_IDLE_QUIPS[quipIdxRef.current % CHEF_IDLE_QUIPS.length];
      quipIdxRef.current += 1;
      setChefQuip(line);
      const t = window.setTimeout(() => {
        setChefQuip((prev) => (prev === line ? null : prev));
      }, 2200);
      timersRef.current.push(t);
    }
  };

  const tossedIngredients: Array<'meat' | 'sirloin' | 'mushroom' | 'berry'> = [];
  if (activeRecipe) {
    if (activeRecipe.ingredients.meat) tossedIngredients.push('meat');
    if (activeRecipe.ingredients.sirloin) tossedIngredients.push('sirloin');
    if (activeRecipe.ingredients.mushroom) tossedIngredients.push('mushroom');
    if (activeRecipe.ingredients.berry) tossedIngredients.push('berry');
  }
  if (tossedIngredients.length === 0) tossedIngredients.push('meat', 'mushroom');

  const sirloinStock = pet.sirloinStock ?? 0;
  const mushroomStock = pet.mushroomStock ?? 0;
  const berryStock = pet.berryStock ?? 0;
  const isCooking = phase === 'sizzle';
  const isServed = phase === 'served';

  return (
    <div className="rounded-2xl overflow-hidden border-2 border-[#1c110d] ring-1 ring-amber-500/45 shadow-2xl bg-[#1c110d]">
      {/* HD Pixel File-City Hearth Kitchen Stage */}
      <div
        className={`relative w-full h-[228px] sm:h-[248px] overflow-hidden select-none pixel-art transition-all duration-500 ${
          isDisabledForPet ? 'brightness-60 grayscale-[35%]' : ''
        }`}
      >
        {/* 1. HD Pixel Masonry & Timber Tavern Back Wall */}
        <svg
          className="absolute inset-0 w-full h-[64%]"
          viewBox="0 0 160 72"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          {/* Warm dark oak ceiling beam */}
          <rect x="0" y="0" width="160" height="6" fill="#3b2012" />
          <rect x="0" y="5" width="160" height="1" fill="#1c110d" />
          <rect x="0" y="1" width="160" height="1" fill="#7c492c" />
          {/* Digi-Code inspired golden trim dots along timber beam */}
          {Array.from({ length: 16 }).map((_, i) => (
            <rect
              key={`rune-${i}`}
              x={i * 10 + 2}
              y="3"
              width={i % 3 === 0 ? 4 : 2}
              height="1"
              fill={i % 2 === 0 ? '#f59e0b' : '#b45309'}
            />
          ))}

          {/* Stacked File-City warm stone & plaster courses */}
          <rect x="0" y="6" width="160" height="36" fill="#4f3528" />
          {[6, 15, 24, 33].map((rowY, rIdx) => (
            <g key={`brick-row-${rIdx}`}>
              <rect x="0" y={rowY + 8} width="160" height="1" fill="#2c1a11" />
              {Array.from({ length: 9 }).map((__, cIdx) => {
                const bx = cIdx * 18 + (rIdx % 2 === 0 ? 0 : -9);
                const tone =
                  (rIdx + cIdx) % 3 === 0
                    ? '#5c3f30'
                    : (rIdx + cIdx) % 3 === 1
                    ? '#4a3125'
                    : '#56392a';
                return (
                  <g key={`b-${rIdx}-${cIdx}`}>
                    <rect x={bx + 1} y={rowY + 1} width="16" height="6" fill={tone} />
                    <rect x={bx + 1} y={rowY + 1} width="16" height="1" fill="#6f4d3a" />
                    <rect x={bx} y={rowY} width="1" height="9" fill="#2c1a11" />
                  </g>
                );
              })}
            </g>
          ))}

          {/* Vertical oak timber support posts */}
          <rect x="0" y="6" width="5" height="66" fill="#5c351e" />
          <rect x="4" y="6" width="1" height="66" fill="#1c110d" />
          <rect x="155" y="6" width="5" height="66" fill="#5c351e" />
          <rect x="155" y="6" width="1" height="66" fill="#1c110d" />

          {/* Lower warm cream-and-terracotta pixel tile backsplash */}
          <rect x="0" y="42" width="160" height="2" fill="#1c110d" />
          <rect x="0" y="44" width="160" height="28" fill="#c9ae89" />
          {[44, 51, 58, 65].map((ty, tr) => (
            <g key={`tile-r-${tr}`}>
              <rect x="0" y={ty + 6} width="160" height="1" fill="#8b6b4b" />
              {Array.from({ length: 20 }).map((__, tc) => (
                <g key={`t-${tr}-${tc}`}>
                  <rect
                    x={tc * 8 + 1}
                    y={ty + 1}
                    width="6"
                    height="5"
                    fill={(tr + tc) % 2 === 0 ? '#dfd0b8' : '#cbb492'}
                  />
                  <rect x={tc * 8 + 1} y={ty + 1} width="6" height="1" fill="#f3e9d7" />
                  <rect x={tc * 8} y={ty} width="1" height="7" fill="#8b6b4b" />
                </g>
              ))}
            </g>
          ))}
          <rect x="0" y="70" width="160" height="2" fill="#1c110d" />
        </svg>

        {/* Subtle warm hearth ambient glow behind the stove */}
        <div
          className="absolute right-[10%] bottom-[26%] w-40 h-32 pointer-events-none transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(circle, rgba(251,146,60,0.34) 0%, rgba(251,191,36,0.12) 48%, transparent 75%)',
            opacity: isCooking ? 1 : 0.45,
          }}
        />

        {/* 2. File Island Pixel Window (reusing real HD pixel scenery assets!) */}
        <div className="absolute left-[18%] sm:left-[19%] top-[16px] w-[86px] sm:w-[100px] h-[66px] border-[3px] border-[#1c110d] ring-1 ring-amber-700 bg-gradient-to-b from-[#0284c7] via-[#38bdf8] to-[#7dd3fc] overflow-hidden shadow-lg">
          <div className="absolute -top-2 right-0 opacity-95 pointer-events-none">
            <PixelSun className="w-8 h-8" />
          </div>
          <motion.div
            animate={{ x: [-16, 62, -16] }}
            transition={{ repeat: Infinity, duration: 20, ease: 'linear' }}
            className="absolute top-2 left-0 pointer-events-none"
          >
            <PixelCloud className="w-10 h-4" />
          </motion.div>
          <div className="absolute inset-x-0 bottom-0 pointer-events-none">
            <PixelIslandPeaks className="w-full h-9 opacity-90" />
          </div>
          <div className="absolute -bottom-1 left-1 pointer-events-none">
            <PixelPalmTree className="w-6 h-8" />
          </div>
          {/* Chunky pixel wood window frame & mullions */}
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] bg-[#5c351e] border-x border-[#1c110d]/60" />
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] bg-[#5c351e] border-y border-[#1c110d]/60" />
          <div className="absolute inset-x-0 bottom-0 h-2 bg-[#9a5b35] border-t border-[#1c110d]" />
        </div>

        {/* 3. Sacred Crest Banner (real HD pixel Digimon furniture sprite!) */}
        <div className="hidden sm:block absolute left-[46%] top-[16px] pointer-events-none drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]">
          <PixelFurnitureSprite furnitureId="crest-banner" className="w-11 h-16" />
        </div>

        {/* 4. Flaming HD Pixel Torch Sconces flanking the kitchen hearth */}
        <div className="absolute left-[11%] sm:left-[12%] top-[36px] pointer-events-none z-10">
          <PixelTorchSconce className="w-5 h-7" />
        </div>
        <div className="absolute right-[6%] sm:right-[7%] top-[36px] pointer-events-none z-10">
          <PixelTorchSconce className="w-5 h-7" />
        </div>

        {/* 5. Hanging Pixel Copper Skillet & Ladle Rack */}
        <div className="absolute right-[18%] sm:right-[21%] top-[18px] flex flex-col items-center pointer-events-none">
          <div className="w-[68px] h-[4px] bg-[#334155] border border-[#1c110d]" />
          <div className="flex items-start gap-3 -mt-0.5">
            <div className="flex flex-col items-center">
              <div className="w-[2px] h-5 bg-[#94a3b8]" />
              <div className="w-3 h-3 bg-[#cbd5e1] border border-[#1c110d]" />
            </div>
            <div className="flex flex-col items-center">
              <div className="w-[2px] h-4 bg-[#facc15]" />
              <div className="w-6 h-6 rounded-full bg-[#c26534] border-2 border-[#1c110d] shadow-[inset_1px_1px_0_#fdba74]" />
            </div>
            <div className="flex flex-col items-center">
              <div className="w-[2px] h-6 bg-[#94a3b8]" />
              <div className="w-3.5 h-2.5 rounded-b-sm bg-[#64748b] border border-[#1c110d]" />
            </div>
          </div>
        </div>

        {/* 6. HD Pixel Checkered Timber & Hearthstone Floor */}
        <svg
          className="absolute inset-x-0 bottom-0 w-full h-[36%]"
          viewBox="0 0 160 40"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="0" y="0" width="160" height="40" fill="#4f2b17" />
          {[0, 10, 20, 30].map((fy, fr) => (
            <g key={`fl-${fr}`}>
              {Array.from({ length: 10 }).map((__, fc) => (
                <g key={`ft-${fr}-${fc}`}>
                  <rect
                    x={fc * 16}
                    y={fy}
                    width="16"
                    height="10"
                    fill={(fr + fc) % 2 === 0 ? '#6e3e22' : '#532d18'}
                  />
                  <rect
                    x={fc * 16 + 1}
                    y={fy + 1}
                    width="14"
                    height="1"
                    fill={(fr + fc) % 2 === 0 ? '#8a5230' : '#653820'}
                  />
                  <rect x={fc * 16} y={fy + 9} width="16" height="1" fill="#2c160a" />
                </g>
              ))}
            </g>
          ))}
          {/* Woven File-City Crest Runner Rug */}
          <rect x="34" y="14" width="92" height="20" fill="#1c110d" />
          <rect x="35" y="15" width="90" height="18" fill="#991b1b" />
          <rect x="35" y="16" width="90" height="2" fill="#facc15" />
          <rect x="35" y="30" width="90" height="2" fill="#facc15" />
          <rect x="76" y="21" width="8" height="6" fill="#7f1d1d" />
          <rect x="78" y="22" width="4" height="4" fill="#fde047" />
        </svg>

        {/* 7. Far-Left HD Pixel File-City Icebox Fridge */}
        <div className="absolute left-2 sm:left-3 bottom-[31%] w-[46px] sm:w-[54px] pointer-events-none drop-shadow-[0_4px_6px_rgba(0,0,0,0.6)]">
          <PixelGridIcon
            grid={PIXEL_FRIDGE_SPEC.grid}
            palette={PIXEL_FRIDGE_SPEC.palette}
            className="w-full h-auto"
            label={PIXEL_FRIDGE_SPEC.label}
          />
        </div>

        {/* 8. Left Timber Butcher-Block Prep Counter with Resting Ingredients */}
        <div className="absolute left-[54px] sm:left-[68px] bottom-[29%] w-[104px] sm:w-[126px] pointer-events-none">
          {pet.bigMeatStock > 0 && (
            <div className="absolute left-[38px] -top-[4px] z-10 drop-shadow">
              <PixelMeatIcon className="w-5 h-5" />
            </div>
          )}
          {berryStock > 0 && (
            <div className="absolute left-[18px] -top-[2px] z-10 drop-shadow">
              <PixelBerryIcon className="w-4 h-4" />
            </div>
          )}
          <PixelGridIcon
            grid={PIXEL_COUNTER_SPEC.grid}
            palette={PIXEL_COUNTER_SPEC.palette}
            className="w-full h-auto"
            label={PIXEL_COUNTER_SPEC.label}
          />
        </div>

        {/* 9. Real HD Pixel Big Meat Rotisserie Grill (background right) */}
        <div className="hidden sm:block absolute right-[20%] bottom-[38%] pointer-events-none drop-shadow-[0_3px_5px_rgba(0,0,0,0.65)]">
          <PixelFurnitureSprite furnitureId="meat-grill" className="w-14 h-14" />
        </div>

        {/* 10. Right HD Pixel Stone Hearth Stove & Animated Cauldron */}
        <div className="absolute right-[10px] sm:right-[22px] bottom-[28%] w-[108px] sm:w-[128px] pointer-events-none">
          {/* Animated crisp pixel cauldron & flames perched on hearth */}
          <div className="relative flex justify-center -mb-2 z-10">
            <motion.div
              animate={
                isCooking
                  ? { y: [0, -3, 0, -2, 0], rotate: [0, -3, 3, -2, 0] }
                  : { y: 0, rotate: 0 }
              }
              transition={{ repeat: isCooking ? Infinity : 0, duration: 0.34 }}
              className="relative flex flex-col items-center"
            >
              {/* Crisp Square Pixel Steam Puffs */}
              {!isDisabledForPet && (
                <div className="relative h-8 w-16">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      animate={{
                        y: [6, isCooking ? -26 : -14],
                        x: [0, i === 0 ? -7 : i === 2 ? 7 : 2, 0],
                        opacity: [0, isCooking ? 0.95 : 0.45, 0],
                        scale: [0.6, isCooking ? 1.25 : 0.85, 0.55],
                      }}
                      transition={{
                        repeat: Infinity,
                        duration: isCooking ? 0.8 : 2.0,
                        delay: i * (isCooking ? 0.22 : 0.62),
                        ease: 'easeOut',
                      }}
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-white/90 border border-slate-300/60"
                    />
                  ))}
                </div>
              )}

              {/* HD Pixel Cast-Iron Cauldron */}
              <div className="w-[64px] sm:w-[74px] -mt-1.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]">
                <PixelGridIcon
                  grid={PIXEL_HEARTH_POT_SPEC.grid}
                  palette={PIXEL_HEARTH_POT_SPEC.palette}
                  className="w-full h-auto"
                  label={PIXEL_HEARTH_POT_SPEC.label}
                />
              </div>

              {/* Stepped pixel burner flames */}
              <div className="flex items-end gap-1.5 -mt-1.5">
                {[0, 1, 2].map((f) => (
                  <motion.span
                    key={`flm-${f}`}
                    animate={
                      isCooking
                        ? {
                            scaleY: [0.8, 1.55, 1.0, 1.45, 0.8],
                            opacity: [0.95, 1, 0.92, 1, 0.95],
                          }
                        : isDisabledForPet
                        ? { opacity: 0 }
                        : { scaleY: [0.7, 1.05, 0.7], opacity: [0.55, 0.82, 0.55] }
                    }
                    transition={{
                      repeat: Infinity,
                      duration: isCooking ? 0.26 : 1.1,
                      delay: f * 0.08,
                    }}
                    className={`w-2.5 origin-bottom ${
                      isCooking
                        ? 'h-3 bg-[#facc15] border-x border-[#ea580c]'
                        : 'h-2 bg-[#f97316]/85 border-x border-[#9a3412]'
                    }`}
                  />
                ))}
              </div>
            </motion.div>

            {/* Tossed Recipe Pixel Ingredients arcing straight out of the cauldron! */}
            <AnimatePresence>
              {isCooking &&
                tossedIngredients.map((ing, idx) => (
                  <motion.div
                    key={`${cookingTrigger?.nonce}-${ing}-${idx}`}
                    initial={{ x: 0, y: 8, scale: 0.7, rotate: 0, opacity: 0 }}
                    animate={{
                      x: [0, (idx % 2 === 0 ? -1 : 1) * (12 + idx * 5), 0],
                      y: [8, -42 - idx * 5, 8],
                      rotate: [0, idx % 2 === 0 ? -130 : 130, idx % 2 === 0 ? -220 : 220],
                      scale: [0.85, 1.18, 0.75],
                      opacity: [0, 1, 1, 0],
                    }}
                    transition={{
                      repeat: Infinity,
                      duration: 0.82,
                      delay: idx * 0.22,
                      ease: 'easeInOut',
                    }}
                    className="absolute left-1/2 -translate-x-1/2 top-0 z-30"
                  >
                    {ing === 'meat' && <PixelMeatIcon className="w-5 h-5 drop-shadow" />}
                    {ing === 'sirloin' && <PixelSirloinIcon className="w-5 h-5 drop-shadow" />}
                    {ing === 'mushroom' && <PixelMushroomIcon className="w-5 h-5 drop-shadow" />}
                    {ing === 'berry' && <PixelBerryIcon className="w-4 h-4 drop-shadow" />}
                  </motion.div>
                ))}
            </AnimatePresence>

            {/* Sparkling HD Pixel Served Dish */}
            <AnimatePresence>
              {isServed && activeRecipe && (
                <motion.div
                  initial={{ y: 12, scale: 0.3, opacity: 0 }}
                  animate={{ y: -24, scale: 1.2, opacity: 1 }}
                  exit={{ y: -32, scale: 0.65, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 17 }}
                  className="absolute left-1/2 -translate-x-1/2 -top-2 z-30"
                >
                  <div className="p-1.5 rounded-lg bg-[#fde047] border-2 border-[#1c110d] shadow-[0_0_16px_rgba(250,204,21,0.85)]">
                    <PixelBentoDishIcon recipeId={activeRecipe.id} className="w-9 h-9" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* HD Pixel Stone Stove Body */}
          <PixelGridIcon
            grid={PIXEL_STONE_STOVE_SPEC.grid}
            palette={PIXEL_STONE_STOVE_SPEC.palette}
            className="w-full h-auto drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]"
            label={PIXEL_STONE_STOVE_SPEC.label}
          />
        </div>

        {/* 11. Your Actual Digimon Chef standing on the Crest Rug! */}
        <motion.button
          type="button"
          onClick={handleTapChef}
          animate={{
            x: isCooking ? 28 : isServed ? 6 : 0,
            y: isCooking ? [0, -6, 0, -4, 0] : 0,
          }}
          transition={{
            x: { duration: 0.42, ease: 'easeInOut' },
            y: isCooking ? { repeat: Infinity, duration: 0.46, ease: 'easeInOut' } : { duration: 0.25 },
          }}
          className={`absolute left-[39%] sm:left-[41%] bottom-[16px] -translate-x-1/2 flex flex-col items-center z-20 ${
            isDisabledForPet ? 'cursor-default' : 'cursor-pointer'
          }`}
          aria-label="Tap your Digimon chef"
          title={isDisabledForPet ? undefined : 'Tap your Digimon chef!'}
        >
          {/* Crisp pixel-framed speech bubble */}
          <AnimatePresence>
            {chefQuip && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.85 }}
                className="mb-1 px-2.5 py-1 rounded-lg bg-[#fffbeb] text-[#1c110d] border-2 border-[#1c110d] shadow-[0_2px_0_#78350f] font-chakra font-bold text-[11px] leading-tight whitespace-nowrap"
              >
                {chefQuip}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative flex flex-col items-center">
            <motion.div
              key={`chef-hop-${hopNonce}`}
              animate={
                hopNonce > 0
                  ? { y: [0, -14, 0], scaleX: [1, 0.9, 1.12, 1], scaleY: [1, 1.14, 0.88, 1] }
                  : undefined
              }
              transition={{ duration: 0.42, ease: 'easeOut' }}
              className="relative flex flex-col items-center"
            >
              {!isDisabledForPet && (
                <div className="relative -mb-3 z-20 pointer-events-none">
                  <PixelChefHat className="w-9 h-6" />
                </div>
              )}

              <DigimonSprite
                species={species}
                action={isDisabledForPet ? 'sit' : isCooking || isServed ? 'happy' : 'idle'}
                facing="right"
                scale={1.0}
                hunger={pet.hunger}
                happiness={pet.happiness}
                energy={pet.energy}
                showMoodIndicator={false}
              />
            </motion.div>

            {/* Pixel sparkle burst when order is served */}
            <AnimatePresence>
              {isServed && (
                <div className="pointer-events-none absolute -top-2 inset-x-0 flex justify-around">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      initial={{ y: 8, opacity: 0, scale: 0.4 }}
                      animate={{ y: -26 - i * 6, opacity: [0, 1, 0], scale: [0.5, 1.18, 0.7] }}
                      transition={{ duration: 0.95, delay: i * 0.14, ease: 'easeOut' }}
                      className="text-amber-300 font-pixel text-[11px] drop-shadow-[0_1px_0_#1c110d]"
                    >
                      {i === 1 ? '♥' : '★'}
                    </motion.span>
                  ))}
                </div>
              )}
            </AnimatePresence>

            <div
              aria-hidden="true"
              className="w-14 h-2.5 -mt-1.5 rounded-full bg-black/45 pointer-events-none"
            />
          </div>
        </motion.button>

        {/* Top-left pixel HUD nameplate */}
        <div className="absolute top-2 left-2 z-20 px-2 py-1 rounded-md bg-[#1c110d]/90 border border-amber-500/60 font-pixel text-[8px] text-amber-200 flex items-center gap-1.5 shadow">
          <span
            className={`w-1.5 h-1.5 ${
              isCooking
                ? 'bg-orange-400 animate-pulse'
                : isServed
                ? 'bg-emerald-400'
                : 'bg-amber-300'
            }`}
          />
          <span>
            {isDisabledForPet
              ? 'KITCHEN RESTING'
              : isCooking
              ? 'COOKING!'
              : isServed
              ? 'SERVED!'
              : `CHEF ${species?.name?.toUpperCase() || 'DIGIMON'}`}
          </span>
        </div>

        {/* Top-right compact weight class tag */}
        <div className="absolute top-2 right-2 z-20 px-2 py-1 rounded-md bg-[#1c110d]/90 border border-amber-500/60 font-pixel text-[8px] text-amber-300 tabular-nums shadow">
          {pet.weight ?? 15}g · {weightClass.toUpperCase()}
        </div>
      </div>

      {/* 12. Carved Timber HD Pixel Pantry Tray */}
      <div className="bg-gradient-to-b from-[#4a2614] to-[#261208] border-t-2 border-[#1c110d] px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-[inset_0_1px_0_rgba(251,191,36,0.25)]">
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap text-[11px] font-chakra font-bold tabular-nums">
          <span className="px-2 py-1 rounded-md bg-[#1c110d]/85 border border-amber-700/60 text-amber-200 inline-flex items-center gap-1">
            <PixelMeatIcon className="w-4 h-4 shrink-0" /> x{pet.bigMeatStock ?? 0}
          </span>
          <span className="px-2 py-1 rounded-md bg-[#1c110d]/85 border border-amber-700/60 text-rose-200 inline-flex items-center gap-1">
            <PixelSirloinIcon className="w-4 h-4 shrink-0" /> x{sirloinStock}
          </span>
          <span className="px-2 py-1 rounded-md bg-[#1c110d]/85 border border-amber-700/60 text-emerald-200 inline-flex items-center gap-1">
            <PixelMushroomIcon className="w-4 h-4 shrink-0" /> x{mushroomStock}
          </span>
          <span className="px-2 py-1 rounded-md bg-[#1c110d]/85 border border-amber-700/60 text-pink-200 inline-flex items-center gap-1">
            <PixelBerryIcon className="w-4 h-4 shrink-0" /> x{berryStock}
          </span>
        </div>

        <span className="px-2.5 py-1 rounded-md bg-[#1c110d]/85 border border-amber-500/60 text-yellow-300 font-pixel text-[9px] tabular-nums">
          🪙 {pet.digiBits ?? 0}
        </span>
      </div>
    </div>
  );
};
