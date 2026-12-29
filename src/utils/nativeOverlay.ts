import { registerPlugin, Capacitor, PluginListenerHandle } from '@capacitor/core';

export interface OverlayLaunchParams {
  speciesName: string;
  spriteUrl: string;
  sheetWidth?: number;
  sheetHeight?: number;
  stageWidth?: number;
  stageHeight?: number;
  groundOffset?: number;
  frameX: number;
  frameY: number;
  frameW: number;
  frameH: number;
  frameRotate?: number;
  standingFramesJson?: string;
  walkingFramesJson?: string;
  sleepingFramesJson?: string;
  eatingFramesJson?: string;
  faintFramesJson?: string;
  quotesJson?: string;
  isFlying?: boolean;
  isSleeping?: boolean;
  gridRowRatiosJson?: string;
  previewRowIndex?: number;
  hunger?: number;
  happiness?: number;
  energy?: number;
  poopCount?: number;
  isSick?: boolean;
  isSleepy?: boolean;
  isInjured?: boolean;
  canEvolve?: boolean;
  strength?: number;
  weight?: number;
  battlesWon?: number;
  battlesTotal?: number;
  careMistakes?: number;
  bigMeatStock?: number;
  sirloinStock?: number;
  mushroomStock?: number;
  berryStock?: number;
  carrotStock?: number;
  broccoliStock?: number;
  bananaStock?: number;
  melonStock?: number;
  fishStock?: number;
  lastFedFood?: 'meat' | 'sirloin' | 'mushroom' | 'berry' | 'carrot' | 'broccoli' | 'banana' | 'melon' | 'fish';
  vitaminStock?: number;
  stage?: string;
  isFrozen?: boolean;
  hungerHeartMsStr?: string;
  lastHungerDropAtMsStr?: string;
  poopIntervalMsStr?: string;
  lastPoopAtMsStr?: string;
  evolvedMessage?: string;
  nextEvoTriggerMsStr?: string;
  nextEvoPayloadJson?: string;
  sleepWakeAtMsStr?: string;
  speciesId?: string;
  attribute?: string;
  speciesType?: string;
  description?: string;
  signatureMove?: string;
  crestName?: string;
  tamerName?: string;
  playerName?: string;
  tamerProfileJson?: string;
  talkEndpointsJson?: string;
  speakEndpointsJson?: string;
  voicePresetTag?: string;
  neuralVoiceName?: string;
  neuralVoiceStyle?: string;
  voicePitch?: number;
  voiceRate?: number;
  neuralPlaybackRate?: number;
  neuralPlaybackPitch?: number;
  voiceGender?: string;
  soundMuted?: boolean;
  overlayScale?: number;
  enterFromEdge?: boolean;
  enterFromLeft?: boolean;
  playerMaxHp?: number;
  playerHp?: number;
  playerOffense?: number;
  playerDefense?: number;
  playerSpeed?: number;
  playerMoveName?: string;
  playerMovePower?: number;
  playerMoveElement?: string;
  playerElement?: string;
  playerCritBonus?: number;
  playerLifestealPct?: number;
  playerBitsMult?: number;
  invasionPoolJson?: string;
  recoverySmallStock?: number;
  recoveryMediumStock?: number;
  recoveryLargeStock?: number;
  recoveryMaxStock?: number;
}

