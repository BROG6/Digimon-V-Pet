import React, { useEffect, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { ArrowLeft, Award, Check, Clock, HeartPulse, Layers, Lock, X } from 'lucide-react';
import { CapsuleRewardResult, DigiChipId, PetState, ShopItemId } from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import { SHOP_DIGI_CHIPS } from '../utils/digiChipsAndMastery';
import {
  getDailyBlackMarketOffers,
  getPurchasedBlackMarketOfferIds,
} from '../utils/companionAddons';
import { getEffectiveBattleStats } from '../data/battleTechniques';
import {
  HEAL_ITEM_ORDER,
  HEAL_ITEM_SPECS,
  getEffectivePetCurrentHp,
  getHealAmountForTier,
  getRecoveryStockCount,
} from '../utils/carePacing';
import {
  PixelBananaIcon,
  PixelBerryIcon,
  PixelBroccoliIcon,
  PixelCarrotIcon,
  PixelChipIcon,
  PixelFishIcon,
  PixelMeatIcon,
  PixelMelonIcon,
  PixelMushroomIcon,
  PixelRecoveryDiskIcon,
  PixelSirloinIcon,
  PixelVitaminIcon,
} from './PixelItemIcons';
import { computeTamerRankProgress, getTamerRankTier } from '../utils/tamerRank';
import { sound } from '../utils/audio';

interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  onBuyItem: (itemId: ShopItemId, cost: number) => void;
  onOpenTamerRank?: () => void;
  onOpenMysteryCapsule?: () => CapsuleRewardResult | null;
  onBuyChip?: (chipId: DigiChipId) => void;
  onOpenMasteryChips?: () => void;
  onBuyBlackMarket?: (offerId: string) => void;
}

