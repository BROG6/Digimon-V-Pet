import React, { useMemo, useState, useEffect } from 'react';
import { useModalBack } from './ModalBackContext';
import { CrestType, DigimonSpecies, DigimonStage, PetState } from '../types/digimon';
import { DIGI_EGGS, DIGIMON_DATABASE, EGG_LINE_MATRIX, SPECIAL_ITEMS } from '../data/digidex';
import {
  formatBranchFullRule,
  formatBranchShortRule,
  getRequirementForTargetStage,
  loadUnlockedSpeciesIds,
} from '../utils/evolutionEngine';
import { DigimonSprite } from './DigimonSprite';
import { PixelRelicIcon } from './PixelItemIcons';
import { DIGIDEX_MILESTONE_TIERS } from '../utils/tamerWave2Engine';
import {
  SpriteArtMode,
  hasClassic2DSprite,
  is2DExclusiveEgg,
  is2DExclusiveSpecies,
  resolveClassic2DEggUrl,
  useSpriteArtMode,
} from '../utils/classic2dSprites';
import { ArrowLeft, BookOpen, X, Search, Shield, Lock, Info } from 'lucide-react';

interface EvolutionRouteHint {
  eggId: string;
  eggLabel: string;
  stageLabel: string;
  branchLabel: string;
  shortRule: string;
  fullRule: string;
  badgeCls: string;
}

function buildBranchRule(
  stage: 'fresh' | 'in-training' | 'rookie' | 'champion' | 'ultimate' | 'mega',
  branch:
    | 'baby1'
    | 'baby2'
    | 'vaccine'
    | 'vaccineAlt'
    | 'data'
    | 'dataAlt'
    | 'virus'
    | 'virusAlt'
    | 'corrupted'
    | 'corruptedAlt'
    | 'armor',
  opts?: { hasCorruptedAlt?: boolean; hasAlt?: boolean; armorItemName?: string }
): Omit<EvolutionRouteHint, 'eggId' | 'eggLabel' | 'stageLabel'> {
  if (stage === 'fresh' || branch === 'baby1') {
    return {
      branchLabel: 'HATCH · BABY I',
      shortRule: 'Hatch · 1m',
      fullRule: 'Automatic hatch from Digitama after 1 minute.',
      badgeCls: 'text-cyan-300 border-cyan-500/40 bg-cyan-950/50',
    };
  }
  if (stage === 'in-training' || branch === 'baby2') {
    return {
      branchLabel: 'GROWTH · BABY II',
      shortRule: 'Auto · 10m',
      fullRule: 'Automatic growth from Baby I after 10 minutes.',
      badgeCls: 'text-cyan-300 border-cyan-500/40 bg-cyan-950/50',
    };
  }

  if (branch === 'armor') {
    const relic = opts?.armorItemName || 'Egg Armor Relic';
    return {
      branchLabel: 'ARMOR · 24H',
      shortRule: `Equip ${relic}`,
      fullRule: `From Rookie (24h): Equip ${relic} before the evolution timer completes.`,
      badgeCls: 'text-amber-300 border-amber-500/45 bg-amber-950/50',
    };
  }

  const targetStage = stage as 'rookie' | 'champion' | 'ultimate' | 'mega';
  const isAlt =
    branch === 'vaccineAlt' ||
    branch === 'dataAlt' ||
    branch === 'virusAlt' ||
    branch === 'corruptedAlt';
  const coreBranch =
    branch === 'vaccineAlt'
      ? 'vaccine'
      : branch === 'dataAlt'
      ? 'data'
      : branch === 'virusAlt'
      ? 'virus'
      : branch === 'corruptedAlt'
      ? 'corrupted'
      : branch;
  const req = getRequirementForTargetStage(targetStage, coreBranch);
  const timerUpper = req.timerLabel.toUpperCase();

  const badgeMap = {
    vaccine: {
      branchLabel: isAlt ? `VACCINE ALT · ${timerUpper}` : `VACCINE · ${timerUpper}`,
      badgeCls: 'text-sky-300 border-sky-500/40 bg-sky-950/50',
    },
    data: {
      branchLabel: isAlt ? `DATA ALT · ${timerUpper}` : `DATA · ${timerUpper}`,
      badgeCls: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/50',
    },
    virus: {
      branchLabel: isAlt ? `VIRUS ALT · ${timerUpper}` : `VIRUS · ${timerUpper}`,
      badgeCls: 'text-rose-300 border-rose-500/40 bg-rose-950/50',
    },
    corrupted: {
      branchLabel: isAlt ? `CORRUPTED ALT · ${timerUpper}` : `CORRUPTED · ${timerUpper}`,
      badgeCls: 'text-purple-300 border-purple-500/40 bg-purple-950/50',
    },
  };

  return {
    ...badgeMap[coreBranch],
    shortRule: formatBranchShortRule(req, {
      isCorruptedAlt: branch === 'corruptedAlt',
      isAlt,
    }),
    fullRule: formatBranchFullRule(req, {
      isCorruptedAlt: branch === 'corruptedAlt',
      hasCorruptedAlt: opts?.hasCorruptedAlt,
      isAlt,
      hasAlt: opts?.hasAlt,
    }),
  };
}