export interface OverlayPluginInterface {
  checkPermission(): Promise<{ granted: boolean }>;
  requestPermission(): Promise<{ success: boolean; prompted?: boolean }>;
  startOverlay(options: OverlayLaunchParams): Promise<{ success: boolean }>;
  stopOverlay(): Promise<{ success: boolean }>;
  departForBattle(options?: { reason?: 'battle' | 'adventure' | 'training' }): Promise<{ started: boolean }>;
  isOverlayActive(): Promise<{ active: boolean; permissionGranted?: boolean }>;
  addListener(
    eventName: 'overlayStateChanged',
    listenerFunc: (event: { active: boolean }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'stepsUpdated',
    listenerFunc: (event: { delta: number; todaySteps: number }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'pedometerStateChanged',
    listenerFunc: (event: { enabled: boolean }) => void
  ): Promise<PluginListenerHandle>;
  getPedometerStatus(): Promise<PedometerStatus>;
  setPedometerEnabled(options: { enabled: boolean; partnerName?: string }): Promise<PedometerStatus>;
  consumePendingSteps(): Promise<{ delta: number; todaySteps: number; enabled: boolean; sensorType: string }>;
  consumePendingEvolution(): Promise<{ speciesId: string | null; evolvedAt: number }>;
  consumePendingCareActions(): Promise<{
    meatUsed: number;
    sirloinUsed?: number;
    mushroomUsed?: number;
    berryUsed?: number;
    carrotUsed?: number;
    broccoliUsed?: number;
    bananaUsed?: number;
    melonUsed?: number;
    fishUsed?: number;
    vitUsed: number;
    vitHealCount?: number;
    vitTimestampsJson?: string;
    praiseCount: number;
    ballPlayCount?: number;
    rubCount?: number;
    lastMeatAtMs?: number;
    poopCleaned?: boolean;
    poopCleanCount?: number;
    lastPoopCleanedAtMs?: number;
    pendingUserMessagesJson?: string;
    pendingInvasionsJson?: string;
    recoverySmallUsed?: number;
    recoveryMediumUsed?: number;
    recoveryLargeUsed?: number;
    recoveryMaxUsed?: number;
  }>;
  enterPip(): Promise<{ success: boolean }>;
  requestNotificationPermission(): Promise<{ granted: boolean }>;
  showCareNotification(options: { id: number; title: string; body: string; tag?: string }): Promise<{ success: boolean }>;
  scheduleCareNotifications(options: {
    petName: string;
    hungryAtMs: string;
    starvingAtMs: string;
    nextPoopAtMs: string;
    nextPoopCount: number;
    poop2AtMs?: string;
    poop3AtMs?: string;
    poopFullAtMs: string;
    bedtimeAtMs?: string;
    wakeUpAtMs?: string;
  }): Promise<{ success: boolean }>;
  cancelCareNotifications(): Promise<{ success: boolean }>;
  setSoundMuted(options: { muted: boolean }): Promise<{ success: boolean }>;
  setOverlayScale(options: { scale: number }): Promise<{ success: boolean }>;
  savePngToGallery(options: {
    dataUrl: string;
    filename: string;
  }): Promise<{ success: boolean; uri?: string; filename?: string; savedPath?: string }>;
  sharePngImage(options: { dataUrl: string; filename: string }): Promise<{ success: boolean }>;
}

export const OverlayPlugin = registerPlugin<OverlayPluginInterface>('OverlayPlugin');

export async function checkOverlayPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return true;
  try {
    const res = await OverlayPlugin.checkPermission();
    return !!res?.granted;
  } catch (err) {
    console.warn('checkOverlayPermission error:', err);
    return false;
  }
}

export async function requestOverlayPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return true;
  try {
    const res = await OverlayPlugin.requestPermission();
    return !!res?.success;
  } catch (err) {
    console.warn('requestOverlayPermission error:', err);
    return false;
  }
}

export async function startNativeFloatingOverlay(
  params: OverlayLaunchParams,
  options?: { promptPermission?: boolean }
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const granted = await checkOverlayPermission();
    if (!granted) {
      if (options?.promptPermission) {
        await requestOverlayPermission();
      }
      return false;
    }
    const res = await OverlayPlugin.startOverlay(params);
    return !!res?.success;
  } catch (err) {
    console.warn('startNativeFloatingOverlay error:', err);
    return false;
  }
}

export async function stopNativeFloatingOverlay(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await OverlayPlugin.stopOverlay();
    return !!res?.success;
  } catch (err) {
    console.warn('stopNativeFloatingOverlay error:', err);
    return false;
  }
}

