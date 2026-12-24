import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import type { User } from 'firebase/auth';
import { DIGIMON_DATABASE } from '../data/digidex';
import { DigimonSpecies, PetState } from '../types/digimon';
import { sound } from '../utils/audio';
import {
  deleteTamerLoungeMessage,
  formatTamerLoungeError,
  LoungeTopic,
  sendTamerLoungeMessage,
  subscribeToTamerLounge,
  TamerLoungeMessage,
} from '../utils/tamerLounge';
import { DigimonSprite } from './DigimonSprite';
import { ArrowLeft, LogIn, MessageSquare, Send, Trash2, Users, X } from 'lucide-react';

interface DigiChatProps {
  pet: PetState;
  playerName?: string;
  species?: DigimonSpecies;
  isOpen: boolean;
  onClose: () => void;
  authUser?: User | null;
  onSignInGoogle?: () => void;
}

const TOPIC_META: Record<LoungeTopic, { label: string; shortLabel: string; accent: string }> = {
  general: {
    label: 'General Chat',
    shortLabel: 'GENERAL',
    accent: 'text-slate-300 border-slate-700',
  },
  tips: {
    label: 'Training & Tips',
    shortLabel: 'TIP',
    accent: 'text-emerald-300 border-emerald-500/45',
  },
  battle_pin: {
    label: 'PvP Room PIN',
    shortLabel: 'PVP PIN',
    accent: 'text-cyan-300 border-cyan-500/45',
  },
};

