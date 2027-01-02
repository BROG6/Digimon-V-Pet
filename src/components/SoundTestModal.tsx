import React, { useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, X, Volume2, Sparkles, Zap } from 'lucide-react';
import { sound } from '../utils/audio';

interface SoundTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerFlashTest?: () => void;
}

const SOUND_BANK = [
  { id: 'btn-a', label: 'HW Button A (Select)', run: () => sound.playHardwareButton('select') },
  { id: 'btn-b', label: 'HW Button B (Confirm)', run: () => sound.playHardwareButton('confirm') },
  { id: 'btn-c', label: 'HW Button C (Cancel)', run: () => sound.playHardwareButton('cancel') },
  { id: 'btn-r', label: 'Reset Pinhole Click', run: () => sound.playHardwareButton('reset') },
  { id: 'evo', label: 'Digivolution Chime', run: () => sound.playEvolution() },
  { id: 'happy', label: 'Happy Reaction', run: () => sound.playHappy() },
  { id: 'alert', label: 'Care Call Beep', run: () => sound.playAlert() },
  { id: 'visit', label: 'Visitor Arrival', run: () => sound.playVisitorChime() },
];

export const SoundTestModal: React.FC<SoundTestModalProps> = ({
  isOpen,
  onClose,
  onTriggerFlashTest,
}) => {
  const goBack = useModalBack();
  const [lastPlayed, setLastPlayed] = useState<string>('Ready');

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="dv-modal-backdrop fixed inset-0 z-[210] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            data-dv-accent="amber" className="dv-modal-card w-full max-w-md rounded-2xl bg-slate-950 border-2 border-amber-400/70 shadow-2xl overflow-hidden"
          >
            <div className="dv-modal-header flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => goBack(onClose)}
                  aria-label="Back"
                  className="p-1 text-slate-400 hover:text-white cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="font-pixel text-[11px] text-amber-300 tracking-wider truncate">
                  SOUND TEST / DIAGNOSTICS
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="dv-modal-close p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="px-3 py-2 rounded-lg bg-[#0d2219] border border-emerald-500/40 font-pixel text-[9px] text-emerald-300 flex items-center justify-between">
                <span>SECRET: A • A • B • C</span>
                <span>{lastPlayed}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {SOUND_BANK.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      item.run();
                      setLastPlayed(item.id.toUpperCase());
                    }}
                    className="px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-400 text-left font-chakra text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>

              {onTriggerFlashTest && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playEvolution();
                    onTriggerFlashTest();
                    setLastPlayed('LCD-FLASH');
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  Run Retro Boot / LCD Sweep Test
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