export async function departNativeOverlayForBattle(
  reason: 'battle' | 'adventure' | 'training' = 'battle'
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await OverlayPlugin.departForBattle({ reason });
    return !!res?.started;
  } catch (err) {
    console.warn('departNativeOverlayForBattle error:', err);
    return false;
  }
}

export async function getNativeOverlayStatus(): Promise<{ active: boolean; permissionGranted: boolean }> {
  if (!Capacitor.isNativePlatform()) {
    return { active: false, permissionGranted: true };
  }
  try {
    const res = await OverlayPlugin.isOverlayActive();
    const permissionGranted =
      typeof res?.permissionGranted === 'boolean'
        ? res.permissionGranted
        : await checkOverlayPermission();
    return {
      active: !!res?.active,
      permissionGranted,
    };
  } catch {
    return { active: false, permissionGranted: false };
  }
}

export async function isNativeOverlayActive(): Promise<boolean> {
  const status = await getNativeOverlayStatus();
  return status.active;
}

export function onNativeOverlayStateChanged(listener: (active: boolean) => void): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};
  let disposed = false;
  let handle: PluginListenerHandle | null = null;

  OverlayPlugin.addListener('overlayStateChanged', (event) => {
    if (!disposed) {
      listener(Boolean(event?.active));
    }
  })
    .then((h) => {
      if (disposed) {
        h.remove().catch(() => {});
      } else {
        handle = h;
      }
    })
    .catch(() => {});

  return () => {
    disposed = true;
    if (handle) {
      handle.remove().catch(() => {});
      handle = null;
    }
  };
}

export async function consumeNativeOverlayEvolution(): Promise<{ speciesId: string | null; evolvedAt: number }> {
  if (!Capacitor.isNativePlatform()) return { speciesId: null, evolvedAt: 0 };
  try {
    const res = await OverlayPlugin.consumePendingEvolution();
    return {
      speciesId: res?.speciesId || null,
      evolvedAt: typeof res?.evolvedAt === 'number' ? res.evolvedAt : 0,
    };
  } catch {
    return { speciesId: null, evolvedAt: 0 };
  }
}