function formatRelativeTime(ms: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export const DigiChat: React.FC<DigiChatProps> = ({
  pet,
  playerName,
  species,
  isOpen,
  onClose,
  authUser = null,
  onSignInGoogle,
}) => {
  const goBack = useModalBack();
  const [messages, setMessages] = useState<TamerLoungeMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loungeError, setLoungeError] = useState<string | null>(null);
  const [filterTopic, setFilterTopic] = useState<'all' | LoungeTopic>('all');
  const [composeTopic, setComposeTopic] = useState<LoungeTopic>('general');
  const [draftText, setDraftText] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const listBottomRef = useRef<HTMLDivElement | null>(null);

  const activeTamerName =
    (playerName ?? pet.playerName ?? authUser?.displayName ?? '').trim() || 'Tamer';
  const activePartnerName =
    pet.stage === 'egg'
      ? pet.nickname?.trim() || 'Digitama'
      : pet.nickname?.trim() || species?.name || 'Digimon';

  useEffect(() => {
    if (!isOpen || !authUser) {
      setMessages([]);
      setIsLoading(false);
      setLoungeError(null);
      return;
    }

    setIsLoading(true);
    setLoungeError(null);

    const unsubscribe = subscribeToTamerLounge(
      (nextMessages) => {
        setMessages(nextMessages);
        setIsLoading(false);
      },
      (err) => {
        setIsLoading(false);
        setLoungeError(formatTamerLoungeError(err, 'Unable to load Tamers Lounge messages.'));
      }
    );

    return () => {
      unsubscribe();
    };
  }, [isOpen, authUser]);

  const filteredMessages = useMemo(() => {
    if (filterTopic === 'all') return messages;
    return messages.filter((m) => m.topic === filterTopic);
  }, [messages, filterTopic]);

  useEffect(() => {
    if (isOpen && filteredMessages.length > 0) {
      listBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [isOpen, filteredMessages.length]);

  if (!isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || isSending) return;
    const cleanText = draftText.trim();
    if (!cleanText) return;

    sound.playButton();
    setIsSending(true);
    setLoungeError(null);

    try {
      await sendTamerLoungeMessage({
        user: authUser,
        tamerName: activeTamerName,
        digimonName: activePartnerName,
        speciesId: pet.currentSpeciesId || 'botamon',
        stage: pet.stage,
        topic: composeTopic,
        text: cleanText,
      });
      setDraftText('');
    } catch (err) {
      sound.playAlert();
      setLoungeError(formatTamerLoungeError(err, 'Failed to send message. Please try again.'));
    } finally {
      setIsSending(false);
    }
  };

  const handleDelete = async (messageId: string) => {
    if (deletingId) return;
    sound.playButton();
    setDeletingId(messageId);
    setLoungeError(null);
    try {
      await deleteTamerLoungeMessage(messageId);
    } catch (err) {
      sound.playAlert();
      setLoungeError(formatTamerLoungeError(err, 'Unable to delete message.'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/90 backdrop-blur-md android-safe-modal">
      <div className="relative w-full max-w-2xl bg-slate-900 border-2 border-pink-500/45 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => goBack(() => {
                sound.playButton();
                onClose();
              })}
              className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h3 className="font-chakra font-bold text-white text-lg truncate">
                TAMERS LOUNGE
              </h3>
              <p className="text-slate-400 text-xs truncate">
                Live multiplayer chat · Share strategy tips &amp; Colosseum PINs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close Tamers Lounge"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!authUser ? (
          <div className="py-10 px-4 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-pink-500/15 border border-pink-500/35 flex items-center justify-center text-pink-300">
              <Users className="w-7 h-7" />
            </div>
            <div className="max-w-md space-y-1.5">
              <h4 className="font-chakra font-bold text-white text-lg">
                Sign in to Join Live Chat
              </h4>
              <p className="text-xs sm:text-sm font-chakra text-slate-300 leading-relaxed">
                Sign in with your Google account to talk live with other Digivice Tamers, exchange battle and training tips, or drop 4-digit PvP room PINs.
              </p>
            </div>
            {onSignInGoogle && (
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  onSignInGoogle();
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-chakra font-bold text-sm flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign in with Google</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Channel Filter Tabs */}
            <div className="flex items-center justify-between gap-2 py-2.5 border-b border-slate-800/80 shrink-0 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'general', 'tips', 'battle_pin'] as const).map((tab) => {
                  const active = filterTopic === tab;
                  const label =
                    tab === 'all'
                      ? 'All'
                      : tab === 'general'
                      ? 'General'
                      : tab === 'tips'
                      ? 'Tips'
                      : 'PvP PINs';
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        setFilterTopic(tab);
                      }}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-chakra font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-pink-500/20 border-pink-400 text-pink-200'
                          : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] font-chakra text-slate-400">
                Posting as <strong className="text-slate-200">{activeTamerName}</strong> · {activePartnerName}
              </span>
            </div>

            {loungeError && (
              <div className="mt-2.5 p-2.5 rounded-xl bg-rose-950/75 border border-rose-500/50 text-rose-200 text-xs font-chakra shrink-0">
                {loungeError}
              </div>
            )}

            {/* Live Message Feed */}
            <div className="flex-1 min-h-[220px] overflow-y-auto py-3 space-y-2.5 pr-1">
              {isLoading ? (
                <div className="py-12 text-center text-xs font-chakra text-slate-400">
                  Connecting to Tamers Lounge...
                </div>
              ) : filteredMessages.length === 0 ? (
                <div className="py-12 text-center space-y-1">
                  <p className="font-chakra font-bold text-slate-300 text-sm">
                    No messages in this channel yet.
                  </p>
                  <p className="font-chakra text-slate-500 text-xs">
                    Say hello, share a tip, or post a PvP room PIN below!
                  </p>
                </div>
              ) : (
                filteredMessages.map((msg) => {
                  const isOwn = msg.senderUid === authUser.uid;
                  const msgSpecies = DIGIMON_DATABASE[msg.speciesId];
                  const topicInfo = TOPIC_META[msg.topic];

                  return (
                    <div
                      key={msg.messageId}
                      className={`p-3 rounded-2xl border flex items-start gap-3 ${
                        isOwn
                          ? 'bg-pink-950/25 border-pink-500/35'
                          : 'bg-slate-950/80 border-slate-800'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                        {msgSpecies ? (
                          <DigimonSprite species={msgSpecies} action="idle" scale={0.46} />
                        ) : (
                          <span className="text-lg">📟</span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0 flex-wrap">
                            <span className="font-chakra font-bold text-white text-sm truncate">
                              {msg.tamerName}
                            </span>
                            <span className="text-[11px] font-chakra text-slate-400 truncate">
                              {msg.digimonName} · {msg.stage.toUpperCase()}
                            </span>
                            <span
                              className={`text-[10px] font-pixel px-1.5 py-0.5 rounded border ${topicInfo.accent}`}
                            >
                              {topicInfo.shortLabel}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[11px] font-chakra text-slate-500">
                              {formatRelativeTime(msg.createdAtMs)}
                            </span>
                            {isOwn && (
                              <button
                                type="button"
                                disabled={deletingId === msg.messageId}
                                onClick={() => handleDelete(msg.messageId)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-rose-950/40 transition-colors cursor-pointer"
                                title="Delete your message"
                                aria-label="Delete message"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="mt-1 text-slate-200 text-xs sm:text-sm font-display break-words whitespace-pre-wrap leading-relaxed">
                          {msg.text}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={listBottomRef} />
            </div>

            {/* Compose Form */}
            <form
              onSubmit={handleSend}
              className="pt-3 border-t border-slate-800 space-y-2 shrink-0"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-chakra text-slate-400">Tag:</span>
                  {(['general', 'tips', 'battle_pin'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        setComposeTopic(t);
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-chakra font-bold cursor-pointer ${
                        composeTopic === t
                          ? 'bg-slate-800 border-pink-400 text-pink-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {TOPIC_META[t].label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] font-chakra text-slate-500 tabular-nums">
                  {draftText.length}/280
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={280}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder="Write a message, share a strategy tip, or drop a 4-digit PIN..."
                  className="flex-1 min-w-0 min-h-[44px] bg-slate-950 border border-slate-700 focus:border-pink-400 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder-slate-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={!draftText.trim() || isSending}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-pink-500 hover:bg-pink-400 disabled:opacity-45 text-slate-950 font-chakra font-bold text-xs sm:text-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSending ? 'Sending' : 'Send'}</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