function getSpeciesEvolutionHints(speciesId: string): EvolutionRouteHint[] {
  const hints: EvolutionRouteHint[] = [];
  for (const egg of DIGI_EGGS) {
    const matrix = EGG_LINE_MATRIX[egg.id];
    if (!matrix) continue;
    const eggLabel = `#${String(egg.eggNumber).padStart(2, '0')} ${egg.crestName}`;

    if (matrix.baby1 === speciesId) {
      hints.push({ eggId: egg.id, eggLabel, stageLabel: 'Baby I', ...buildBranchRule('fresh', 'baby1') });
    }
    if (matrix.baby2 === speciesId) {
      hints.push({ eggId: egg.id, eggLabel, stageLabel: 'Baby II', ...buildBranchRule('in-training', 'baby2') });
    }

    const stageEntries: Array<{
      stageKey: 'rookie' | 'champion' | 'ultimate' | 'mega';
      stageLabel: string;
      branches: typeof matrix.champion;
    }> = [
      { stageKey: 'rookie', stageLabel: 'Rookie', branches: matrix.rookie },
      { stageKey: 'champion', stageLabel: 'Champion', branches: matrix.champion },
      { stageKey: 'ultimate', stageLabel: 'Ultimate', branches: matrix.ultimate },
      { stageKey: 'mega', stageLabel: 'Mega', branches: matrix.mega },
    ];

    for (const entry of stageEntries) {
      const b = entry.branches;
      if (b.vaccine === speciesId) {
        hints.push({
          eggId: egg.id,
          eggLabel,
          stageLabel: entry.stageLabel,
          ...buildBranchRule(entry.stageKey, 'vaccine', { hasAlt: Boolean(b.vaccineAlt) }),
        });
      }
      if (b.vaccineAlt === speciesId) {
        hints.push({
          eggId: egg.id,
          eggLabel,
          stageLabel: entry.stageLabel,
          ...buildBranchRule(entry.stageKey, 'vaccineAlt'),
        });
      }
      if (b.data === speciesId) {
        hints.push({
          eggId: egg.id,
          eggLabel,
          stageLabel: entry.stageLabel,
          ...buildBranchRule(entry.stageKey, 'data', { hasAlt: Boolean(b.dataAlt) }),
        });
      }
      if (b.dataAlt === speciesId) {
        hints.push({
          eggId: egg.id,
          eggLabel,
          stageLabel: entry.stageLabel,
          ...buildBranchRule(entry.stageKey, 'dataAlt'),
        });
      }
      if (b.virus === speciesId) {
        hints.push({
          eggId: egg.id,
          eggLabel,
          stageLabel: entry.stageLabel,
          ...buildBranchRule(entry.stageKey, 'virus', { hasAlt: Boolean(b.virusAlt) }),
        });
      }
      if (b.virusAlt === speciesId) {
        hints.push({
          eggId: egg.id,
          eggLabel,
          stageLabel: entry.stageLabel,
          ...buildBranchRule(entry.stageKey, 'virusAlt'),
        });
      }
      if (b.corrupted === speciesId) {
        hints.push({
          eggId: egg.id,
          eggLabel,
          stageLabel: entry.stageLabel,
          ...buildBranchRule(entry.stageKey, 'corrupted', { hasCorruptedAlt: Boolean(b.corruptedAlt) }),
        });
      }
      if (b.corruptedAlt === speciesId) {
        hints.push({
          eggId: egg.id,
          eggLabel,
          stageLabel: entry.stageLabel,
          ...buildBranchRule(entry.stageKey, 'corruptedAlt'),
        });
      }
      if (b.armor?.speciesId === speciesId) {
        const relicName = SPECIAL_ITEMS[b.armor.itemId]?.shortName || egg.armorOption?.itemLabel || 'Armor Relic';
        hints.push({
          eggId: egg.id,
          eggLabel,
          stageLabel: 'Armor',
          ...buildBranchRule(entry.stageKey, 'armor', { armorItemName: relicName }),
        });
      }
    }
  }
  return hints;
}

interface DigidexModalProps {
  currentCrest: CrestType;
  currentEggId?: string;
  currentSpeciesId?: string;
  pet?: PetState;
  isOpen: boolean;
  onClose: () => void;
}