export async function consumeNativeOverlayCareActions(): Promise<{
  meatUsed: number;
  sirloinUsed: number;
  mushroomUsed: number;
  berryUsed: number;
  carrotUsed: number;
  broccoliUsed: number;
  bananaUsed: number;
  melonUsed: number;
  fishUsed: number;
  vitUsed: number;
  vitHealCount: number;
  vitTimestampsMs: number[];
  praiseCount: number;
  ballPlayCount: number;
  rubCount: number;
  lastMeatAtMs: number;
  poopCleaned: boolean;
  poopCleanCount: number;
  lastPoopCleanedAtMs: number;
  pendingUserMessages: string[];
  pendingInvasions: any[];
  recoverySmallUsed: number;
  recoveryMediumUsed: number;
  recoveryLargeUsed: number;
  recoveryMaxUsed: number;
}> {
  if (!Capacitor.isNativePlatform()) {
    return {
      meatUsed: 0,
      sirloinUsed: 0,
      mushroomUsed: 0,
      berryUsed: 0,
      carrotUsed: 0,
      broccoliUsed: 0,
      bananaUsed: 0,
      melonUsed: 0,
      fishUsed: 0,
      vitUsed: 0,
      vitHealCount: 0,
      vitTimestampsMs: [],
      praiseCount: 0,
      ballPlayCount: 0,
      rubCount: 0,
      lastMeatAtMs: 0,
      poopCleaned: false,
      poopCleanCount: 0,
      lastPoopCleanedAtMs: 0,
      pendingUserMessages: [],
      pendingInvasions: [],
      recoverySmallUsed: 0,
      recoveryMediumUsed: 0,
      recoveryLargeUsed: 0,
      recoveryMaxUsed: 0,
    };
  }
  try {
    const res = await OverlayPlugin.consumePendingCareActions();
    let pendingUserMessages: string[] = [];
    if (res?.pendingUserMessagesJson) {
      try {
        const parsed = JSON.parse(res.pendingUserMessagesJson);
        if (Array.isArray(parsed)) {
          pendingUserMessages = parsed.filter((m): m is string => typeof m === 'string' && m.trim().length > 0);
        }
      } catch {}
    }
    let pendingInvasions: any[] = [];
    if (res?.pendingInvasionsJson) {
      try {
        const parsedInv = JSON.parse(res.pendingInvasionsJson);
        if (Array.isArray(parsedInv)) {
          pendingInvasions = parsedInv.filter((item) => item && typeof item === 'object' && typeof item.enemySpeciesId === 'string');
        }
      } catch {}
    }
    let vitTimestampsMs: number[] = [];
    if (res?.vitTimestampsJson) {
      try {
        const parsedTs = JSON.parse(res.vitTimestampsJson);
        if (Array.isArray(parsedTs)) {
          vitTimestampsMs = parsedTs.filter((t): t is number => typeof t === 'number' && Number.isFinite(t));
        }
      } catch {}
    }
    const poopCleaned = Boolean(res?.poopCleaned);
    return {
      meatUsed: typeof res?.meatUsed === 'number' ? res.meatUsed : 0,
      sirloinUsed: typeof res?.sirloinUsed === 'number' ? res.sirloinUsed : 0,
      mushroomUsed: typeof res?.mushroomUsed === 'number' ? res.mushroomUsed : 0,
      berryUsed: typeof res?.berryUsed === 'number' ? res.berryUsed : 0,
      carrotUsed: typeof res?.carrotUsed === 'number' ? res.carrotUsed : 0,
      broccoliUsed: typeof res?.broccoliUsed === 'number' ? res.broccoliUsed : 0,
      bananaUsed: typeof res?.bananaUsed === 'number' ? res.bananaUsed : 0,
      melonUsed: typeof res?.melonUsed === 'number' ? res.melonUsed : 0,
      fishUsed: typeof res?.fishUsed === 'number' ? res.fishUsed : 0,
      vitUsed: typeof res?.vitUsed === 'number' ? res.vitUsed : 0,
      vitHealCount: typeof res?.vitHealCount === 'number' ? res.vitHealCount : 0,
      vitTimestampsMs,
      praiseCount: typeof res?.praiseCount === 'number' ? res.praiseCount : 0,
      ballPlayCount: typeof res?.ballPlayCount === 'number' ? res.ballPlayCount : 0,
      rubCount: typeof res?.rubCount === 'number' ? res.rubCount : 0,
      lastMeatAtMs: typeof res?.lastMeatAtMs === 'number' ? res.lastMeatAtMs : 0,
      poopCleaned,
      poopCleanCount: typeof res?.poopCleanCount === 'number' ? res.poopCleanCount : poopCleaned ? 1 : 0,
      lastPoopCleanedAtMs: typeof res?.lastPoopCleanedAtMs === 'number' ? res.lastPoopCleanedAtMs : 0,
      pendingUserMessages,
      pendingInvasions,
      recoverySmallUsed: typeof res?.recoverySmallUsed === 'number' ? res.recoverySmallUsed : 0,
      recoveryMediumUsed: typeof res?.recoveryMediumUsed === 'number' ? res.recoveryMediumUsed : 0,
      recoveryLargeUsed: typeof res?.recoveryLargeUsed === 'number' ? res.recoveryLargeUsed : 0,
      recoveryMaxUsed: typeof res?.recoveryMaxUsed === 'number' ? res.recoveryMaxUsed : 0,
    };
  } catch {
    return {
      meatUsed: 0,
      sirloinUsed: 0,
      mushroomUsed: 0,
      berryUsed: 0,
      carrotUsed: 0,
      broccoliUsed: 0,
      bananaUsed: 0,
      melonUsed: 0,
      fishUsed: 0,
      vitUsed: 0,
      vitHealCount: 0,
      vitTimestampsMs: [],
      praiseCount: 0,
      ballPlayCount: 0,
      rubCount: 0,
      lastMeatAtMs: 0,
      poopCleaned: false,
      poopCleanCount: 0,
      lastPoopCleanedAtMs: 0,
      pendingUserMessages: [],
      pendingInvasions: [],
      recoverySmallUsed: 0,
      recoveryMediumUsed: 0,
      recoveryLargeUsed: 0,
      recoveryMaxUsed: 0,
    };
  }
}

