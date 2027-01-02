import React, { useMemo, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  Compass,
  Flame,
  Heart,
  Home,
  Lock,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { PetState, TamerTitleId } from '../types/digimon';
import {
  POINTS_PER_BATTLE_WIN,
  POINTS_PER_ZONE_CLEAR,
  TAMER_RANK_TIERS,
  computeTamerRankProgress,
} from '../utils/tamerRank';
import {
  MASTERY_CHALLENGES,
  TAMER_TITLES,
  getBattleExpMasteryRank,
  getMasteryState,
  getUnlockedTitleIds,
} from '../utils/digiChipsAndMastery';
import { TAMER_TITLE_PERKS } from '../utils/tamerWave2Engine';
import { getMoveMasteryInfo } from '../utils/techniqueMastery';
import { getHardwareModBonuses } from '../utils/hardwareMods';
import { getUnlockedCrestNodes } from '../utils/tamerExpansionEngine';
import {
  BattleStreakState,
  FavoritesDiscoveryState,
  StampCardState,
  WARP_MEGA_BADGE_TARGET,
  WarpMilestoneState,
  getSpeciesFavorites,
  getWinStreakTitle,
} from '../utils/handheldExtras';
import { LCD_THEME_SPECS, hasMiniGameMedalForTheme } from '../utils/legacyAndThemes';
import { sound } from '../utils/audio';

type TamerRankTabId = 'rank' | 'mastery' | 'trophies';

interface TrophyItem {
  id: string;
  label: string;
  detail: string;
  unlocked: boolean;
  progressText?: string;
}

interface TrophyCategory {
  id: string;
  title: string;
  accentClass: string;
  headerBorderClass: string;
  icon: React.ReactNode;
  items: TrophyItem[];
}

interface TamerRankModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  onOpenShop?: () => void;
  onOpenRoom?: () => void;
  onOpenAdventure?: () => void;
  onEquipTitle?: (titleId: TamerTitleId) => void;
  onClaimChallenge?: (challengeId: string) => void;
  warpMilestones?: WarpMilestoneState;
  battleStreak?: BattleStreakState;
  trainingStreakCount?: number;
  stampState?: StampCardState;
  favoritesDiscovery?: FavoritesDiscoveryState;
}

