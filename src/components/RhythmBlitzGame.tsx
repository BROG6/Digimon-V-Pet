import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { ArrowLeft, Flame, Play, Radio, Sparkles, Trophy, X, Zap } from 'lucide-react';
import { DigimonSpecies, PartnerAuraId, RhythmBlitzResult } from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';
import { PixelStageBackdrop } from './PixelStageBackdrop';
import serverCoreBg from '../assets/images/rhythm_firewall_server_bg_1797706064776.jpg';
import { sound, triggerHaptic } from '../utils/audio';

interface RhythmBlitzGameProps {
  isOpen: boolean;
  onClose: () => void;
  species?: DigimonSpecies;
  auraId?: PartnerAuraId | null;
  bestScore?: number;
  onGameComplete: (result: RhythmBlitzResult) => void;
}

type BeatLane = 0 | 1 | 2;

interface RhythmNote {
  id: number;
  lane: BeatLane;
  y: number; // 0..100
  accent: 'normal' | 'gold';
}

interface HitPopup {
  id: number;
  lane: BeatLane;
  label: string;
  tone: 'amber' | 'cyan' | 'rose';
}

const BLITZ_DURATION_SEC = 25;
const LANE_KEYS: Array<{ lane: BeatLane; buttonLabel: string; keyHint: string; color: string; glow: string }> = [
  {
    lane: 0,
    buttonLabel: 'A',
    keyHint: 'A / 1',
    color: 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/35',
    glow: '#22d3ee',
  },
  {
    lane: 1,
    buttonLabel: 'B',
    keyHint: 'S / 2',
    color: 'border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/35',
    glow: '#fbbf24',
  },
  {
    lane: 2,
    buttonLabel: 'C',
    keyHint: 'D / 3',
    color: 'border-fuchsia-400/70 bg-fuchsia-500/20 text-fuchsia-200 hover:bg-fuchsia-500/35',
    glow: '#e879f9',
  },
];