export async function syncNativeOverlayMute(muted: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await OverlayPlugin.setSoundMuted({ muted });
  } catch {}
}

export async function syncNativeOverlayScale(scale: number): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await OverlayPlugin.setOverlayScale({ scale });
  } catch {}
}

export interface PedometerStatus {
  available: boolean;
  enabled: boolean;
  permissionGranted: boolean;
  permissionRequired?: boolean;
  todaySteps: number;
  pendingSteps: number;
  sensorType: 'step_counter' | 'step_detector' | 'accelerometer' | 'none' | string;
}

export async function getNativePedometerStatus(): Promise<PedometerStatus | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    return await OverlayPlugin.getPedometerStatus();
  } catch {
    return null;
  }
}

export async function setNativePedometerEnabled(
  enabled: boolean,
  partnerName?: string
): Promise<PedometerStatus | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    return await OverlayPlugin.setPedometerEnabled({ enabled, partnerName });
  } catch {
    return null;
  }
}

export async function consumeNativePendingSteps(): Promise<{
  delta: number;
  todaySteps: number;
  enabled: boolean;
  sensorType: string;
} | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    return await OverlayPlugin.consumePendingSteps();
  } catch {
    return null;
  }
}

export function subscribeNativeSteps(
  callback: (delta: number, todaySteps: number) => void
): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};
  let handle: PluginListenerHandle | null = null;
  let cancelled = false;
  OverlayPlugin.addListener('stepsUpdated', (event) => {
    if (event && typeof event.delta === 'number' && event.delta > 0) {
      callback(event.delta, typeof event.todaySteps === 'number' ? event.todaySteps : 0);
    }
  })
    .then((h) => {
      if (cancelled) {
        h.remove().catch(() => {});
      } else {
        handle = h;
      }
    })
    .catch(() => {});
  return () => {
    cancelled = true;
    handle?.remove().catch(() => {});
  };
}

export function subscribeNativePedometerState(
  callback: (enabled: boolean) => void
): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};
  let handle: PluginListenerHandle | null = null;
  let cancelled = false;
  OverlayPlugin.addListener('pedometerStateChanged', (event) => {
    if (event && typeof event.enabled === 'boolean') {
      callback(event.enabled);
    }
  })
    .then((h) => {
      if (cancelled) {
        h.remove().catch(() => {});
      } else {
        handle = h;
      }
    })
    .catch(() => {});
  return () => {
    cancelled = true;
    handle?.remove().catch(() => {});
  };
}

export async function saveNativePngToGallery(
  dataUrl: string,
  filename: string
): Promise<{ success: boolean; savedPath?: string; uri?: string; error?: string } | null> {
  if (!Capacitor.isNativePlatform() || !dataUrl) return null;
  try {
    const res = await OverlayPlugin.savePngToGallery({ dataUrl, filename });
    if (res?.success) {
      return {
        success: true,
        savedPath: res.savedPath,
        uri: res.uri,
      };
    }
    return { success: false, error: 'Gallery save returned unsuccessful.' };
  } catch (err: any) {
    const msg = err?.message || String(err || 'Unknown native save error');
    console.warn('saveNativePngToGallery error:', err);
    return { success: false, error: msg };
  }
}

export async function shareNativePngImage(
  dataUrl: string,
  filename: string
): Promise<boolean> {
  if (!Capacitor.isNativePlatform() || !dataUrl) return false;
  try {
    const res = await OverlayPlugin.sharePngImage({ dataUrl, filename });
    return Boolean(res?.success);
  } catch (err) {
    console.warn('shareNativePngImage error:', err);
    return false;
  }
}
