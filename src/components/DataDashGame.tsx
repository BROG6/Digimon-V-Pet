import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { ArrowLeft, ArrowRight, Flame, Heart, Play, Trophy, X, Zap } from 'lucide-react';
import { DigimonSpecies } from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';
import {
  PixelCrestPrism,
  PixelDataCoreOrb,
  PixelGoldDigiBit,
  PixelVirusBug,
} from './PixelArcadeSprites';
import { PixelStageBackdrop } from './PixelStageBackdrop';
import dataDashCyberBg from '../assets/images/data_dash_cyber_bg_1797706064903.jpg';
import { sound, triggerHaptic } from '../utils/audio';

export interface DataDashResult {
  score: number;
  orbsCollected: number;
  bitsEarned: number;
  effortGain: number;
  speedGain: number;
  offenseGain: number;
  battleExpGain: number;
}

interface DataDashGameProps {
  isOpen: boolean;
  onClose: () => void;
  species?: DigimonSpecies;
  bestScore?: number;
  onGameComplete: (result: DataDashResult) => void;
}

type LaneIndex = 0 | 1 | 2;
type DashItemKind = 'data_orb' | 'bit_coin' | 'fever_prism' | 'glitch';

interface DashEntity {
  id: number;
  lane: LaneIndex;
  y: number;
  kind: DashItemKind;
}

interface DashPopup {
  id: number;
  lane: LaneIndex;
  label: string;
  tone: 'cyan' | 'amber' | 'pink' | 'rose';
}

const RUN_DURATION_SEC = 35;