export const RhythmBlitzGame: React.FC<RhythmBlitzGameProps> = ({
  isOpen,
  onClose,
  species,
  auraId = null,
  bestScore = 0,
  onGameComplete,
}) => {
  const goBack = useModalBack();
  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [hits, setHits] = useState<number>(0);
  const [perfects, setPerfects] = useState<number>(0);
  const [misses, setMisses] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(BLITZ_DURATION_SEC);
  const [notes, setNotes] = useState<RhythmNote[]>([]);
  const [popups, setPopups] = useState<HitPopup[]>([]);
  const [pressedLane, setPressedLane] = useState<BeatLane | null>(null);
  const [partnerAction, setPartnerAction] = useState<'idle' | 'happy' | 'attack_melee'>('idle');
  const [finalResult, setFinalResult] = useState<RhythmBlitzResult | null>(null);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const scoreRef = useRef<number>(0);
  const comboRef = useRef<number>(0);
  const maxComboRef = useRef<number>(0);
  const hitsRef = useRef<number>(0);
  const perfectsRef = useRef<number>(0);
  const missesRef = useRef<number>(0);
  const timeLeftRef = useRef<number>(BLITZ_DURATION_SEC);
  const notesRef = useRef<RhythmNote[]>([]);
  const spawnAccumRef = useRef<number>(0);
  const nextIdRef = useRef<number>(1);
  const popupIdRef = useRef<number>(1);
  const completedRef = useRef<boolean>(false);
  const onGameCompleteRef = useRef(onGameComplete);
  onGameCompleteRef.current = onGameComplete;

  const pushPopup = useCallback((lane: BeatLane, label: string, tone: HitPopup['tone']) => {
    const pid = popupIdRef.current++;
    setPopups((prev) => [...prev.slice(-5), { id: pid, lane, label, tone }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== pid));
    }, 520);
  }, []);

  const resetToReady = useCallback(() => {
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    hitsRef.current = 0;
    perfectsRef.current = 0;
    missesRef.current = 0;
    timeLeftRef.current = BLITZ_DURATION_SEC;
    notesRef.current = [];
    spawnAccumRef.current = 0;
    completedRef.current = false;

    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setHits(0);
    setPerfects(0);
    setMisses(0);
    setTimeLeft(BLITZ_DURATION_SEC);
    setNotes([]);
    setPopups([]);
    setPartnerAction('idle');
    setFinalResult(null);
    setPhase('ready');
  }, []);

  useEffect(() => {
    if (isOpen) {
      resetToReady();
    }
  }, [isOpen, resetToReady]);

  const finishRun = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    const sc = scoreRef.current;
    const pf = perfectsRef.current;
    const rankLabel: RhythmBlitzResult['rankLabel'] =
      sc >= 480 || pf >= 14 ? 'S' : sc >= 300 ? 'A' : sc >= 160 ? 'B' : 'C';

    const brainsGain = rankLabel === 'S' ? 4 : rankLabel === 'A' ? 3 : rankLabel === 'B' ? 2 : 1;
    const spdGain = rankLabel === 'S' ? 3 : rankLabel === 'A' ? 2 : rankLabel === 'B' ? 2 : 1;
    const bitsGain =
      rankLabel === 'S'
        ? 40 + Math.round(sc / 14)
        : rankLabel === 'A'
        ? 28 + Math.round(sc / 16)
        : rankLabel === 'B'
        ? 18 + Math.round(sc / 20)
        : 12;
    const expGain = rankLabel === 'S' ? 48 : rankLabel === 'A' ? 34 : rankLabel === 'B' ? 22 : 14;
    const shardsGained = rankLabel === 'S' ? 2 : rankLabel === 'A' ? 1 : 0;

    const result: RhythmBlitzResult = {
      score: sc,
      hits: hitsRef.current,
      perfects: pf,
      misses: missesRef.current,
      maxCombo: maxComboRef.current,
      brainsGain,
      spdGain,
      bitsGain,
      expGain,
      shardsGained,
      rankLabel,
    };
    setFinalResult(result);
    setPhase('summary');
    sound.playSuccess();
    triggerHaptic('medium');
    onGameCompleteRef.current(result);
  }, []);

  const startBlitz = () => {
    resetToReady();
    sound.playButton();
    setPhase('playing');
  };

  const triggerLaneHit = useCallback(
    (lane: BeatLane) => {
      if (phaseRef.current !== 'playing') return;
      setPressedLane(lane);
      window.setTimeout(() => setPressedLane((prev) => (prev === lane ? null : prev)), 130);

      // Find closest note inside generous hit zone in this lane
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < notesRef.current.length; i += 1) {
        const n = notesRef.current[i];
        if (n.lane !== lane) continue;
        const dist = Math.abs(n.y - 83);
        if (n.y >= 64 && n.y <= 97 && dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }

      if (bestIdx === -1) {
        comboRef.current = 0;
        missesRef.current += 1;
        setCombo(0);
        setMisses(missesRef.current);
        pushPopup(lane, 'MISS', 'rose');
        sound.playAlert();
        return;
      }

      const hitNote = notesRef.current[bestIdx];
      notesRef.current = notesRef.current.filter((_, idx) => idx !== bestIdx);
      setNotes([...notesRef.current]);

      const isPerfect = bestDist <= 7;
      comboRef.current += 1;
      if (comboRef.current > maxComboRef.current) {
        maxComboRef.current = comboRef.current;
      }
      hitsRef.current += 1;
      if (isPerfect) {
        perfectsRef.current += 1;
      }

      const mult = comboRef.current >= 12 ? 3 : comboRef.current >= 5 ? 2 : 1;
      const basePts = (isPerfect ? 28 : 16) * (hitNote.accent === 'gold' ? 1.5 : 1);
      const pts = Math.round(basePts * mult);
      scoreRef.current += pts;

      setScore(scoreRef.current);
      setCombo(comboRef.current);
      setMaxCombo(maxComboRef.current);
      setHits(hitsRef.current);
      setPerfects(perfectsRef.current);
      setPartnerAction(isPerfect ? 'happy' : 'attack_melee');
      window.setTimeout(() => setPartnerAction('idle'), 260);

      pushPopup(
        lane,
        isPerfect ? `PERFECT +${pts}` : `GOOD +${pts}`,
        isPerfect ? 'amber' : 'cyan'
      );
      if (isPerfect) {
        sound.playSuccess();
        triggerHaptic('light');
      } else {
        sound.playButton();
      }
    },
    [pushPopup]
  );

  // Keyboard support: A/1 -> 0, S/2 -> 1, D/3 -> 2
  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'a' || k === '1' || k === 'arrowleft') {
        e.preventDefault();
        triggerLaneHit(0);
      } else if (k === 's' || k === '2' || k === 'arrowdown' || k === ' ') {
        e.preventDefault();
        triggerLaneHit(1);
      } else if (k === 'd' || k === '3' || k === 'arrowright') {
        e.preventDefault();
        triggerLaneHit(2);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, phase, triggerLaneHit]);

  // Main animation loop
  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      timeLeftRef.current = Math.max(0, timeLeftRef.current - dt);
      setTimeLeft(Math.ceil(timeLeftRef.current));

      if (timeLeftRef.current <= 0) {
        finishRun();
        return;
      }

      const elapsed = BLITZ_DURATION_SEC - timeLeftRef.current;
      const speedPctPerSec = 42 + Math.min(26, elapsed * 1.05);
      const spawnInterval = Math.max(0.38, 0.72 - elapsed * 0.012);

      spawnAccumRef.current += dt;
      while (spawnAccumRef.current >= spawnInterval) {
        spawnAccumRef.current -= spawnInterval;
        const lane = Math.floor(Math.random() * 3) as BeatLane;
        notesRef.current.push({
          id: nextIdRef.current++,
          lane,
          y: -6,
          accent: Math.random() < 0.22 ? 'gold' : 'normal',
        });
      }

      let droppedCount = 0;
      const kept: RhythmNote[] = [];
      for (const note of notesRef.current) {
        const nextY = note.y + speedPctPerSec * dt;
        if (nextY > 100) {
          droppedCount += 1;
        } else {
          kept.push({ ...note, y: nextY });
        }
      }
      notesRef.current = kept;
      setNotes(kept);

      if (droppedCount > 0) {
        comboRef.current = 0;
        missesRef.current += droppedCount;
        setCombo(0);
        setMisses(missesRef.current);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, phase, finishRun]);

  if (!isOpen) return null;

  const comboMult = combo >= 12 ? 3 : combo >= 5 ? 2 : 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/90 backdrop-blur-md android-safe-modal">
      <div className="relative w-full max-w-lg bg-[#0d1626] border-2 border-amber-400/70 rounded-2xl p-4 sm:p-5 shadow-[0_6px_0_rgba(2,6,23,0.9),0_0_32px_rgba(245,158,11,0.2)] flex flex-col max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => goBack(() => {
                sound.playButton();
                onClose();
              })}
              className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h3 className="font-chakra font-bold text-white text-base sm:text-lg truncate">
                A/B/C Rhythm Blitz
              </h3>
              <p className="text-[11px] font-chakra text-slate-400 truncate">
                Digivice Signal Timing · Brains + Speed + Shards
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close Rhythm Blitz"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Ready Screen */}
        {phase === 'ready' && (
          <div className="relative mt-3 rounded-xl border-2 border-amber-400/55 overflow-hidden p-4 sm:p-5 space-y-4 text-center">
            <PixelStageBackdrop
              src={serverCoreBg}
              alt="Digital Core mainframe soundstage"
              fallbackClassName="bg-slate-950"
              scrimClassName="bg-slate-950/60"
            />
            <div className="relative z-20 mx-auto w-36 h-28 flex items-center justify-center [image-rendering:pixelated]">
              <DigimonSprite species={species} auraId={auraId} action="happy" scale={1.25} showMoodIndicator={false} />
            </div>
            <div className="relative z-20 space-y-1">
              <h4 className="font-pixel text-xs text-amber-300 tracking-wide drop-shadow-[0_2px_0_rgba(2,6,23,0.95)]">
                DIGIVICE SIGNAL PULSE
              </h4>
              <p className="text-xs font-chakra text-slate-200 max-w-sm mx-auto leading-relaxed">
                Tap <strong className="text-cyan-300">A</strong>, <strong className="text-amber-300">B</strong>, or <strong className="text-fuchsia-300">C</strong> (or keys <strong className="text-white">A / S / D</strong>) as data pulses hit the target bar. Build a 12-streak for <strong className="text-amber-300">3x FEVER!</strong>
              </p>
            </div>
            <div className="relative z-20 grid grid-cols-3 gap-2 text-xs font-chakra bg-[#071122]/90 border-2 border-slate-700 rounded-lg p-2.5">
              <div>
                <div className="font-pixel text-[8px] text-slate-400">BEST</div>
                <div className="text-amber-300 font-bold tabular-nums mt-0.5">{bestScore}</div>
              </div>
              <div className="border-x border-slate-800">
                <div className="font-pixel text-[8px] text-slate-400">GAINS</div>
                <div className="text-violet-300 font-bold mt-0.5">BRN + SPD</div>
              </div>
              <div>
                <div className="font-pixel text-[8px] text-slate-400">S-RANK</div>
                <div className="text-cyan-300 font-bold mt-0.5">+2 Shards</div>
              </div>
            </div>
            <button
              type="button"
              onClick={startBlitz}
              className="relative z-20 w-full min-h-[46px] rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-xs border-2 border-amber-200 shadow-[0_4px_0_#92400e] active:translate-y-0.5 active:shadow-[0_2px_0_#92400e] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>START BLITZ (25S)</span>
            </button>
          </div>
        )}

        {/* Active Gameplay */}
        {phase === 'playing' && (
          <div className="py-3 space-y-3">
            {/* HUD Strip */}
            <div className="grid grid-cols-3 gap-2 bg-slate-950/90 border border-slate-800 rounded-2xl p-2.5 text-center tabular-nums">
              <div>
                <div className="text-[10px] text-slate-400 font-chakra">SCORE</div>
                <div className="text-amber-300 font-chakra font-extrabold text-base">{score}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 font-chakra">COMBO</div>
                <div className="font-chakra font-extrabold text-base flex items-center justify-center gap-1">
                  <span className={comboMult >= 3 ? 'text-rose-400' : comboMult === 2 ? 'text-amber-300' : 'text-cyan-300'}>
                    {combo}x
                  </span>
                  {comboMult > 1 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 flex items-center gap-0.5">
                      <Flame className="w-3 h-3" />
                      {comboMult}x
                    </span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 font-chakra">TIME</div>
                <div className={`font-chakra font-extrabold text-base ${timeLeft <= 5 ? 'text-rose-400 animate-pulse' : 'text-emerald-300'}`}>
                  {timeLeft}s
                </div>
              </div>
            </div>

            {/* 3-Lane Cyber Rhythm Track */}
            <div className="relative h-64 rounded-xl border-2 border-amber-400/60 overflow-hidden select-none">
              <PixelStageBackdrop
                src={serverCoreBg}
                alt="Digital Core mainframe soundstage"
                fallbackClassName="bg-slate-950"
                scrimClassName={comboMult >= 3 ? 'bg-amber-950/42' : 'bg-slate-950/48'}
              />

              {/* Background Digimon Partner Cheer */}
              <div className="absolute top-2 right-2 z-10 pointer-events-none [image-rendering:pixelated] drop-shadow-[0_2px_0_rgba(2,6,23,0.9)]">
                <DigimonSprite species={species} auraId={auraId} action={partnerAction} scale={0.68} showMoodIndicator={false} />
              </div>

              {/* Lane Dividers */}
              <div className="absolute inset-0 z-10 grid grid-cols-3 pointer-events-none">
                <div className="border-r-2 border-dashed border-amber-400/25" />
                <div className="border-r-2 border-dashed border-amber-400/25" />
                <div />
              </div>

              {/* Hit Zone Target Bar at y ~ 83% */}
              <div
                className="absolute left-0 right-0 z-10 h-9 border-y-2 border-amber-300/80 bg-slate-950/55 pointer-events-none flex items-center justify-around"
                style={{ top: '76%' }}
              >
                {LANE_KEYS.map((lk) => (
                  <span
                    key={lk.lane}
                    className={`w-9 h-6 rounded-sm border-2 flex items-center justify-center font-pixel text-[9px] transition-transform ${
                      pressedLane === lk.lane
                        ? 'scale-125 bg-white text-slate-950 border-white shadow-[0_0_12px_#fde047]'
                        : 'bg-[#071122]/90 border-amber-300/60 text-amber-200'
                    }`}
                  >
                    {lk.buttonLabel}
                  </span>
                ))}
              </div>

              {/* Falling Signal Pulses */}
              {notes.map((n) => {
                const colLeft = n.lane === 0 ? '16.66%' : n.lane === 1 ? '50%' : '83.33%';
                const laneMeta = LANE_KEYS[n.lane];
                return (
                  <div
                    key={n.id}
                    className="absolute z-20 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ left: colLeft, top: `${n.y}%` }}
                  >
                    <div
                      className={`w-12 h-7 rounded-sm border-2 flex items-center justify-center font-pixel text-[10px] font-bold shadow-[0_3px_0_rgba(2,6,23,0.9)] ${
                        n.accent === 'gold'
                          ? 'bg-amber-300 border-white text-slate-950'
                          : n.lane === 0
                          ? 'bg-cyan-400 border-cyan-100 text-slate-950'
                          : n.lane === 1
                          ? 'bg-amber-400 border-amber-100 text-slate-950'
                          : 'bg-fuchsia-400 border-fuchsia-100 text-slate-950'
                      }`}
                    >
                      {laneMeta.buttonLabel}
                    </div>
                  </div>
                );
              })}

              {/* Popups */}
              {popups.map((p) => {
                const colLeft = p.lane === 0 ? '16.66%' : p.lane === 1 ? '50%' : '83.33%';
                return (
                  <div
                    key={p.id}
                    className={`absolute z-30 -translate-x-1/2 pointer-events-none font-pixel text-[9px] font-bold whitespace-nowrap drop-shadow-[0_2px_0_rgba(2,6,23,0.95)] ${
                      p.tone === 'amber'
                        ? 'text-amber-300'
                        : p.tone === 'cyan'
                        ? 'text-cyan-300'
                        : 'text-rose-400'
                    }`}
                    style={{ left: colLeft, top: '65%' }}
                  >
                    {p.label}
                  </div>
                );
              })}
            </div>

            {/* Tactile A / B / C Digivice Buttons */}
            <div className="grid grid-cols-3 gap-2.5">
              {LANE_KEYS.map((lk) => (
                <button
                  key={lk.lane}
                  type="button"
                  onPointerDown={() => triggerLaneHit(lk.lane)}
                  className={`min-h-[60px] rounded-lg border-2 shadow-[0_4px_0_rgba(2,6,23,0.9)] active:translate-y-0.5 active:shadow-[0_2px_0_rgba(2,6,23,0.9)] font-chakra font-extrabold flex flex-col items-center justify-center transition-all cursor-pointer select-none ${lk.color}`}
                >
                  <span className="font-pixel text-sm leading-none">{lk.buttonLabel}</span>
                  <span className="text-[10px] opacity-80 mt-1">{lk.keyHint}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Summary Screen */}
        {phase === 'summary' && finalResult && (
          <div className="py-4 space-y-4 text-center">
            <div className="flex flex-col items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-pixel text-xs">
                <Trophy className="w-4 h-4 text-amber-300" />
                <span>RANK {finalResult.rankLabel} CLEAR!</span>
              </div>
              <div className="text-3xl font-chakra font-extrabold text-white tabular-nums">
                {finalResult.score} PTS
              </div>
              <div className="text-xs font-chakra text-slate-400 tabular-nums">
                {finalResult.perfects} Perfects · {finalResult.hits} Hits · Max Combo {finalResult.maxCombo}x
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-950/90 border border-slate-800 rounded-2xl p-3 text-center tabular-nums">
              <div>
                <div className="text-[10px] text-slate-400 font-chakra">BRAINS</div>
                <div className="text-violet-300 font-bold text-sm">+{finalResult.brainsGain}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 font-chakra">SPEED</div>
                <div className="text-amber-300 font-bold text-sm">+{finalResult.spdGain}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 font-chakra">BITS / EXP</div>
                <div className="text-emerald-300 font-bold text-sm">+{finalResult.bitsGain} / +{finalResult.expGain}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 font-chakra">DATA SHARDS</div>
                <div className="text-cyan-300 font-bold text-sm flex items-center justify-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />+{finalResult.shardsGained}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={startBlitz}
                className="flex-1 min-h-[46px] rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-chakra font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-4 h-4 text-amber-300" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  onClose();
                }}
                className="flex-1 min-h-[46px] rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-chakra font-extrabold text-sm cursor-pointer"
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