const ARCHETYPE_COLUMNS = [
  {
    key: 'vaccine' as const,
    label: 'VACCINE / HOLY',
    short: 'VAC',
    headerCls: 'text-sky-300 border-sky-500/40 bg-sky-950/50',
    lineCls: 'bg-sky-500/45',
  },
  {
    key: 'data' as const,
    label: 'DATA / TECH',
    short: 'DATA',
    headerCls: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/50',
    lineCls: 'bg-emerald-500/45',
  },
  {
    key: 'virus' as const,
    label: 'VIRUS / BRAWLER',
    short: 'VIR',
    headerCls: 'text-rose-300 border-rose-500/40 bg-rose-950/50',
    lineCls: 'bg-rose-500/45',
  },
  {
    key: 'corrupted' as const,
    label: 'CORRUPTED / MUTANT',
    short: 'CORR',
    headerCls: 'text-purple-300 border-purple-500/40 bg-purple-950/50',
    lineCls: 'bg-purple-500/45',
  },
];

const TREE_STAGE_ROWS = [
  { key: 'rookie' as const, label: 'ROOKIE · 12H' },
  { key: 'champion' as const, label: 'CHAMPION · 24H' },
  { key: 'ultimate' as const, label: 'ULTIMATE · 40H' },
  { key: 'mega' as const, label: 'MEGA · 48H' },
];

const STAGE_ORDER: Record<DigimonStage, number> = {
  egg: 0,
  fresh: 1,
  'in-training': 2,
  rookie: 3,
  champion: 4,
  ultimate: 5,
  mega: 6,
};