export const DataDashGame: React.FC<DataDashGameProps> = ({
  isOpen,
  onClose,
  species,
  bestScore = 0,
  onGameComplete,
}) => {
  const goBack = useModalBack();
  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [lane, setLane] = useState<LaneIndex>(1);
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [score, setScore] = useState<number>(0);
  const [orbsCollected, setOrbsCollected] = useState<number>(0);
  const [hearts, setHearts] = useState<number>(3);
  const [timeLeft, setTimeLeft] = useState<number>(RUN_DURATION_SEC);
  const [feverSec, setFeverSec] = useState<number>(0);
  const [trackOffsetPx, setTrackOffsetPx] = useState<number>(0);
  const [entities, setEntities] = useState<DashEntity[]>([]);
  const [popups, setPopups] = useState<DashPopup[]>([]);
  const [hitFlash, setHitFlash] = useState<boolean>(false);
  const [finalResult, setFinalResult] = useState<DataDashResult | null>(null);

  const laneRef = useRef<LaneIndex>(1);
  const scoreRef = useRef<number>(0);
  const orbsRef = useRef<number>(0);
  const heartsRef = useRef<number>(3);
  const feverRef = useRef<number>(0);
  const timeLeftRef = useRef<number>(RUN_DURATION_SEC);
  const trackOffsetRef = useRef<number>(0);
  const entitiesRef = useRef<DashEntity[]>([]);
  const nextIdRef = useRef<number>(1);
  const popupIdRef = useRef<number>(1);
  const spawnAccumRef = useRef<number>(0);
  const completedRef = useRef<boolean>(false);

  const pushPopup = useCallback(
    (targetLane: LaneIndex, label: string, tone: DashPopup['tone']) => {
      const pid = popupIdRef.current++;
      setPopups((prev) => [...prev.slice(-4), { id: pid, lane: targetLane, label, tone }]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== pid));
      }, 580);
    },
    []
  );

  const resetRunState = useCallback(() => {
    laneRef.current = 1;
    scoreRef.current = 0;
    orbsRef.current = 0;
    heartsRef.current = 3;
    feverRef.current = 0;
    timeLeftRef.current = RUN_DURATION_SEC;
    trackOffsetRef.current = 0;
    entitiesRef.current = [];
    spawnAccumRef.current = 0;
    completedRef.current = false;
    setLane(1);
    setFacing('right');
    setScore(0);
    setOrbsCollected(0);
    setHearts(3);
    setTimeLeft(RUN_DURATION_SEC);
    setFeverSec(0);
    setTrackOffsetPx(0);
    setEntities([]);
    setPopups([]);
    setHitFlash(false);
    setFinalResult(null);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setPhase('ready');
      resetRunState();
    }
  }, [isOpen, resetRunState]);

  const finishRun = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    const finalScore = Math.max(0, Math.round(scoreRef.current));
    const collected = orbsRef.current;
    const bitsEarned = Math.max(15, Math.min(180, Math.round(finalScore / 8) + collected * 2));
    const effortGain = finalScore >= 450 ? 2 : finalScore >= 160 ? 1 : 0;
    const speedGain = Math.max(1, Math.min(8, Math.floor(finalScore / 130) + 1));
    const offenseGain = Math.max(1, Math.min(5, Math.floor(collected / 5)));
    const battleExpGain = Math.max(8, Math.round(finalScore / 18));

    const res: DataDashResult = {
      score: finalScore,
      orbsCollected: collected,
      bitsEarned,
      effortGain,
      speedGain,
      offenseGain,
      battleExpGain,
    };
    setFinalResult(res);
    setPhase('summary');
    sound.playSuccess();
    onGameComplete(res);
  }, [onGameComplete]);

  const shiftLane = useCallback(
    (dir: -1 | 1) => {
      if (phase !== 'playing') return;
      const next = Math.max(0, Math.min(2, laneRef.current + dir)) as LaneIndex;
      if (next !== laneRef.current) {
        laneRef.current = next;
        setLane(next);
        setFacing(dir < 0 ? 'left' : 'right');
        sound.playButton();
      }
    },
    [phase]
  );

  const jumpToLane = useCallback(
    (target: LaneIndex) => {
      if (phase !== 'playing') return;
      if (target !== laneRef.current) {
        setFacing(target < laneRef.current ? 'left' : 'right');
        laneRef.current = target;
        setLane(target);
        sound.playButton();
      }
    },
    [phase]
  );

  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        shiftLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        shiftLane(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, phase, shiftLane]);

  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;

    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dtSec = Math.min(0.06, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;

      timeLeftRef.current = Math.max(0, timeLeftRef.current - dtSec);
      if (feverRef.current > 0) {
        feverRef.current = Math.max(0, feverRef.current - dtSec);
      }

      const elapsed = RUN_DURATION_SEC - timeLeftRef.current;
      const speedPctPerSec = 42 + elapsed * 1.15;
      const spawnIntervalSec = Math.max(0.32, 0.72 - elapsed * 0.009);

      trackOffsetRef.current = (trackOffsetRef.current + dtSec * (feverRef.current > 0 ? 220 : 145)) % 32;
      setTrackOffsetPx(trackOffsetRef.current);

      spawnAccumRef.current += dtSec;
      if (spawnAccumRef.current >= spawnIntervalSec) {
        spawnAccumRef.current = 0;
        const lanePick = Math.floor(Math.random() * 3) as LaneIndex;
        const roll = Math.random();
        const kind: DashItemKind =
          roll < 0.38
            ? 'glitch'
            : roll < 0.72
            ? 'data_orb'
            : roll < 0.92
            ? 'bit_coin'
            : 'fever_prism';

        entitiesRef.current.push({
          id: nextIdRef.current++,
          lane: lanePick,
          y: -8,
          kind,
        });
      }

      const nextList: DashEntity[] = [];
      let hurt = false;
      for (const ent of entitiesRef.current) {
        const nextY = ent.y + speedPctPerSec * dtSec;
        const hitsPlayer = ent.lane === laneRef.current && nextY >= 72 && nextY <= 91;
        if (hitsPlayer) {
          if (ent.kind === 'glitch') {
            heartsRef.current = Math.max(0, heartsRef.current - 1);
            feverRef.current = 0;
            hurt = true;
            pushPopup(ent.lane, 'VIRUS -1♥', 'rose');
            sound.playAlert();
            triggerHaptic('heavy');
          } else {
            const mult = feverRef.current > 0 ? 2 : 1;
            const pts =
              ent.kind === 'fever_prism' ? 45 * mult : ent.kind === 'bit_coin' ? 30 * mult : 20 * mult;
            scoreRef.current += pts;
            orbsRef.current += 1;
            if (ent.kind === 'fever_prism') {
              feverRef.current = 6;
              pushPopup(ent.lane, `2x FEVER +${pts}`, 'pink');
            } else if (ent.kind === 'bit_coin') {
              pushPopup(ent.lane, `+${pts} BIT`, 'amber');
            } else {
              pushPopup(ent.lane, `+${pts}`, 'cyan');
            }
            sound.playArcadeSuccess();
            triggerHaptic('light');
          }
          continue;
        }
        if (nextY < 104) {
          nextList.push({ ...ent, y: nextY });
        }
      }

      scoreRef.current += dtSec * (feverRef.current > 0 ? 12 : 6);
      entitiesRef.current = nextList;

      if (hurt) {
        setHitFlash(true);
        window.setTimeout(() => setHitFlash(false), 180);
      }

      setEntities([...nextList]);
      setScore(Math.round(scoreRef.current));
      setOrbsCollected(orbsRef.current);
      setHearts(heartsRef.current);
      setFeverSec(Math.ceil(feverRef.current));
      setTimeLeft(Math.ceil(timeLeftRef.current));

      if (heartsRef.current <= 0 || timeLeftRef.current <= 0) {
        finishRun();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, phase, finishRun, pushPopup]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-3 sm:p-4 overflow-y-auto android-safe-modal">
      <div className="w-full max-w-lg bg-[#0d1626] border-2 border-cyan-400/70 rounded-2xl p-4 sm:p-5 shadow-[0_6px_0_rgba(2,6,23,0.9),0_0_32px_rgba(8,145,178,0.28)] relative my-auto space-y-3.5">
        {/* Header */}
        <div className="flex items-start justify-between gap-2.5">
          <button
            type="button"
            onClick={() => goBack(() => {
              sound.playButton();
              onClose();
            })}
            aria-label="Back"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-cyan-300 font-pixel text-[9px] uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>Net Ocean Highway Drill</span>
            </div>
            <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl mt-0.5">
              Digi-Data Dash
            </h3>
            <p className="text-slate-400 text-xs font-chakra">
              Dash lanes to absorb Digi-Core Orbs &amp; dodge Black Gear Viruses.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            aria-label="Close Data Dash"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pixel Digivice HUD Bar */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#071122] border-2 border-cyan-500/35 text-xs font-pixel tabular-nums">
          <div className="flex items-center gap-1.5" aria-label={`Shield hearts: ${hearts} of 3`}>
            {Array.from({ length: 3 }).map((_, idx) => (
              <Heart
                key={idx}
                className={`w-4 h-4 ${
                  idx < hearts ? 'text-rose-400 fill-rose-400' : 'text-slate-700'
                }`}
              />
            ))}
          </div>
          <div className="text-amber-300 font-bold text-[11px]">
            PTS {score.toLocaleString()}
          </div>
          {feverSec > 0 ? (
            <div className="text-pink-300 font-bold text-[10px] flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" />
              <span>2X {feverSec}S</span>
            </div>
          ) : (
            <div className="text-cyan-300 text-[10px]">{timeLeft}S LEFT</div>
          )}
        </div>

        {phase === 'ready' && (
          <div className="relative rounded-xl border-2 border-cyan-400/55 overflow-hidden p-4 sm:p-5 text-center space-y-4">
            <PixelStageBackdrop
              src={dataDashCyberBg}
              alt="Digital cyber highway pixel tunnel"
              fallbackClassName="bg-[#060d1c]"
              scrimClassName="bg-slate-950/60"
            />
            <div className="relative z-20 flex justify-center py-2">
              <div className="absolute inset-x-10 bottom-1 h-3 rounded-full bg-cyan-500/20 blur-sm" />
              <div className="[image-rendering:pixelated]">
                <DigimonSprite species={species} action="walk" scale={2.3} />
              </div>
            </div>
            <div className="relative z-20 space-y-2">
              <p className="text-xs font-pixel text-amber-300 tabular-nums drop-shadow-[0_2px_0_rgba(2,6,23,0.95)]">
                RECORD: {bestScore.toLocaleString()} PTS
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-left">
                <div className="p-2 rounded-lg bg-[#071122]/90 border-2 border-cyan-400/40 flex items-center gap-2">
                  <PixelDataCoreOrb className="w-6 h-6 shrink-0" />
                  <div className="text-[10px] font-chakra">
                    <div className="font-bold text-cyan-200">Digi-Core</div>
                    <div className="text-slate-300">+20 pts</div>
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#071122]/90 border-2 border-amber-400/40 flex items-center gap-2">
                  <PixelGoldDigiBit className="w-6 h-6 shrink-0" />
                  <div className="text-[10px] font-chakra">
                    <div className="font-bold text-amber-200">Gold Bit</div>
                    <div className="text-slate-300">+30 pts</div>
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#071122]/90 border-2 border-pink-400/40 flex items-center gap-2">
                  <PixelCrestPrism className="w-6 h-6 shrink-0" />
                  <div className="text-[10px] font-chakra">
                    <div className="font-bold text-pink-200">Crest Soul</div>
                    <div className="text-slate-300">2x Fever</div>
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#071122]/90 border-2 border-rose-400/45 flex items-center gap-2">
                  <PixelVirusBug className="w-6 h-6 shrink-0" />
                  <div className="text-[10px] font-chakra">
                    <div className="font-bold text-rose-200">Virus Bug</div>
                    <div className="text-slate-300">-1 Heart</div>
                  </div>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                resetRunState();
                setPhase('playing');
              }}
              className="relative z-20 w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-pixel text-xs border-2 border-cyan-200 shadow-[0_4px_0_#0e7490] active:translate-y-0.5 active:shadow-[0_2px_0_#0e7490] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>START DATA DASH</span>
            </button>
          </div>
        )}

        {phase === 'playing' && (
          <div className="space-y-3">
            <div
              className={`relative h-80 rounded-xl border-2 overflow-hidden select-none transition-colors ${
                hitFlash
                  ? 'border-rose-400 ring-2 ring-rose-500/60'
                  : feverSec > 0
                  ? 'border-pink-400/90'
                  : 'border-cyan-400/65'
              }`}
            >
              <PixelStageBackdrop
                src={dataDashCyberBg}
                alt="Digital cyber highway tunnel"
                fallbackClassName="bg-[#050c1d]"
                scrimClassName={
                  hitFlash
                    ? 'bg-rose-950/60'
                    : feverSec > 0
                    ? 'bg-fuchsia-950/40'
                    : 'bg-slate-950/32'
                }
                scanlines={false}
              />

              {/* Pixel Cyber Highway Grid & Scrolling Data Lines */}
              <div
                className="absolute inset-0 pointer-events-none opacity-45"
                style={{
                  backgroundImage:
                    feverSec > 0
                      ? 'linear-gradient(to right, rgba(244,114,182,0.28) 2px, transparent 2px), linear-gradient(to bottom, rgba(244,114,182,0.34) 2px, transparent 2px)'
                      : 'linear-gradient(to right, rgba(34,211,238,0.22) 2px, transparent 2px), linear-gradient(to bottom, rgba(34,211,238,0.28) 2px, transparent 2px)',
                  backgroundSize: '32px 32px',
                  backgroundPositionY: `${trackOffsetPx}px`,
                }}
              />
              {/* Subtle CRT Scanline Strip */}
              <div
                className="absolute inset-0 pointer-events-none opacity-18"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(0,0,0,0.65) 3px)',
                }}
              />

              {/* 3 Clickable Pixel Highway Lanes */}
              <div className="relative z-10 grid grid-cols-3 h-full">
                {([0, 1, 2] as LaneIndex[]).map((laneIdx) => (
                  <button
                    key={laneIdx}
                    type="button"
                    onClick={() => jumpToLane(laneIdx)}
                    aria-label={`Move to lane ${laneIdx + 1}`}
                    className={`relative h-full border-r-2 last:border-r-0 border-dashed cursor-pointer focus:outline-none transition-colors ${
                      feverSec > 0 ? 'border-pink-400/35' : 'border-cyan-500/25'
                    } ${
                      lane === laneIdx
                        ? feverSec > 0
                          ? 'bg-pink-500/10'
                          : 'bg-cyan-400/10'
                        : 'hover:bg-slate-900/35'
                    }`}
                  />
                ))}
              </div>

              {/* HD Pixel Digimon Collectibles & Virus Hazards */}
              {entities.map((ent) => {
                const leftPct = ent.lane * 33.333 + 16.666;
                return (
                  <div
                    key={ent.id}
                    style={{ left: `${leftPct}%`, top: `${ent.y}%` }}
                    className="absolute z-20 -translate-x-1/2 -translate-y-1/2 pointer-events-none [image-rendering:pixelated]"
                  >
                    {ent.kind === 'glitch' ? (
                      <PixelVirusBug className="w-10 h-10" />
                    ) : ent.kind === 'fever_prism' ? (
                      <PixelCrestPrism className="w-9 h-9" />
                    ) : ent.kind === 'bit_coin' ? (
                      <PixelGoldDigiBit className="w-9 h-9" />
                    ) : (
                      <PixelDataCoreOrb className="w-8 h-8" />
                    )}
                  </div>
                );
              })}

              {/* Pixel Score / Hit Popups */}
              {popups.map((pop) => (
                <div
                  key={pop.id}
                  style={{ left: `${pop.lane * 33.333 + 16.666}%`, top: '66%' }}
                  className={`absolute z-30 -translate-x-1/2 font-pixel text-[10px] pointer-events-none whitespace-nowrap drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] ${
                    pop.tone === 'rose'
                      ? 'text-rose-400'
                      : pop.tone === 'pink'
                      ? 'text-pink-300'
                      : pop.tone === 'amber'
                      ? 'text-amber-300'
                      : 'text-cyan-300'
                  }`}
                >
                  {pop.label}
                </div>
              ))}

              {/* Partner Digimon Sprite with Pixel Dash Shadow */}
              <div
                style={{ left: `${lane * 33.333 + 16.666}%`, top: '82%' }}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-all duration-100 flex flex-col items-center"
              >
                <div className="[image-rendering:pixelated]">
                  <DigimonSprite
                    species={species}
                    action={hitFlash ? 'sick' : 'walk'}
                    facing={facing}
                    scale={1.8}
                  />
                </div>
                <div
                  className={`w-12 h-2 -mt-2 rounded-sm ${
                    feverSec > 0 ? 'bg-pink-400/45' : 'bg-cyan-400/35'
                  }`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => shiftLane(-1)}
                className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 text-white font-chakra font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Left Lane</span>
              </button>
              <button
                type="button"
                onClick={() => shiftLane(1)}
                className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 text-white font-chakra font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Right Lane</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {phase === 'summary' && finalResult && (
          <div className="p-5 rounded-xl bg-slate-950/90 border-2 border-emerald-500/45 text-center space-y-4">
            <div className="flex justify-center">
              <Trophy className="w-10 h-10 text-amber-400" />
            </div>
            <div>
              <h4 className="font-chakra font-bold text-white text-xl tabular-nums">
                {finalResult.score.toLocaleString()} Points
              </h4>
              <p className="text-xs font-chakra text-slate-400 mt-0.5">
                {finalResult.orbsCollected} Data Packets absorbed ·{' '}
                {finalResult.score > bestScore ? 'New Personal Best!' : `Best: ${bestScore.toLocaleString()}`}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-chakra tabular-nums">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-amber-300 font-bold">
                +{finalResult.bitsEarned} Bits
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-cyan-300 font-bold">
                +{finalResult.speedGain} SPD · +{finalResult.offenseGain} OFF
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-emerald-300 font-bold">
                +{finalResult.effortGain} Effort
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-indigo-300 font-bold">
                +{finalResult.battleExpGain} Battle EXP
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  resetRunState();
                  setPhase('playing');
                }}
                className="min-h-[44px] rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-chakra font-bold text-sm cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  onClose();
                }}
                className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-chakra font-bold text-sm cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