export const TamerRankModal: React.FC<TamerRankModalProps> = ({
  isOpen,
  onClose,
  pet,
  onOpenShop,
  onOpenRoom,
  onOpenAdventure,
  onEquipTitle,
  onClaimChallenge,
  warpMilestones,
  battleStreak,
  trainingStreakCount = 0,
  stampState,
  favoritesDiscovery,
}) => {
  const goBack = useModalBack();
  const [tab, setTab] = useState<TamerRankTabId>('rank');

  const progress = useMemo(() => computeTamerRankProgress(pet), [pet]);
  const mastery = useMemo(() => getMasteryState(pet), [pet]);
  const unlockedTitles = useMemo(() => getUnlockedTitleIds(pet), [pet]);
  const equippedTitle = pet.companionSystems?.equippedTitle || 'digital_rookie';
  const battleMastery = useMemo(() => getBattleExpMasteryRank(pet.battleExp), [pet.battleExp]);
  const hwBonuses = useMemo(() => getHardwareModBonuses(pet), [pet]);
  const unlockedCrestNodes = useMemo(() => getUnlockedCrestNodes(pet), [pet]);
  const masteredMoveCount = useMemo(() => {
    const prof = pet.companionSystems?.moveProficiency || {};
    return Object.values(prof).filter((uses) => getMoveMasteryInfo(uses).level >= 2).length;
  }, [pet.companionSystems?.moveProficiency]);

  const readyChallengeCount = useMemo(() => {
    return MASTERY_CHALLENGES.filter((ch) => {
      const current = ch.getProgress(pet);
      return !mastery.claimedChallengeIds.includes(ch.id) && current >= ch.target;
    }).length;
  }, [pet, mastery.claimedChallengeIds]);

  const trophyCategories = useMemo<TrophyCategory[]>(() => {
    const miniGameMedalsCount = LCD_THEME_SPECS.filter((l) => hasMiniGameMedalForTheme(l, pet)).length;
    const activeFavs = getSpeciesFavorites(pet.currentSpeciesId);
    const discoveredFavFood = Boolean(favoritesDiscovery?.foods.includes(pet.currentSpeciesId));
    const discoveredFavScene = Boolean(favoritesDiscovery?.scenes.includes(pet.currentSpeciesId));
    const discoveredFoodTotal = favoritesDiscovery?.foods.length ?? 0;
    const unlockedSpeciesCount = (pet.unlockedSpeciesIds || []).length;
    const ownedRelicsCount = (pet.ownedSpecialItems || []).length;
    const furnitureCount = (pet.placedFurniture || []).length;
    const bondScore = Math.max(0, pet.tamerProfile?.bondScore ?? 0);
    const totalWins = Math.max(pet.lifetimeBattlesWon ?? 0, pet.battlesWon ?? 0);
    const spireFloor = pet.companionSystems?.spireRecord?.bestFloor ?? 0;
    const gpTitles = pet.companionSystems?.grandPrixTitlesWon ?? 0;
    const trialsCleared = pet.companionSystems?.trialsCleared ?? 0;
    const raidProgress =
      (pet.companionSystems?.weeklyRaid?.attempts ?? 0) +
      (pet.companionSystems?.weeklyRaid?.clears ?? 0);
    const fishingCatches = pet.companionSystems?.fishingRecord?.totalCatches ?? 0;
    const excavationRuns = pet.companionSystems?.excavationRecord?.runsCompleted ?? 0;
    const ownedChipsCount = (pet.companionSystems?.ownedChips || []).length;
    const stamps = stampState?.stamps ?? 0;
    const overclockCount = pet.companionSystems?.overclockState?.triggeredCount ?? 0;

    return [
      {
        id: 'caring',
        title: 'Caring',
        accentClass: 'text-pink-300',
        headerBorderClass: 'border-pink-500/35',
        icon: <Heart className="w-4 h-4 text-pink-400 shrink-0" />,
        items: [
          {
            id: 'stamp_star',
            label: '7-Day Stamp Star',
            detail: `${stamps}/7 stamps on current card`,
            unlocked: stamps >= 7,
          },
          {
            id: 'hot_streak',
            label: 'Hot Streak Champ',
            detail: `${trainingStreakCount} consecutive training days`,
            unlocked: trainingStreakCount >= 3,
          },
          {
            id: 'fav_food',
            label: 'Favorite Snack Found',
            detail: discoveredFavFood
              ? `Loves ${activeFavs.food.toUpperCase()}!`
              : 'Try feeding different foods',
            unlocked: discoveredFavFood,
          },
          {
            id: 'fav_scene',
            label: 'Favorite Scene Found',
            detail: discoveredFavScene
              ? `Feels at home in ${LCD_THEME_SPECS.find((l) => l.id === activeFavs.sceneId)?.name || activeFavs.sceneId}`
              : 'Travel scenes to discover it',
            unlocked: discoveredFavScene,
          },
          {
            id: 'cozy_sanctuary',
            label: 'Cozy Sanctuary',
            detail: `${Math.min(5, furnitureCount)}/5 furniture placed in Digi-Room`,
            unlocked: furnitureCount >= 5,
          },
          {
            id: 'bond_devoted',
            label: 'Devoted Partner',
            detail: `Bond Score ${bondScore}/200`,
            unlocked: bondScore >= 200,
          },
          {
            id: 'gourmet_scout',
            label: 'Snack Historian',
            detail: `${discoveredFoodTotal}/3 favorite foods discovered`,
            unlocked: discoveredFoodTotal >= 3,
          },
        ],
      },
      {
        id: 'battling',
        title: 'Battling',
        accentClass: 'text-amber-300',
        headerBorderClass: 'border-amber-500/35',
        icon: <Swords className="w-4 h-4 text-amber-400 shrink-0" />,
        items: [
          {
            id: 'rival_champ',
            label: 'Walk-In Rival Champ',
            detail: `${battleStreak?.rivalWins ?? 0} rival duel wins`,
            unlocked: (battleStreak?.rivalWins ?? 0) >= 1,
          },
          {
            id: 'win_streak',
            label: 'Win Streak Contender',
            detail: `Best ${battleStreak?.bestStreak ?? 0} · ${getWinStreakTitle(battleStreak?.currentStreak ?? 0)}`,
            unlocked: (battleStreak?.bestStreak ?? 0) >= 3,
          },
          {
            id: 'seasoned_victor',
            label: 'Seasoned Victor',
            detail: `${totalWins + mastery.ghostWins}/12 total battle victories`,
            unlocked: totalWins + mastery.ghostWins >= 12,
          },
          {
            id: 'rhythm_battle',
            label: 'Rhythm of Battle',
            detail: `${mastery.perfectCombos}/15 Perfect Timing hits`,
            unlocked: mastery.perfectCombos >= 15,
          },
          {
            id: 'spire_climber',
            label: 'Dark Spire Climber',
            detail: `Best Floor ${spireFloor}/6 in Infinity Spire`,
            unlocked: spireFloor >= 6,
          },
          {
            id: 'grand_prix',
            label: 'Grand Prix Champion',
            detail: `${gpTitles} Grand Prix tournament title${gpTitles === 1 ? '' : 's'}`,
            unlocked: gpTitles >= 1,
          },
          {
            id: 'trial_conqueror',
            label: 'Trial Conqueror',
            detail: `${trialsCleared}/1 Elemental Trial cleared`,
            unlocked: trialsCleared >= 1,
          },
          {
            id: 'boss_breaker',
            label: 'Boss Breaker',
            detail: `${raidProgress}/2 Weekly Raid battles`,
            unlocked: raidProgress >= 2,
          },
          {
            id: 'mastered_move',
            label: 'Technique Virtuoso',
            detail: `${masteredMoveCount}/1 move mastered to Lv.2+`,
            unlocked: masteredMoveCount >= 1,
          },
        ],
      },
      {
        id: 'digidex',
        title: 'Digidex',
        accentClass: 'text-cyan-300',
        headerBorderClass: 'border-cyan-500/35',
        icon: <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />,
        items: [
          {
            id: 'dex_15',
            label: 'Data Collector',
            detail: `${unlockedSpeciesCount}/15 species registered`,
            unlocked: unlockedSpeciesCount >= 15,
          },
          {
            id: 'dex_35',
            label: 'Digidex Scholar',
            detail: `${unlockedSpeciesCount}/35 species registered`,
            unlocked: unlockedSpeciesCount >= 35,
          },
          {
            id: 'dex_65',
            label: 'Digidex Master',
            detail: `${unlockedSpeciesCount}/65 species registered`,
            unlocked: unlockedSpeciesCount >= 65,
          },
          {
            id: 'relic_hunter',
            label: 'Relic Hunter',
            detail: `${ownedRelicsCount}/3 Crests & Digi-Eggs found`,
            unlocked: ownedRelicsCount >= 3,
          },
          {
            id: 'crest_scholar',
            label: 'Crest Scholar',
            detail: `${unlockedCrestNodes.length}/1 Crest Mastery node unlocked`,
            unlocked: unlockedCrestNodes.length >= 1,
          },
        ],
      },
      {
        id: 'exploration',
        title: 'Exploration',
        accentClass: 'text-emerald-300',
        headerBorderClass: 'border-emerald-500/35',
        icon: <Compass className="w-4 h-4 text-emerald-400 shrink-0" />,
        items: [
          {
            id: 'biome_medals',
            label: 'Mini-Game Medals',
            detail: `${miniGameMedalsCount} biome medals earned`,
            unlocked: miniGameMedalsCount > 0,
          },
          {
            id: 'adventure_zones',
            label: 'Zone Pathfinder',
            detail: `${progress.zonesCleared}/${progress.totalZones} Adventure zones cleared`,
            unlocked: progress.zonesCleared >= 1,
          },
          {
            id: 'data_runner',
            label: 'Zero-Lag Dash',
            detail: `Best Data Dash score: ${mastery.dataDashBestScore}/450`,
            unlocked: mastery.dataDashBestScore >= 450,
          },
          {
            id: 'plaza_envoy',
            label: 'Digital Diplomat',
            detail: `${mastery.plazaVisits + mastery.ghostWins}/3 Plaza visits or Ghost Spars`,
            unlocked: mastery.plazaVisits + mastery.ghostWins >= 3,
          },
          {
            id: 'angler',
            label: 'Digital Angler',
            detail: `${fishingCatches}/5 fish caught`,
            unlocked: fishingCatches >= 5,
          },
          {
            id: 'excavator',
            label: 'Ruins Excavator',
            detail: `${excavationRuns}/1 excavation completed`,
            unlocked: excavationRuns >= 1,
          },
        ],
      },
      {
        id: 'special',
        title: 'Special & Milestones',
        accentClass: 'text-violet-300',
        headerBorderClass: 'border-violet-500/35',
        icon: <Sparkles className="w-4 h-4 text-violet-400 shrink-0" />,
        items: [
          {
            id: 'warp_pioneer',
            label: 'Warp Pioneer',
            detail: `${warpMilestones?.totalWarps ?? 0} Battle Warp Digivolutions triggered`,
            unlocked: (warpMilestones?.totalWarps ?? 0) >= 1,
          },
          {
            id: 'gold_crest',
            label: 'Gold Crest Master',
            detail: warpMilestones?.goldCrestUnlocked
              ? '3+ Mega Warps unlocked!'
              : `${warpMilestones?.megaWarps ?? 0}/${WARP_MEGA_BADGE_TARGET} Mega Warps`,
            unlocked: Boolean(warpMilestones?.goldCrestUnlocked),
          },
          {
            id: 'chip_architect',
            label: 'Firmware Architect',
            detail: `${ownedChipsCount}/3 tactical Digi-Chips owned`,
            unlocked: ownedChipsCount >= 3,
          },
          {
            id: 'mod_tinkerer',
            label: 'Hardware Tinkerer',
            detail: `${hwBonuses.totalModLevels} total Body Mod levels installed`,
            unlocked: hwBonuses.totalModLevels >= 1,
          },
          {
            id: 'overclock_surge',
            label: 'X-Overclock Ignited',
            detail: `${overclockCount} Overclock awakening${overclockCount === 1 ? '' : 's'} triggered`,
            unlocked: overclockCount >= 1,
          },
        ],
      },
    ];
  }, [pet, progress, mastery, hwBonuses, unlockedCrestNodes, masteredMoveCount, warpMilestones, battleStreak, trainingStreakCount, stampState, favoritesDiscovery]);

  const totalTrophies = trophyCategories.reduce((sum, c) => sum + c.items.length, 0);
  const unlockedTrophies = trophyCategories.reduce(
    (sum, c) => sum + c.items.filter((i) => i.unlocked).length,
    0
  );

  if (!isOpen) return null;

  const { currentTier, nextTier } = progress;

  return (
    <div
      onClick={onClose}
      className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/90 backdrop-blur-md android-safe-modal"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        data-dv-accent="amber" className="dv-modal-card relative w-full max-w-3xl bg-slate-900 border-2 border-amber-500/45 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() =>
                goBack(() => {
                  sound.playButton();
                  onClose();
                })
              }
              className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h3 className="font-chakra font-bold text-white text-lg truncate">
                TAMER RANK, MASTERY &amp; TROPHIES
              </h3>
              <p className="text-slate-400 text-xs truncate">
                Rank progression, Battle Mastery Tier {battleMastery.roman}, titles &amp; Trophy Hall ({unlockedTrophies}/{totalTrophies})
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            className="dv-modal-close min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close Tamer Rank"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 mt-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('rank');
            }}
            className={`min-h-[38px] px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
              tab === 'rank'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            <span>Rank Ladder</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('mastery');
            }}
            className={`min-h-[38px] px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
              tab === 'mastery'
                ? 'bg-orange-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Swords className="w-3.5 h-3.5 shrink-0" />
            <span>Mastery {battleMastery.roman}</span>
            {readyChallengeCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-rose-500 text-white font-pixel text-[8px] font-bold">
                {readyChallengeCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('trophies');
            }}
            className={`min-h-[38px] px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
              tab === 'trophies'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>Trophies ({unlockedTrophies})</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto space-y-4 py-3 pr-0.5">
          {/* ==================== RANK LADDER ==================== */}
          {tab === 'rank' && (
            <>
              <div
                className={`p-4 rounded-2xl border ${currentTier.borderClass} ${currentTier.bgClass} space-y-3`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{currentTier.badge}</span>
                    <div>
                      <div className="font-pixel text-[10px] text-slate-300">
                        CURRENT RANK · {progress.rank} / {TAMER_RANK_TIERS.length}
                      </div>
                      <div className={`font-chakra font-bold text-xl ${currentTier.accentClass}`}>
                        {currentTier.title}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-pixel text-[10px] text-slate-400">TAMER SCORE</div>
                    <div className="font-chakra font-bold text-2xl text-white tabular-nums">
                      {progress.score} <span className="text-xs text-amber-300">PTS</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-chakra text-slate-300">
                      <Swords className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>Total Battles Won</span>
                    </div>
                    <span className="font-pixel text-xs text-cyan-300 tabular-nums font-bold">
                      {progress.battlesWon}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-chakra text-slate-300">
                      <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Zones Cleared</span>
                    </div>
                    <span className="font-pixel text-xs text-emerald-300 tabular-nums font-bold">
                      {progress.zonesCleared}/{progress.totalZones}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-chakra text-slate-200 tabular-nums">
                    <span>
                      {nextTier
                        ? `Next: Rank ${nextTier.rank} · ${nextTier.title}`
                        : 'Maximum Sovereign Tamer Rank Reached'}
                    </span>
                    <span className="font-pixel text-[10px] text-amber-300">
                      {nextTier ? `${progress.pointsToNext} PTS NEEDED` : 'MAX RANK'}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-950/90 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${currentTier.barClass}`}
                      style={{ width: `${progress.progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  {onOpenShop && (
                    <button
                      onClick={() => {
                        sound.playButton();
                        onClose();
                        onOpenShop();
                      }}
                      className="min-h-[44px] px-2.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 font-pixel text-[9px] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                      <span>SHOP</span>
                    </button>
                  )}
                  {onOpenRoom && (
                    <button
                      onClick={() => {
                        sound.playButton();
                        onClose();
                        onOpenRoom();
                      }}
                      className="min-h-[44px] px-2.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 font-pixel text-[9px] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Home className="w-3.5 h-3.5 shrink-0" />
                      <span>MY ROOM</span>
                    </button>
                  )}
                  {onOpenAdventure && (
                    <button
                      onClick={() => {
                        sound.playButton();
                        onClose();
                        onOpenAdventure();
                      }}
                      className="min-h-[44px] px-2.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-200 font-pixel text-[9px] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Compass className="w-3.5 h-3.5 shrink-0" />
                      <span>ADVENTURE</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h4 className="font-pixel text-[10px] text-slate-300 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    <span>TAMER RANK LADDER &amp; UNLOCKS</span>
                  </h4>
                  <span className="font-chakra text-[11px] text-slate-400">
                    Wins +{POINTS_PER_BATTLE_WIN} · Zones +{POINTS_PER_ZONE_CLEAR}
                  </span>
                </div>

                {TAMER_RANK_TIERS.map((tier) => {
                  const isUnlocked = progress.rank >= tier.rank;
                  const isCurrent = progress.rank === tier.rank;
                  return (
                    <div
                      key={tier.rank}
                      className={`p-3.5 rounded-2xl border transition-all ${
                        isCurrent
                          ? `${tier.bgClass} ${tier.borderClass} shadow-lg`
                          : isUnlocked
                          ? 'bg-slate-950/85 border-emerald-500/35'
                          : 'bg-slate-950/60 border-slate-800/90 opacity-85'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-lg shrink-0">
                            {tier.badge}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`font-chakra font-bold text-sm sm:text-base ${tier.accentClass}`}>
                                Rank {tier.rank} · {tier.title}
                              </span>
                              {isCurrent && (
                                <span className="font-pixel text-[8px] px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-bold">
                                  CURRENT
                                </span>
                              )}
                            </div>
                            <div className="font-pixel text-[9px] text-slate-400 tabular-nums">
                              {tier.minScore === 0
                                ? 'Starter Rank'
                                : `Requires ${tier.minScore} Tamer Score`}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {isUnlocked ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-pixel text-[9px]">
                              <Check className="w-3 h-3" />
                              <span>UNLOCKED</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 font-pixel text-[9px] tabular-nums">
                              <Lock className="w-3 h-3" />
                              <span>{tier.minScore - progress.score} PTS LEFT</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <ul className="space-y-1 pl-11 text-xs font-chakra text-slate-300">
                        {tier.unlockSummary.map((line, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className={isUnlocked ? 'text-emerald-400' : 'text-slate-500'}>
                              •
                            </span>
                            <span className={isUnlocked ? 'text-slate-200' : 'text-slate-400'}>
                              {line}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* ==================== BATTLE MASTERY ==================== */}
          {tab === 'mastery' && (
            <div className="space-y-4">
              {/* Battle EXP Combat Mastery Rank */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-950/55 via-slate-950 to-amber-950/40 border border-orange-400/45 space-y-3 tabular-nums">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Swords className="w-5 h-5 text-orange-300 shrink-0" />
                    <div>
                      <div className="text-[11px] font-chakra text-orange-300 font-bold uppercase tracking-wider">
                        Battle EXP Combat Mastery
                      </div>
                      <h4 className="font-chakra font-bold text-white text-base">
                        Tier {battleMastery.roman} · {battleMastery.title}
                      </h4>
                    </div>
                  </div>
                  <div className="text-right text-xs font-chakra">
                    <div className="font-bold text-amber-300">
                      {battleMastery.currentExp.toLocaleString()} Battle EXP
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {battleMastery.nextExp !== null
                        ? `Next Tier at ${battleMastery.nextExp.toLocaleString()} EXP`
                        : 'Max Combat Rank'}
                    </div>
                  </div>
                </div>

                <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-[width] duration-500"
                    style={{ width: `${battleMastery.progressPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-chakra">
                  <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-[10px] text-slate-400">ATK / DEF / SPD</div>
                    <div className="font-bold text-emerald-300">
                      +{Math.round(battleMastery.statBoostPct * 100)}%
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Crit Bonus</div>
                    <div className="font-bold text-amber-300">
                      +{Math.round(battleMastery.critBonus * 100)}%
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Start MP Bonus</div>
                    <div className="font-bold text-cyan-300">+{battleMastery.startMpBonus} MP</div>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Attack Slots</div>
                    <div className="font-bold text-white">{battleMastery.maxEquippedAttacks} Slots</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-chakra text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{battleMastery.unlockNote}</span>
                  </span>
                  <span className="text-cyan-300 font-semibold tabular-nums">
                    Mastered Moves (Lv.2+): {masteredMoveCount} · Trials Cleared:{' '}
                    {pet.companionSystems?.trialsCleared ?? 0}
                  </span>
                </div>
              </div>

              {/* Equippable Tamer Titles */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-chakra font-bold text-amber-300">
                  <Award className="w-4 h-4 shrink-0" />
                  <span>
                    Equippable Tamer Titles ({unlockedTitles.length}/{TAMER_TITLES.length} Unlocked)
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {TAMER_TITLES.map((titleSpec) => {
                    const isUnlocked = unlockedTitles.includes(titleSpec.id);
                    const isActive = equippedTitle === titleSpec.id;
                    const perkSpec = TAMER_TITLE_PERKS[titleSpec.id];
                    return (
                      <button
                        key={titleSpec.id}
                        type="button"
                        disabled={!isUnlocked || !onEquipTitle}
                        onClick={() => {
                          sound.playButton();
                          onEquipTitle?.(titleSpec.id);
                        }}
                        title={`${titleSpec.description} · Passive Perk: ${perkSpec?.shortLabel || ''}`}
                        className={`p-2.5 rounded-xl border text-left transition-colors ${
                          isActive
                            ? 'bg-amber-500/20 border-amber-400 text-white cursor-pointer'
                            : isUnlocked
                            ? 'bg-slate-900 border-slate-700 hover:border-amber-400/60 text-slate-200 cursor-pointer'
                            : 'bg-slate-950 border-slate-800/70 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        <div
                          className={`text-xs font-chakra font-bold truncate ${
                            isUnlocked ? titleSpec.accentClass : 'text-slate-600'
                          }`}
                        >
                          {titleSpec.label}
                        </div>
                        <div className="text-[10px] font-chakra text-emerald-300/90 font-semibold truncate mt-0.5">
                          {perkSpec?.shortLabel}
                        </div>
                        <div className="text-[10px] font-chakra text-slate-400 truncate mt-0.5">
                          {isActive
                            ? 'Equipped'
                            : isUnlocked
                            ? 'Unlocked · Tap to display'
                            : titleSpec.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mastery Challenges */}
              <div className="space-y-2.5">
                {MASTERY_CHALLENGES.map((ch) => {
                  const current = Math.min(ch.target, ch.getProgress(pet));
                  const pct = Math.round((current / Math.max(1, ch.target)) * 100);
                  const claimed = mastery.claimedChallengeIds.includes(ch.id);
                  const ready = !claimed && current >= ch.target;

                  return (
                    <div
                      key={ch.id}
                      className={`p-3.5 rounded-2xl bg-slate-950/80 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        ready ? 'border-amber-400/60' : 'border-slate-800'
                      }`}
                    >
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 text-xs font-chakra">
                          <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="font-bold text-white">{ch.title}</span>
                          <span className="text-slate-400 tabular-nums">
                            {current}/{ch.target}
                          </span>
                        </div>
                        <p className="text-xs font-chakra text-slate-400">{ch.description}</p>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-indigo-400 to-amber-400"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!ready || !onClaimChallenge}
                        onClick={() => {
                          sound.playSuccess();
                          onClaimChallenge?.(ch.id);
                        }}
                        className={`min-h-[42px] px-4 py-2 rounded-xl font-chakra font-bold text-xs shrink-0 flex items-center gap-1.5 tabular-nums ${
                          claimed
                            ? 'bg-emerald-950/60 border border-emerald-500/35 text-emerald-300'
                            : ready
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {claimed ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Claimed</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Claim +{ch.rewardBits} Bits</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TROPHY HALL ==================== */}
          {tab === 'trophies' && (
            <div className="space-y-4">
              {/* Overall Trophy Summary Bar */}
              <div className="p-3.5 rounded-2xl bg-slate-950/85 border border-amber-500/35 space-y-2 tabular-nums">
                <div className="flex items-center justify-between gap-2 text-xs font-chakra">
                  <span className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span>Complete Trophy Hall</span>
                  </span>
                  <span className="text-white font-bold">
                    {unlockedTrophies} / {totalTrophies} Earned
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-cyan-400 transition-[width] duration-500"
                    style={{
                      width: `${Math.round((unlockedTrophies / Math.max(1, totalTrophies)) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              {/* Categorized Trophy Sections */}
              {trophyCategories.map((cat) => {
                const catUnlocked = cat.items.filter((i) => i.unlocked).length;
                return (
                  <div key={cat.id} className="space-y-2">
                    <div
                      className={`flex items-center justify-between px-2 pb-1.5 border-b ${cat.headerBorderClass}`}
                    >
                      <div className={`flex items-center gap-2 font-chakra font-bold text-sm uppercase tracking-wider ${cat.accentClass}`}>
                        {cat.icon}
                        <span>{cat.title}</span>
                      </div>
                      <span className="font-pixel text-[9px] text-slate-400 tabular-nums">
                        {catUnlocked}/{cat.items.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {cat.items.map((item) => (
                        <div
                          key={item.id}
                          className={`rounded-xl border p-2.5 flex items-start gap-2.5 ${
                            item.unlocked
                              ? 'bg-amber-950/25 border-amber-400/55 text-amber-100'
                              : 'bg-slate-950/70 border-slate-800 text-slate-400 opacity-80'
                          }`}
                        >
                          <div
                            className={`p-1.5 rounded-lg border shrink-0 ${
                              item.unlocked
                                ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                                : 'bg-slate-900 border-slate-800 text-slate-500'
                            }`}
                          >
                            {item.unlocked ? (
                              <Award className="w-4 h-4" />
                            ) : (
                              <Lock className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-chakra font-bold text-xs truncate">
                              {item.label}
                            </div>
                            <div className="text-[10.5px] font-chakra text-slate-300 leading-snug">
                              {item.detail}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