export const DigidexModal: React.FC<DigidexModalProps> = ({
  currentCrest,
  currentEggId,
  currentSpeciesId,
  pet,
  isOpen,
  onClose,
}) => {
  const goBack = useModalBack();
  const activeSpriteMode = useSpriteArtMode();
  const [dexMode, setDexMode] = useState<SpriteArtMode>(activeSpriteMode);

  const visibleEggs = useMemo(() => {
    if (dexMode === '2d') {
      return DIGI_EGGS.filter(
        (egg) => is2DExclusiveEgg(egg.id) || Boolean(resolveClassic2DEggUrl(egg.id))
      );
    }
    return DIGI_EGGS.filter((egg) => !is2DExclusiveEgg(egg.id));
  }, [dexMode]);

  const defaultEgg = useMemo(() => {
    return (
      visibleEggs.find((e) => e.id === currentEggId) ||
      visibleEggs.find((e) => e.crest === currentCrest) ||
      visibleEggs[0] ||
      DIGI_EGGS[0]
    );
  }, [visibleEggs, currentEggId, currentCrest]);

  const [selectedEggId, setSelectedEggId] = useState<string>(defaultEgg.id);
  const [activeTab, setActiveTab] = useState<'matrix' | 'roster'>('matrix');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [stageFilter, setStageFilter] = useState<'all' | DigimonStage>('all');
  const [unlockFilter, setUnlockFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [inspectedSpeciesId, setInspectedSpeciesId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDexMode(activeSpriteMode);
      setInspectedSpeciesId(null);
    }
  }, [isOpen, activeSpriteMode]);

  useEffect(() => {
    if (!visibleEggs.some((e) => e.id === selectedEggId)) {
      setSelectedEggId(defaultEgg.id);
    }
  }, [visibleEggs, selectedEggId, defaultEgg.id]);

  const unlockedSet = useMemo(() => {
    const seed = [
      ...(pet?.unlockedSpeciesIds || []),
      ...(pet?.stage && pet.stage !== 'egg' && currentSpeciesId ? [currentSpeciesId] : []),
    ];
    return new Set(loadUnlockedSpeciesIds(seed));
  }, [pet?.unlockedSpeciesIds, pet?.stage, currentSpeciesId, isOpen]);

  const allSpecies = useMemo(() => {
    return Object.values(DIGIMON_DATABASE)
      .filter((sp) =>
        dexMode === '2d'
          ? hasClassic2DSprite(sp.id, sp.spriteId)
          : !is2DExclusiveSpecies(sp.id)
      )
      .sort((a, b) => {
        const stageDiff = (STAGE_ORDER[a.stage] || 0) - (STAGE_ORDER[b.stage] || 0);
        if (stageDiff !== 0) return stageDiff;
        return a.name.localeCompare(b.name);
      });
  }, [dexMode]);

  const totalUnlockedCount = useMemo(() => {
    return allSpecies.filter((sp) => unlockedSet.has(sp.id)).length;
  }, [allSpecies, unlockedSet]);

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allSpecies.filter((sp) => {
      const isUnlocked = unlockedSet.has(sp.id);
      if (unlockFilter === 'unlocked' && !isUnlocked) return false;
      if (unlockFilter === 'locked' && isUnlocked) return false;
      if (stageFilter !== 'all' && sp.stage !== stageFilter) return false;
      if (!q) return true;
      // Never leak locked Digimon names via search
      if (!isUnlocked) {
        return q === '?' || q === '???' || q === 'locked' || sp.stage.toLowerCase().includes(q);
      }
      return (
        sp.name.toLowerCase().includes(q) ||
        sp.id.toLowerCase().includes(q) ||
        sp.type.toLowerCase().includes(q) ||
        sp.attribute.toLowerCase().includes(q)
      );
    });
  }, [allSpecies, searchQuery, stageFilter, unlockFilter, unlockedSet]);

  if (!isOpen) return null;

  const selectedEgg = visibleEggs.find((e) => e.id === selectedEggId) || visibleEggs[0] || DIGI_EGGS[0];
  const matrix = EGG_LINE_MATRIX[selectedEgg.id];

  const eggUniqueIds = (() => {
    if (!matrix) return [] as string[];
    const ids = new Set<string>([matrix.baby1, matrix.baby2]);
    for (const row of [matrix.rookie, matrix.champion, matrix.ultimate, matrix.mega]) {
      ids.add(row.vaccine);
      if (row.vaccineAlt) ids.add(row.vaccineAlt);
      ids.add(row.data);
      if (row.dataAlt) ids.add(row.dataAlt);
      ids.add(row.virus);
      if (row.virusAlt) ids.add(row.virusAlt);
      ids.add(row.corrupted);
      if (row.corruptedAlt) ids.add(row.corruptedAlt);
      if (row.armor?.speciesId) ids.add(row.armor.speciesId);
    }
    return Array.from(ids).filter((id) => {
      const sp = DIGIMON_DATABASE[id];
      if (!sp) return false;
      return dexMode === '2d'
        ? hasClassic2DSprite(sp.id, sp.spriteId)
        : !is2DExclusiveSpecies(sp.id);
    });
  })();

  const eggUnlockedCount = eggUniqueIds.filter((id) => unlockedSet.has(id)).length;

  const renderTreeNode = (
    speciesId: string,
    tag?: string,
    badgeClass?: string,
    ruleHint?: string
  ) => {
    const sp = DIGIMON_DATABASE[speciesId];
    if (!sp) return null;

    const isUnlocked = unlockedSet.has(sp.id);
    const isCurrent = !pet?.isDead && pet?.stage !== 'egg' && currentSpeciesId === sp.id;
    const isInspected = inspectedSpeciesId === sp.id;

    if (!isUnlocked) {
      return (
        <div
          key={`${tag || 'node'}-${sp.id}`}
          className="relative p-2 rounded-xl border border-dashed border-slate-800 bg-slate-950/95 flex flex-col items-center text-center select-none"
        >
          {tag && (
            <span className="px-1.5 py-0.5 rounded text-[8px] font-pixel border border-slate-800 bg-slate-900/90 text-slate-500 mb-1">
              {tag}
            </span>
          )}
          <div className="relative h-14 w-14 rounded-lg bg-slate-900/70 border border-slate-800/80 border-dashed flex items-center justify-center overflow-hidden">
            <div className="brightness-0 blur-[8px] opacity-45 scale-90 pointer-events-none select-none">
              <DigimonSprite species={sp} scale={0.52} forceSpriteMode={dexMode} />
            </div>
            <span className="absolute inset-0 flex items-center justify-center font-pixel text-sm text-slate-500/80 pointer-events-none select-none">
              ?
            </span>
          </div>
          <div className="font-chakra font-bold text-xs text-slate-500 mt-1">
            ???
          </div>
          <div className="inline-flex items-center gap-1 font-pixel text-[8px] text-slate-600 uppercase">
            <Lock className="w-2.5 h-2.5" />
            <span>SILHOUETTE</span>
          </div>
          {ruleHint && (
            <div className="mt-1 w-full px-1 py-0.5 rounded bg-slate-900/90 border border-slate-800 font-pixel text-[7px] leading-tight text-slate-400 truncate">
              {ruleHint}
            </div>
          )}
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => setInspectedSpeciesId((prev) => (prev === sp.id ? null : sp.id))}
        key={`${tag || 'node'}-${sp.id}`}
        className={`relative w-full p-2 rounded-xl border transition-all flex flex-col items-center text-center cursor-pointer ${
          isInspected
            ? 'bg-cyan-950/60 border-cyan-400 ring-1 ring-cyan-400/60'
            : isCurrent
            ? 'bg-emerald-950/70 border-emerald-400 ring-1 ring-emerald-400/50'
            : 'bg-slate-950/85 border-slate-700/80 hover:border-cyan-500/60'
        }`}
        title={`${sp.name} (${sp.stage}) — Tap for evolution requirements`}
      >
        {tag && (
          <span
            className={`px-1.5 py-0.5 rounded text-[8px] font-pixel border mb-1 ${
              badgeClass || 'text-slate-300 border-slate-700 bg-slate-900'
            }`}
          >
            {tag}
          </span>
        )}
        {isCurrent && (
          <span className="absolute -top-2 -right-1 px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 font-pixel text-[7px] font-bold">
            YOU
          </span>
        )}
        <div className="h-14 flex items-center justify-center">
          <DigimonSprite species={sp} scale={0.52} forceSpriteMode={dexMode} />
        </div>
        <div className="font-chakra font-bold text-xs text-white truncate max-w-full mt-1">
          {sp.name}
        </div>
        <div className="font-pixel text-[8px] text-slate-400 tabular-nums">
          {sp.attribute} • {sp.signatureMove.power}P
        </div>
        {ruleHint && (
          <div className="mt-1 w-full px-1 py-0.5 rounded bg-slate-900/95 border border-slate-700/80 font-pixel text-[7px] leading-tight text-cyan-200 truncate">
            {ruleHint}
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 bg-slate-950/90 backdrop-blur-md android-safe-modal">
      <div data-dv-accent="cyan" className="dv-modal-card relative w-full max-w-5xl bg-slate-900 border-2 border-cyan-500/50 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => goBack(onClose)}
              aria-label="Back"
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <BookOpen className="w-5 h-5 text-cyan-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-chakra font-bold text-white text-base sm:text-lg truncate">
                {dexMode === '2d' ? 'CLASSIC 2D DIGIDEX' : 'HD DIGIDEX EVOLUTION TREE'}
              </h3>
              <p className="text-slate-400 text-xs tabular-nums truncate">
                {visibleEggs.length}-Egg {dexMode === '2d' ? '2D' : 'HD'} Matrix · {totalUnlockedCount} / {allSpecies.length} Unlocked
                {dexMode === '2d' ? ' (Shared crossover unlocks)' : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Separate HD vs 2D Digidex Toggle */}
            <div className="flex items-center p-0.5 rounded-xl bg-slate-950 border border-slate-700/80">
              <button
                type="button"
                onClick={() => {
                  setDexMode('hd');
                  setInspectedSpeciesId(null);
                }}
                className={`px-2.5 py-1 rounded-lg font-pixel text-[9px] cursor-pointer transition-colors ${
                  dexMode === 'hd'
                    ? 'bg-cyan-400 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                HD DEX
              </button>
              <button
                type="button"
                onClick={() => {
                  setDexMode('2d');
                  setInspectedSpeciesId(null);
                }}
                className={`px-2.5 py-1 rounded-lg font-pixel text-[9px] cursor-pointer transition-colors ${
                  dexMode === '2d'
                    ? 'bg-rose-400 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                2D DEX
              </button>
            </div>
            <button
              onClick={() => setActiveTab('matrix')}
              className={`px-3 py-1.5 rounded-xl font-pixel text-[10px] cursor-pointer transition-colors ${
                activeTab === 'matrix'
                  ? 'bg-cyan-400 text-slate-950 font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              EVO TREE
            </button>
            <button
              onClick={() => setActiveTab('roster')}
              className={`px-3 py-1.5 rounded-xl font-pixel text-[10px] cursor-pointer transition-colors tabular-nums ${
                activeTab === 'roster'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              ALL {allSpecies.length} ({totalUnlockedCount})
            </button>
            <button
              onClick={onClose}
              aria-label="Close Digidex"
              className="dv-modal-close p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Digidex Milestone Perks Progress Strip */}
        <div className="py-2.5 border-b border-slate-800/80 grid grid-cols-2 lg:grid-cols-4 gap-2 text-[11px] font-chakra shrink-0">
          {DIGIDEX_MILESTONE_TIERS.map((tier) => {
            const unlocked = totalUnlockedCount >= tier.threshold;
            return (
              <div
                key={tier.threshold}
                className={`px-2.5 py-1.5 rounded-xl border ${
                  unlocked
                    ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                    : 'bg-slate-950/75 border-slate-800 text-slate-400'
                }`}
              >
                <div className="font-bold flex items-center justify-between gap-1">
                  <span className="truncate">{tier.title}</span>
                  <span className="tabular-nums text-[10px]">
                    {Math.min(totalUnlockedCount, tier.threshold)}/{tier.threshold}
                  </span>
                </div>
                <div className="text-[10px] truncate opacity-90">{tier.perkLabel}</div>
              </div>
            );
          })}
        </div>

        {/* TAB 1: 15-EGG EVOLUTION TREE */}
        {activeTab === 'matrix' && matrix && (
          <div className="flex-1 overflow-y-auto py-3 space-y-4 pr-1">
            {/* 15 Egg Switcher */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
              {visibleEggs.map((egg) => {
                const isSel = egg.id === selectedEgg.id;
                const isMine = egg.id === pet?.eggId;
                return (
                  <button
                    key={egg.id}
                    onClick={() => setSelectedEggId(egg.id)}
                    className={`shrink-0 px-2.5 py-1.5 rounded-xl font-pixel text-[9px] border transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSel
                        ? 'bg-slate-800 text-white border-amber-400 ring-1 ring-amber-400/40'
                        : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: egg.crestColor }}
                    />
                    <span>
                      #{String(egg.eggNumber).padStart(2, '0')} {egg.crestName}
                    </span>
                    {isMine && <span className="text-emerald-400">★</span>}
                  </button>
                );
              })}
            </div>

            {/* Selected Egg Header Summary */}
            <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="px-2 py-0.5 rounded-full text-[9px] font-pixel text-slate-950 font-bold"
                    style={{ backgroundColor: selectedEgg.crestColor }}
                  >
                    EGG {String(selectedEgg.eggNumber).padStart(2, '0')}
                  </span>
                  <h4 className="font-chakra font-bold text-white text-base">
                    {selectedEgg.crestName} Tree
                  </h4>
                  <span className="text-xs font-pixel text-cyan-300 tabular-nums">
                    {eggUnlockedCount} / {eggUniqueIds.length} UNLOCKED
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {selectedEgg.description} — Evolve into forms during raising to reveal blanked-out entries.
                </p>
              </div>
              {matrix.champion.armor && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-950/40 border border-amber-500/35 text-[10px] font-pixel text-amber-300 shrink-0">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Armor Relic: {selectedEgg.armorOption?.itemLabel}</span>
                </div>
              )}
            </div>

            {/* Visual Evolution Tree Canvas */}
            <div className="overflow-x-auto pb-2">
              <div className="min-w-[560px] p-4 rounded-2xl bg-slate-950/75 border border-slate-800 flex flex-col items-center">
                {/* Trunk: Digitama -> Baby I -> Baby II */}
                <div className="flex flex-col items-center">
                  <div className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 flex items-center gap-2.5">
                    <div className="w-9 h-9 flex items-center justify-center shrink-0">
                      <DigimonSprite egg={selectedEgg} scale={0.62} forceSpriteMode={dexMode} />
                    </div>
                    <div className="text-left">
                      <div className="font-pixel text-[8px] text-cyan-300">DIGITAMA · 1M</div>
                      <div className="font-chakra font-bold text-xs text-white">
                        {selectedEgg.crestName}
                      </div>
                    </div>
                  </div>

                  {/* Connector Line */}
                  <div className="w-0.5 h-4 bg-slate-600" />

                  {/* Baby I */}
                  <div className="w-40">
                    {renderTreeNode(matrix.baby1, 'BABY I · 10M', undefined, buildBranchRule('fresh', 'baby1').shortRule)}
                  </div>

                  {/* Connector Line */}
                  <div className="w-0.5 h-4 bg-slate-600" />

                  {/* Baby II */}
                  <div className="w-40">
                    {renderTreeNode(matrix.baby2, 'BABY II · 12H', undefined, buildBranchRule('in-training', 'baby2').shortRule)}
                  </div>

                  {/* Trunk Split down to 4 Archetype Branches */}
                  <div className="w-0.5 h-5 bg-slate-600" />
                </div>

                {/* 4-Way Horizontal Branch Rail */}
                <div className="w-full px-[12.5%]">
                  <div className="h-0.5 w-full bg-slate-600" />
                </div>

                {/* 4 Parallel Evolution Columns */}
                <div className="w-full grid grid-cols-4 gap-3">
                  {ARCHETYPE_COLUMNS.map((col) => (
                    <div key={col.key} className="flex flex-col items-center">
                      {/* Vertical stem from horizontal rail */}
                      <div className={`w-0.5 h-4 ${col.lineCls}`} />

                      {/* Branch Header */}
                      <div
                        className={`w-full py-1 px-2 rounded-lg border text-center font-pixel text-[8px] truncate ${col.headerCls}`}
                      >
                        {col.label}
                      </div>

                      {/* Stage Nodes descending down this branch */}
                      {TREE_STAGE_ROWS.map((stageRow) => {
                        const stageData = matrix[stageRow.key];
                        const primaryId = stageData[col.key];
                        const altKey =
                          col.key === 'vaccine'
                            ? 'vaccineAlt'
                            : col.key === 'data'
                            ? 'dataAlt'
                            : col.key === 'virus'
                            ? 'virusAlt'
                            : 'corruptedAlt';
                        const altId = stageData[altKey];
                        const primaryHint = buildBranchRule(stageRow.key, col.key, {
                          hasCorruptedAlt: col.key === 'corrupted' && Boolean(stageData.corruptedAlt),
                          hasAlt: Boolean(altId),
                        }).shortRule;
                        const altHint = altId
                          ? buildBranchRule(stageRow.key, altKey).shortRule
                          : undefined;

                        return (
                          <div key={`${col.key}-${stageRow.key}`} className="w-full flex flex-col items-center">
                            <div className={`w-0.5 h-4 ${col.lineCls}`} />
                            <div className="w-full space-y-1.5">
                              {renderTreeNode(primaryId, `${col.short} · ${stageRow.label}`, col.headerCls, primaryHint)}
                              {altId &&
                                renderTreeNode(
                                  altId,
                                  `${col.short} ALT · ${stageRow.label}`,
                                  col.headerCls,
                                  altHint
                                )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Optional Armor Evolution Side Branch — shows Crest/Relic instead of Armor Digimon */}
                {matrix.champion.armor && (() => {
                  const armorRelicId = matrix.champion.armor.itemId;
                  const armorRelic = SPECIAL_ITEMS[armorRelicId];
                  const armorLabel = armorRelic?.name || selectedEgg.armorOption?.itemLabel || 'Armor Crest';
                  const armorShort = armorRelic?.shortName || selectedEgg.armorOption?.itemLabel || 'Armor Crest';
                  const hasRelic = Boolean((pet?.ownedSpecialItems || []).includes(armorRelicId));
                  return (
                    <div className="w-full mt-5 pt-4 border-t border-slate-800/80 flex flex-col items-center">
                      <div className="text-[10px] font-pixel text-amber-300 mb-2 flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5" />
                        <span>
                          {hasRelic
                            ? `ARMOR EVOLUTION CREST (${armorShort.toUpperCase()})`
                            : 'LOCKED ARMOR CREST'}
                        </span>
                      </div>
                      <div
                        className={`w-48 p-3 rounded-xl border flex flex-col items-center text-center ${
                          hasRelic
                            ? 'bg-amber-950/35 border-amber-400/60 ring-1 ring-amber-400/35'
                            : 'bg-slate-950/90 border-dashed border-slate-700'
                        }`}
                      >
                        <span
                          className={`px-1.5 py-0.5 rounded text-[8px] font-pixel border mb-1.5 ${
                            hasRelic
                              ? 'border-amber-500/50 bg-amber-950/60 text-amber-300'
                              : 'border-slate-700 bg-slate-900 text-slate-500'
                          }`}
                        >
                          {hasRelic ? 'ARMOR CREST' : 'LOCKED CREST'}
                        </span>
                        <div className="relative h-14 w-14 rounded-lg bg-slate-900/80 border border-slate-700/80 flex items-center justify-center overflow-hidden">
                          <div
                            className={
                              hasRelic
                                ? ''
                                : 'brightness-0 blur-[6px] opacity-40 scale-90 pointer-events-none select-none'
                            }
                          >
                            <PixelRelicIcon relicId={armorRelicId} className="w-11 h-11" />
                          </div>
                          {!hasRelic && (
                            <span className="absolute inset-0 flex items-center justify-center font-pixel text-sm text-slate-500/85 pointer-events-none select-none">
                              ?
                            </span>
                          )}
                        </div>
                        <div
                          className={`font-chakra font-bold text-xs mt-1.5 truncate max-w-full ${
                            hasRelic ? 'text-amber-200' : 'text-slate-500'
                          }`}
                        >
                          {hasRelic ? armorLabel : '???'}
                        </div>
                        <div className="font-pixel text-[8px] text-slate-400 mt-0.5 uppercase">
                          {hasRelic ? 'CREST OWNED' : 'BOSS REWARD'}
                        </div>
                        <div className="mt-1 w-full px-1 py-0.5 rounded bg-slate-900/90 border border-slate-800 font-pixel text-[7px] leading-tight text-slate-400 truncate">
                          {hasRelic
                            ? buildBranchRule('champion', 'armor', { armorItemName: armorShort }).shortRule
                            : 'Defeat Adventure Boss to unlock'}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: FULL DIGIMON ROSTER */}
        {activeTab === 'roster' && (
          <div className="flex-1 flex flex-col overflow-hidden py-3 space-y-3">
            {/* Search & Filters */}
            <div className="flex flex-col sm:flex-row gap-2 shrink-0">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search unlocked Digimon by name, type, attribute..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-white font-chakra focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {(['all', 'unlocked', 'locked'] as const).map((uf) => (
                  <button
                    key={uf}
                    onClick={() => setUnlockFilter(uf)}
                    className={`px-2.5 py-1.5 rounded-lg font-pixel text-[9px] uppercase cursor-pointer ${
                      unlockFilter === uf
                        ? 'bg-amber-400 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {uf}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-1 shrink-0">
              {(['all', 'fresh', 'in-training', 'rookie', 'champion', 'ultimate', 'mega'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStageFilter(st)}
                  className={`px-2.5 py-1.5 rounded-lg font-pixel text-[9px] uppercase shrink-0 cursor-pointer ${
                    stageFilter === st
                      ? 'bg-cyan-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Species Grid */}
            <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pr-1">
              {filteredRoster.map((mon: DigimonSpecies) => {
                const isUnlocked = unlockedSet.has(mon.id);
                const isActive = !pet?.isDead && pet?.stage !== 'egg' && currentSpeciesId === mon.id;

                if (!isUnlocked) {
                  return (
                    <div
                      key={mon.id}
                      className="p-3 rounded-2xl border border-dashed border-slate-800 bg-slate-950/95 flex items-center justify-between gap-3 select-none"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative w-16 h-16 flex items-center justify-center bg-slate-900/70 rounded-xl border border-dashed border-slate-800 shrink-0 overflow-hidden">
                          <div className="brightness-0 blur-[8px] opacity-45 scale-90 pointer-events-none select-none">
                            <DigimonSprite species={mon} scale={0.62} forceSpriteMode={dexMode} />
                          </div>
                          <span className="absolute inset-0 flex items-center justify-center font-pixel text-base text-slate-500/80 pointer-events-none select-none">
                            ?
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="font-chakra font-bold text-slate-500 text-sm">
                            ???
                          </div>
                          <div className="flex flex-wrap items-center gap-1 mt-0.5">
                            <span className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-500 font-pixel text-[8px] uppercase">
                              {mon.stage}
                            </span>
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 text-slate-600 font-pixel text-[8px]">
                              <Lock className="w-2.5 h-2.5" />
                              <span>LOCKED</span>
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 truncate mt-1">
                            Evolve via Digidex Tree to unlock
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const hints = getSpeciesEvolutionHints(mon.id);
                const primaryHint = hints[0];
                const isInspected = inspectedSpeciesId === mon.id;

                return (
                  <button
                    type="button"
                    onClick={() => setInspectedSpeciesId((prev) => (prev === mon.id ? null : mon.id))}
                    key={mon.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      isInspected
                        ? 'bg-cyan-950/40 border-cyan-400 ring-1 ring-cyan-400/50'
                        : isActive
                        ? 'bg-emerald-950/30 border-emerald-500/60 hover:border-emerald-400'
                        : 'bg-slate-950/85 border-slate-800 hover:border-cyan-500/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-16 h-16 flex items-center justify-center bg-slate-900 rounded-xl border border-slate-800 shrink-0 overflow-hidden">
                        <DigimonSprite species={mon} scale={0.65} forceSpriteMode={dexMode} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-chakra font-bold text-white text-sm truncate">
                          {mon.name}
                        </div>
                        <div className="flex flex-wrap items-center gap-1 mt-0.5">
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-pixel text-[8px] uppercase">
                            {mon.stage}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-pixel text-[8px]">
                            {mon.attribute}
                          </span>
                          {dexMode === '2d' && (
                            <span
                              className={`px-1.5 py-0.5 rounded font-pixel text-[7px] border ${
                                is2DExclusiveSpecies(mon.id)
                                  ? 'bg-rose-950/70 border-rose-500/45 text-rose-300'
                                  : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                              }`}
                            >
                              {is2DExclusiveSpecies(mon.id) ? '2D ONLY' : 'SHARED'}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-1">
                          {mon.signatureMove.name} ({mon.signatureMove.power})
                        </div>
                        {primaryHint ? (
                          <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 border border-cyan-500/35 font-pixel text-[7px] text-cyan-200 max-w-full truncate">
                            <Info className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
                            <span className="truncate">{primaryHint.shortRule}</span>
                          </div>
                        ) : (
                          <div className="mt-1 font-pixel text-[7px] text-slate-500 truncate">
                            Special / Encounter Digimon
                          </div>
                        )}
                      </div>
                    </div>

                    {isActive && (
                      <span className="px-2.5 py-1.5 rounded-lg font-pixel text-[9px] shrink-0 bg-emerald-500/20 text-emerald-300 border border-emerald-500/50">
                        ACTIVE
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Unlocked Species Evolution Requirements */}
        {inspectedSpeciesId && DIGIMON_DATABASE[inspectedSpeciesId] && unlockedSet.has(inspectedSpeciesId) && (() => {
          const sp = DIGIMON_DATABASE[inspectedSpeciesId];
          const hints = getSpeciesEvolutionHints(sp.id);
          return (
            <div className="mt-2 pt-3 border-t border-slate-700/80 shrink-0">
              <div className="p-3 rounded-2xl bg-slate-950/95 border border-cyan-500/45 shadow-lg space-y-2 max-h-44 overflow-y-auto">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                      <DigimonSprite species={sp} scale={0.44} forceSpriteMode={dexMode} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-chakra font-bold text-white text-sm truncate">
                        {sp.name} — Evolution Requirements
                      </div>
                      <div className="font-pixel text-[8px] text-slate-400 uppercase">
                        {sp.stage} · {sp.attribute} · {sp.type}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedSpeciesId(null)}
                    className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer shrink-0"
                    aria-label="Close requirements panel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {hints.length > 0 ? (
                  <div className="space-y-1.5">
                    {hints.map((h, i) => (
                      <div
                        key={`${h.eggId}-${h.branchLabel}-${i}`}
                        className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1 text-xs font-chakra"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-pixel text-[8px]">
                            {h.eggLabel}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded border font-pixel text-[8px] ${h.badgeCls}`}>
                            {h.branchLabel}
                          </span>
                        </div>
                        <div className="text-cyan-100 leading-snug">
                          <span className="font-bold text-emerald-300">How to get:</span> {h.fullRule}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs font-chakra text-slate-300">
                    Encountered in the Colosseum / Adventure Roster (outside standard {dexMode === '2d' ? '2D' : 'HD'} Egg evolution branches).
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