interface ShopCatalogItem {
  id: ShopItemId;
  name: string;
  category: string;
  description: string;
  price: number;
  rewardText: string;
  icon: React.ReactNode;
  minTamerRank: number;
  discountBadge?: string;
  requiresAlivePartner?: boolean;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  isOpen,
  onClose,
  pet,
  onBuyItem,
  onOpenTamerRank,
  onOpenMysteryCapsule,
  onBuyChip,
  onOpenMasteryChips,
  onBuyBlackMarket,
}) => {
  const goBack = useModalBack();
  const [shopTab, setShopTab] = useState<'deals' | 'food' | 'care' | 'gear'>('deals');
  const [capsuleState, setCapsuleState] = useState<'idle' | 'shaking' | 'revealed'>('idle');
  const [lastCapsuleReward, setLastCapsuleReward] = useState<CapsuleRewardResult | null>(null);
  const capsuleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (capsuleTimerRef.current) {
        window.clearTimeout(capsuleTimerRef.current);
        capsuleTimerRef.current = null;
      }
      setCapsuleState('idle');
      setLastCapsuleReward(null);
    }
    return () => {
      if (capsuleTimerRef.current) {
        window.clearTimeout(capsuleTimerRef.current);
        capsuleTimerRef.current = null;
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const CAPSULE_COST = 1200;
  const handleSpinCapsule = () => {
    if (!onOpenMysteryCapsule || capsuleState === 'shaking') return;
    if (pet.digiBits < CAPSULE_COST) {
      sound.playAlert();
      return;
    }
    sound.playButton();
    setCapsuleState('shaking');
    if (capsuleTimerRef.current) window.clearTimeout(capsuleTimerRef.current);
    capsuleTimerRef.current = window.setTimeout(() => {
      capsuleTimerRef.current = null;
      const result = onOpenMysteryCapsule();
      if (result) {
        sound.playSuccess();
        setLastCapsuleReward(result);
        setCapsuleState('revealed');
      } else {
        sound.playAlert();
        setCapsuleState('idle');
      }
    }, 550);
  };

  const rankProgress = computeTamerRankProgress(pet);
  const partnerUnavailable = Boolean(pet.isDead || pet.isFrozen || pet.stage === 'egg');
  const currentSpecies = DIGIMON_DATABASE[pet.currentSpeciesId];
  const maxHp = getEffectiveBattleStats(pet, currentSpecies).maxHp;
  const currentHp = getEffectivePetCurrentHp(pet, maxHp);
  const hpPct = maxHp > 0 ? Math.round((currentHp / maxHp) * 100) : 100;

  const foodItems: ShopCatalogItem[] = (
    [
      {
        id: 'meat',
        name: 'Big Meat',
        category: 'Food',
        description: 'Classic Digital Monster meat. Satisfies +25 hunger and adds +2g healthy weight.',
        price: 175,
        rewardText: '+1 Big Meat',
        icon: <PixelMeatIcon className="w-8 h-8" />,
        minTamerRank: 1,
      },
      {
        id: 'meat_bundle',
        name: 'Meat Pack (x5)',
        category: 'Food',
        description: 'Bulk butcher box of 5 Big Meats for growing Digimon! Saves 100 Bits.',
        price: 775,
        rewardText: '+5 Big Meats',
        icon: (
          <div className="relative flex items-center justify-center">
            <PixelMeatIcon className="w-8 h-8" />
            <span className="absolute -bottom-1 -right-1.5 text-[8px] font-pixel bg-amber-500 text-slate-950 px-1 rounded font-bold">
              x5
            </span>
          </div>
        ),
        discountBadge: 'SAVE 100',
        minTamerRank: 1,
      },
      {
        id: 'fresh_fish',
        name: 'Fresh Digi-Fish',
        category: 'Food',
        description: 'Sparkling lake fish (+30 Hunger, +10 Energy, +18 Happiness, +2g Weight). Also caught in Digital Lake Fishing!',
        price: 260,
        rewardText: '+1 Digi-Fish',
        icon: <PixelFishIcon className="w-8 h-8" />,
        minTamerRank: 1,
      },
      {
        id: 'produce_crate',
        name: 'Garden Produce Crate',
        category: 'Food',
        description: 'Fresh harvest bundle with veggies & fruit: 2 Carrots, 2 Broccoli, 2 Bananas, and 2 juicy Melon slices!',
        price: 1360,
        rewardText: '+2 Each Veggie & Fruit',
        icon: (
          <div className="grid grid-cols-2 gap-0.5">
            <PixelCarrotIcon className="w-4 h-4" />
            <PixelBroccoliIcon className="w-4 h-4" />
            <PixelBananaIcon className="w-4 h-4" />
            <PixelMelonIcon className="w-4 h-4" />
          </div>
        ),
        discountBadge: 'HARVEST PACK',
        minTamerRank: 1,
      },
      {
        id: 'sirloin',
        name: 'Prime Sirloin',
        category: 'Food',
        description: 'Double Meat deluxe steak (+50 Hunger, +4g Weight, +20 Happiness). Also drops from Ultimates & Megas!',
        price: 1200,
        rewardText: '+1 Prime Sirloin (2x Meat)',
        icon: <PixelSirloinIcon className="w-8 h-8" />,
        minTamerRank: 2,
      },
      {
        id: 'forage_basket',
        name: 'Trail Ration Crate',
        category: 'Food',
        description: 'Explorer bundle containing 2 Digi-Mushrooms & 2 sweet Digi-Berries for quick Energy & Mood.',
        price: 1900,
        rewardText: '+2 Mushrooms & +2 Berries',
        icon: (
          <div className="flex items-center -space-x-1">
            <PixelMushroomIcon className="w-6 h-6" />
            <PixelBerryIcon className="w-6 h-6" />
          </div>
        ),
        minTamerRank: 2,
      },
    ] as ShopCatalogItem[]
  ).filter((item) => rankProgress.rank >= item.minTamerRank);

  const recoveryItems: (ShopCatalogItem & { ownedStock: number })[] = HEAL_ITEM_ORDER.map((tier) => {
    const spec = HEAL_ITEM_SPECS[tier];
    const healAmt = getHealAmountForTier(tier, maxHp);
    const mpNote = spec.mpPercent >= 1 ? ' + 100% MP' : spec.mpPercent > 0 ? ` + ${Math.round(spec.mpPercent * 100)}% MP` : '';
    const cureNote = spec.curesSickness ? ' + Cure' : '';
    return {
      id: spec.id,
      name: `${spec.name} (${spec.tierLabel})`,
      category: 'Healing Items',
      description: spec.description,
      price: spec.price,
      rewardText: `+1 ${spec.shortName} · Restores ${spec.hpPercent >= 1 ? '100%' : `${healAmt}`} HP${mpNote}${cureNote}`,
      icon: <PixelRecoveryDiskIcon tier={tier} className="w-8 h-8" />,
      minTamerRank: 1,
      ownedStock: getRecoveryStockCount(pet, tier),
    };
  });

  const healingCareItems: ShopCatalogItem[] = (
    [
      {
        id: 'medicine',
        name: 'Digital Antivirus',
        category: 'Healing Items',
        description: 'Emergency antidote formula to cure virus infections and sickness instantly.',
        price: 375,
        rewardText: 'Cures sickness + cleans viruses',
        icon: '🩹',
        minTamerRank: 1,
      },
      {
        id: 'vitamin',
        name: 'Digi-Vitamin',
        category: 'Healing Items',
        description: 'Light supplement. Builds Strength, restores +5 Energy, and cures sickness (overusing makes your partner sick!).',
        price: 300,
        rewardText: '+1 Vitamin',
        icon: <PixelVitaminIcon className="w-7 h-7" />,
        minTamerRank: 1,
      },
      {
        id: 'vitamin_bundle',
        name: 'Vitamin Pack (x5)',
        category: 'Healing Items',
        description: 'Training pack with 5 capsules (+5 Energy each). Pace doses — too many at once causes tummy sickness!',
        price: 1325,
        rewardText: '+5 Vitamins',
        icon: (
          <div className="relative flex items-center justify-center">
            <PixelVitaminIcon className="w-7 h-7" />
            <span className="absolute -bottom-1 -right-1.5 text-[8px] font-pixel bg-purple-400 text-slate-950 px-1 rounded font-bold">
              x5
            </span>
          </div>
        ),
        discountBadge: 'VALUE PACK',
        minTamerRank: 1,
      },
      ...recoveryItems,
      {
        id: 'training_chip',
        name: 'Gym Mastery Chip',
        category: 'Care & Boosts',
        description: 'Instant combat data upload for your active partner. Permanently sharpens RPG battle stats.',
        price: 6250,
        rewardText: 'Instant: +6 OFF/DEF, +4 SPD/BRN, +2 Effort, +25 Battle EXP',
        icon: <PixelChipIcon category="Utility" className="w-8 h-8" />,
        minTamerRank: 3,
        requiresAlivePartner: true,
      },
      {
        id: 'miracle_elixir',
        name: 'Royal Miracle Elixir',
        category: 'Healing Items',
        description: 'Golden recovery tonic that fully restores Battle HP, Hunger & Energy, cures sickness, and boosts DP.',
        price: 8750,
        rewardText: 'Instant: 100% Battle HP, Hunger & Energy, Cure, +30 Happy, +15 DP',
        icon: '⚗️',
        minTamerRank: 4,
        requiresAlivePartner: true,
      },
      {
        id: 'sovereign_core',
        name: 'Sovereign Data Core',
        category: 'Care & Boosts',
        description: 'Mythic battle kernel crafted for Master Tamers. Dramatically empowers all RPG combat attributes.',
        price: 17000,
        rewardText: 'Instant: +12 All RPG Stats, +15 STR, +30 DP, +100 Battle EXP',
        icon: '💠',
        minTamerRank: 5,
        requiresAlivePartner: true,
      },
    ] as ShopCatalogItem[]
  ).filter((item) => rankProgress.rank >= item.minTamerRank);

  const handlePurchase = (item: ShopCatalogItem) => {
    const rankUnlocked = rankProgress.rank >= item.minTamerRank;
    if (!rankUnlocked) {
      sound.playAlert();
      return;
    }
    if (item.requiresAlivePartner && partnerUnavailable) {
      sound.playAlert();
      return;
    }
    if (pet.digiBits < item.price) {
      sound.playAlert();
      return;
    }
    sound.playEat();
    onBuyItem(item.id, item.price);
  };

  const renderCatalogCard = (item: ShopCatalogItem) => {
    const rankTier = getTamerRankTier(item.minTamerRank);
    const isRankUnlocked = rankProgress.rank >= item.minTamerRank;
    const blockedByPartnerState = Boolean(item.requiresAlivePartner && partnerUnavailable);
    const canAfford = pet.digiBits >= item.price;
    const canBuy = isRankUnlocked && canAfford && !blockedByPartnerState;

    return (
      <div
        key={item.id}
        className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
          !isRankUnlocked
            ? 'bg-slate-950/55 border-slate-800/80 opacity-85'
            : 'bg-slate-950/85 border-slate-800 hover:border-amber-500/45'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-12 h-12 rounded-xl border flex items-center justify-center text-2xl shrink-0 ${
              isRankUnlocked
                ? 'bg-slate-800/80 border-slate-700'
                : 'bg-slate-900 border-slate-800 grayscale opacity-70'
            }`}
          >
            {item.icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-chakra font-bold text-white text-sm sm:text-base">
                {item.name}
              </h4>
              {item.discountBadge && (
                <span className="font-pixel text-[8px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/40">
                  {item.discountBadge}
                </span>
              )}
              {'ownedStock' in item && typeof (item as { ownedStock?: number }).ownedStock === 'number' && (
                <span className="font-pixel text-[8px] bg-emerald-500/15 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/35 tabular-nums">
                  OWNED: x{(item as { ownedStock: number }).ownedStock}
                </span>
              )}
              {item.minTamerRank > 1 && isRankUnlocked && (
                <span
                  className={`font-pixel text-[8px] px-1.5 py-0.5 rounded border inline-flex items-center gap-1 ${rankTier.bgClass} ${rankTier.borderClass} ${rankTier.accentClass}`}
                >
                  <span>RANK {item.minTamerRank}</span>
                </span>
              )}
            </div>
            <p className="text-slate-400 text-xs mt-0.5 max-w-md">{item.description}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 font-pixel text-[10px]">
              <span className={isRankUnlocked ? 'text-emerald-400' : 'text-slate-500'}>
                {item.rewardText}
              </span>
              {!isRankUnlocked && (
                <span className="text-amber-300/90">
                  Requires Rank {item.minTamerRank} ({rankTier.title})
                </span>
              )}
              {isRankUnlocked && blockedByPartnerState && (
                <span className="text-rose-300">
                  Requires hatched &amp; active Digimon
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <span className="font-pixel text-xs text-amber-300 font-bold whitespace-nowrap tabular-nums">
            🪙 {item.price} BITS
          </span>
          {isRankUnlocked ? (
            <button
              disabled={!canBuy}
              onClick={() => handlePurchase(item)}
              className="min-h-[38px] bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-pixel text-[10px] px-3.5 py-2 rounded-xl font-bold whitespace-nowrap active:scale-95 transition-transform flex items-center gap-1 shadow-md shadow-amber-500/20 cursor-pointer"
            >
              <span>{item.requiresAlivePartner ? 'APPLY' : 'BUY'}</span>
            </button>
          ) : (
            <div className="min-h-[38px] px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-400 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap">
              <Lock className="w-3 h-3" />
              <span>RANK {item.minTamerRank}</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      onClick={onClose}
      className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/90 backdrop-blur-md android-safe-modal"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        data-dv-accent="amber" className="dv-modal-card relative w-full max-w-2xl bg-slate-900 border-2 border-amber-500/50 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => goBack(() => {
                sound.playButton();
                onClose();
              })}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h3 className="font-chakra font-bold text-white text-lg truncate">
                FILE CITY ITEM BAZAAR
              </h3>
              <p className="text-slate-400 text-xs truncate">
                Core supplies &amp; Tamer Rank exclusive gear
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/90 rounded-xl font-pixel text-xs text-amber-300 border border-amber-500/40 tabular-nums whitespace-nowrap">
              <span>🪙</span>
              <span className="font-bold">{pet.digiBits}</span>
            </div>
            <button
              onClick={onClose}
              className="dv-modal-close min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close Shop"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tamer Rank Banner */}
        <button
          type="button"
          onClick={() => {
            if (!onOpenTamerRank) return;
            sound.playButton();
            onClose();
            onOpenTamerRank();
          }}
          className={`mt-3 p-2.5 rounded-2xl border ${rankProgress.currentTier.borderClass} ${rankProgress.currentTier.bgClass} flex items-center justify-between gap-2 text-left shrink-0 ${
            onOpenTamerRank ? 'cursor-pointer hover:brightness-110 transition-all' : 'cursor-default'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg shrink-0">{rankProgress.badge}</span>
            <div className="min-w-0">
              <div className={`font-chakra font-bold text-sm truncate ${rankProgress.currentTier.accentClass}`}>
                Rank {rankProgress.rank} · {rankProgress.title}
              </div>
              <div className="text-[11px] font-chakra text-slate-300 truncate tabular-nums">
                {rankProgress.nextTier
                  ? `${rankProgress.pointsToNext} pts to Rank ${rankProgress.nextTier.rank} (${rankProgress.nextTier.title})`
                  : 'All Tamer Rank exclusives unlocked!'}
              </div>
            </div>
          </div>
          {onOpenTamerRank && (
            <span className="font-pixel text-[9px] text-amber-300 shrink-0 whitespace-nowrap flex items-center gap-1">
              <Award className="w-3.5 h-3.5" />
              <span>RANKS »</span>
            </span>
          )}
        </button>

        {/* Current Supplies Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 py-2.5 border-b border-slate-800/60 font-pixel text-[9px] shrink-0">
          <div className="bg-slate-950/80 p-2 rounded-xl border border-emerald-500/30 flex items-center justify-between gap-1">
            <span className="text-emerald-300 inline-flex items-center gap-1 truncate">
              <HeartPulse className="w-3.5 h-3.5 shrink-0" /> HP
            </span>
            <span className={`font-bold tabular-nums ${hpPct <= 30 ? 'text-rose-400' : 'text-emerald-300'}`}>
              {currentHp}/{maxHp}
            </span>
          </div>
          <div className="bg-slate-950/80 p-2 rounded-xl border border-slate-800 flex items-center justify-between gap-1">
            <span className="text-slate-400 inline-flex items-center gap-1 truncate">
              <PixelMeatIcon className="w-3.5 h-3.5 shrink-0" /> Meat
            </span>
            <span className="text-amber-300 font-bold tabular-nums">{pet.bigMeatStock}</span>
          </div>
          <div className="bg-slate-950/80 p-2 rounded-xl border border-slate-800 flex items-center justify-between gap-1">
            <span className="text-slate-400 inline-flex items-center gap-1 truncate">
              <PixelSirloinIcon className="w-3.5 h-3.5 shrink-0" /> Sirloin
            </span>
            <span className="text-rose-300 font-bold tabular-nums">{pet.sirloinStock ?? 0}</span>
          </div>
          <div className="bg-slate-950/80 p-2 rounded-xl border border-slate-800 flex items-center justify-between gap-1">
            <span className="text-slate-400 inline-flex items-center gap-1 truncate">
              <PixelVitaminIcon className="w-3.5 h-3.5 shrink-0" /> Vit
            </span>
            <span className="text-cyan-300 font-bold tabular-nums">{pet.vitaminStock}</span>
          </div>
        </div>

        {/* Bazaar Aisle Tabs */}
        <div
          role="tablist"
          aria-label="Shop aisles"
          className="grid grid-cols-4 gap-1 p-1 mt-2 rounded-xl bg-slate-950 border border-slate-800 shrink-0"
        >
          {(
            [
              { id: 'deals', label: 'Deals' },
              { id: 'food', label: 'Food' },
              { id: 'care', label: 'Care' },
              { id: 'gear', label: 'Chips' },
            ] as const
          ).map((aisle) => {
            const active = shopTab === aisle.id;
            return (
              <button
                key={aisle.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  sound.playButton();
                  setShopTab(aisle.id);
                }}
                className={`min-h-[36px] px-1.5 py-1 rounded-lg font-chakra font-bold text-[11px] sm:text-xs transition-colors cursor-pointer whitespace-nowrap truncate ${
                  active
                    ? aisle.id === 'deals'
                      ? 'bg-fuchsia-500 text-slate-950'
                      : aisle.id === 'food'
                      ? 'bg-amber-400 text-slate-950'
                      : aisle.id === 'care'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900'
                }`}
              >
                {aisle.label}
              </button>
            );
          })}
        </div>

        {/* Catalog Items */}
        <div className="overflow-y-auto space-y-4 py-3 pr-1 flex-1">
          {shopTab === 'deals' && onOpenMysteryCapsule && (
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-fuchsia-950/60 via-slate-950/90 to-indigo-950/60 border border-fuchsia-500/45 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/50 flex items-center justify-center text-2xl shrink-0 transition-transform ${
                      capsuleState === 'shaking' ? 'animate-bounce scale-110' : ''
                    }`}
                  >
                    🔮
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-chakra font-bold text-white text-sm sm:text-base">
                        Mystery Digi-Capsule Machine
                      </h4>
                      <span className="font-pixel text-[8px] px-1.5 py-0.5 rounded bg-fuchsia-500/25 text-fuchsia-200 border border-fuchsia-400/40">
                        GACHA · {pet.capsuleSpins ?? 0} SPINS
                      </span>
                    </div>
                    <p className="text-slate-300 text-xs mt-0.5">
                      Win Sirloin, Berries, Vitamins, Recovery Disks, Bits Jackpots, or rare Digivice Shell Charms!
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className="font-pixel text-xs text-amber-300 font-bold tabular-nums">
                    🪙 {CAPSULE_COST} BITS
                  </span>
                  <button
                    type="button"
                    disabled={pet.digiBits < CAPSULE_COST || capsuleState === 'shaking'}
                    onClick={handleSpinCapsule}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-pixel text-[10px] font-bold whitespace-nowrap active:scale-95 transition-transform shadow-md shadow-fuchsia-500/25 cursor-pointer"
                  >
                    {capsuleState === 'shaking' ? 'ROLLING...' : 'SPIN CAPSULE'}
                  </button>
                </div>
              </div>

              {capsuleState === 'revealed' && lastCapsuleReward && (
                <div className="p-2.5 rounded-xl bg-slate-900/95 border border-amber-400/50 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-1.5 py-0.5 rounded font-pixel text-[8px] font-bold ${
                          lastCapsuleReward.rarity === 'Jackpot'
                            ? 'bg-amber-400 text-slate-950'
                            : lastCapsuleReward.rarity === 'Super Rare'
                            ? 'bg-fuchsia-400 text-slate-950'
                            : lastCapsuleReward.rarity === 'Rare'
                            ? 'bg-cyan-400 text-slate-950'
                            : 'bg-slate-700 text-slate-200'
                        }`}
                      >
                        {lastCapsuleReward.rarity.toUpperCase()}
                      </span>
                      <span className="font-chakra font-bold text-sm text-white">
                        {lastCapsuleReward.title}
                      </span>
                    </div>
                    <div className="text-xs font-chakra text-emerald-300 mt-0.5">
                      {lastCapsuleReward.subtitle}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCapsuleState('idle')}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-pixel text-[8px] shrink-0 cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              )}
            </div>
          )}

          {shopTab === 'deals' && onBuyBlackMarket && (() => {
            const { offers } = getDailyBlackMarketOffers();
            const purchasedIds = getPurchasedBlackMarketOfferIds(pet);
            return (
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-950 via-purple-950/30 to-slate-950 border border-amber-500/45 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[9px] text-amber-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>24H SECRET BLACK MARKET</span>
                  </span>
                  <span className="text-[10px] font-chakra text-slate-400">
                    1 purchase per deal today
                  </span>
                </div>
                <div className="space-y-2">
                  {offers.map((offer) => {
                    const bought = purchasedIds.includes(offer.id);
                    const canAfford = pet.digiBits >= offer.priceBits;
                    return (
                      <div
                        key={offer.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 ${
                          bought
                            ? 'bg-slate-900/50 border-slate-800 opacity-70'
                            : 'bg-slate-900/90 border-amber-500/30'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-pixel text-[8px] px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-400/50 text-rose-200">
                              {offer.badgeText}
                            </span>
                            <span className="font-chakra font-bold text-sm text-white truncate">
                              {offer.title}
                            </span>
                          </div>
                          <p className="text-[11px] font-chakra text-slate-300 mt-0.5">
                            {offer.description}
                          </p>
                        </div>
                        {bought ? (
                          <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-pixel text-[9px] flex items-center gap-1 shrink-0">
                            <Check className="w-3 h-3" />
                            <span>SOLD</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              sound.playSuccess();
                              onBuyBlackMarket(offer.id);
                            }}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-chakra font-bold text-xs shrink-0 whitespace-nowrap tabular-nums cursor-pointer"
                          >
                            {offer.priceBits} Bits{' '}
                            <span className="line-through opacity-60 text-[10px]">{offer.regularBits}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {shopTab === 'food' && (
            <div className="space-y-2.5">
              <div className="font-pixel text-[9px] text-amber-300 px-1 flex items-center gap-1.5">
                <span>🍖</span>
                <span>FOOD</span>
              </div>
              {foodItems.map(renderCatalogCard)}
            </div>
          )}

          {shopTab === 'care' && (
            <div className="space-y-2.5">
              <div className="font-pixel text-[9px] text-emerald-300 px-1 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <HeartPulse className="w-3.5 h-3.5" />
                  <span>HEALING &amp; RECOVERY</span>
                </span>
              </div>
              {healingCareItems.map(renderCatalogCard)}
            </div>
          )}

          {shopTab === 'gear' && (
            <div className="space-y-2.5">
              <div className="font-pixel text-[9px] text-cyan-300 px-1 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>TACTICAL DIGI-CHIPS</span>
                </span>
                {onOpenMasteryChips && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      onClose();
                      onOpenMasteryChips();
                    }}
                    className="text-amber-300 hover:underline font-chakra text-xs font-bold cursor-pointer"
                  >
                    Manage Loadout »
                  </button>
                )}
              </div>
              {!onBuyChip ? (
                <p className="text-xs font-chakra text-slate-400 px-1">
                  Open the Chip Lab to fabricate and slot Digi-Chips.
                </p>
              ) : SHOP_DIGI_CHIPS.map((chip) => {
                const owned = (pet.companionSystems?.ownedChips || []).includes(chip.id);
                const equipped = (pet.companionSystems?.equippedChips || []).includes(chip.id);
                const rankLocked = rankProgress.rank < chip.minTamerRank;
                const canAfford = pet.digiBits >= chip.price;
                return (
                  <div
                    key={chip.id}
                    className="p-3 rounded-2xl bg-slate-800/65 border border-slate-700/80 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-950/90 border border-slate-700/80 flex items-center justify-center shrink-0">
                        <PixelChipIcon category={chip.category} className="w-7 h-7" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-chakra font-bold text-sm text-white truncate">{chip.name}</span>
                          <span className="text-[10px] font-chakra text-cyan-300 font-semibold">
                            Rank {chip.minTamerRank}+ · {chip.category}
                          </span>
                        </div>
                        <p className="text-xs font-chakra text-slate-300 mt-0.5">{chip.shortEffect}</p>
                      </div>
                    </div>
                    {owned ? (
                      <span
                        className={`px-3 py-1.5 rounded-xl text-xs font-chakra font-bold shrink-0 whitespace-nowrap ${
                          equipped
                            ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                            : 'bg-slate-900 border border-slate-700 text-slate-300'
                        }`}
                      >
                        {equipped ? 'Equipped' : 'Owned'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={rankLocked || !canAfford}
                        onClick={() => {
                          sound.playArcadeSuccess();
                          onBuyChip(chip.id);
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-chakra font-bold text-xs shrink-0 whitespace-nowrap tabular-nums cursor-pointer"
                      >
                        {rankLocked ? `Rank ${chip.minTamerRank}` : `${chip.price.toLocaleString()} Bits`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-slate-400 font-pixel text-[9px] shrink-0 gap-2">
          <span className="truncate">Win battles &amp; clear Adventure zones to raise Tamer Rank</span>
          <button
            onClick={onClose}
            className="text-slate-300 hover:text-white underline cursor-pointer shrink-0"
          >
            Close Shop
          </button>
        </div>
      </div>
    </div>
  );
};
