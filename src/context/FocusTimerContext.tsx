import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { FocusMode } from '../types/schema';
import { useWorkspace } from './WorkspaceContext';
import { useToast } from './ToastContext';

interface FocusTimerContextValue {
  mode: FocusMode;
  durationSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  linkedTaskId: string | null;
  customMinutes: number;
  setLinkedTaskId: (taskId: string | null) => void;
  selectMode: (mode: FocusMode, customMins?: number) => void;
  setCustomMinutes: (mins: number) => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  completeEarly: () => void;
  formattedTime: string;
  progressPercent: number;
}

const FocusTimerContext = createContext<FocusTimerContextValue | null>(null);

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.9);
  } catch {
    // Ignore audio context restriction errors
  }
}

export const FocusTimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { dataset, logFocusSession } = useWorkspace();
  const { showToast } = useToast();

  const defaultFocus = dataset?.user_preferences.default_focus_minutes ?? 25;
  const defaultShort = dataset?.user_preferences.default_short_break_minutes ?? 5;
  const defaultLong = dataset?.user_preferences.default_long_break_minutes ?? 15;

  const [mode, setMode] = useState<FocusMode>('focus');
  const [customMinutes, setCustomMinutesState] = useState<number>(35);
  const [durationSeconds, setDurationSeconds] = useState<number>(defaultFocus * 60);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(defaultFocus * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [linkedTaskId, setLinkedTaskId] = useState<string | null>(null);

  // Wall-clock deadline ref guarantees accurate timing even when switching views or browser throttles
  const endTimeRef = useRef<number | null>(null);
  const completedLockRef = useRef<boolean>(false);

  const getModeMinutes = useCallback(
    (m: FocusMode, overrideCustom?: number): number => {
      if (m === 'focus') return defaultFocus;
      if (m === 'short_break') return defaultShort;
      if (m === 'long_break') return defaultLong;
      return Math.max(1, Math.min(180, overrideCustom ?? customMinutes));
    },
    [customMinutes, defaultFocus, defaultLong, defaultShort]
  );

  const handleSessionFinished = useCallback(
    (minutesLogged: number) => {
      if (completedLockRef.current) return;
      completedLockRef.current = true;
      setIsRunning(false);
      endTimeRef.current = null;

      if (dataset?.user_preferences.sound_enabled !== false) {
        playGentleChime();
      }

      if (mode === 'focus' || mode === 'custom') {
        if (minutesLogged >= 1) {
          logFocusSession(mode, minutesLogged, linkedTaskId);
          showToast(`Focus session complete — ${minutesLogged}m logged.`);
        } else {
          showToast('Focus session finished.', 'info');
        }
      } else {
        showToast('Break complete — ready for your next block.', 'info');
      }
    },
    [dataset?.user_preferences.sound_enabled, linkedTaskId, logFocusSession, mode, showToast]
  );

  useEffect(() => {
    if (!isRunning) return;
    const tick = () => {
      if (endTimeRef.current === null) return;
      const diffMs = endTimeRef.current - Date.now();
      const nextRemaining = Math.max(0, Math.ceil(diffMs / 1000));
      setRemainingSeconds(nextRemaining);
      if (nextRemaining <= 0) {
        const logged = Math.max(1, Math.round(durationSeconds / 60));
        handleSessionFinished(logged);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [durationSeconds, handleSessionFinished, isRunning]);

  const selectMode = useCallback(
    (nextMode: FocusMode, customMins?: number) => {
      completedLockRef.current = false;
      setIsRunning(false);
      endTimeRef.current = null;
      const mins = getModeMinutes(nextMode, customMins);
      if (nextMode === 'custom' && customMins) {
        setCustomMinutesState(mins);
      }
      setMode(nextMode);
      setDurationSeconds(mins * 60);
      setRemainingSeconds(mins * 60);
    },
    [getModeMinutes]
  );

  const setCustomMinutes = useCallback((mins: number) => {
    const safe = Math.max(1, Math.min(180, Math.round(mins)));
    setCustomMinutesState(safe);
    if (mode === 'custom' && !isRunning) {
      setDurationSeconds(safe * 60);
      setRemainingSeconds(safe * 60);
    }
  }, [isRunning, mode]);

  const start = useCallback(() => {
    completedLockRef.current = false;
    const secs = remainingSeconds <= 0 ? durationSeconds : remainingSeconds;
    setRemainingSeconds(secs);
    endTimeRef.current = Date.now() + secs * 1000;
    setIsRunning(true);
  }, [durationSeconds, remainingSeconds]);

  const pause = useCallback(() => {
    if (endTimeRef.current !== null) {
      const nextRemaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setRemainingSeconds(nextRemaining);
    }
    endTimeRef.current = null;
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    completedLockRef.current = false;
    endTimeRef.current = null;
    setIsRunning(false);
    setRemainingSeconds(durationSeconds);
  }, [durationSeconds]);

  const completeEarly = useCallback(() => {
    const elapsedSeconds = durationSeconds - remainingSeconds;
    const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    completedLockRef.current = false;
    setRemainingSeconds(0);
    handleSessionFinished(elapsedMinutes);
  }, [durationSeconds, handleSessionFinished, remainingSeconds]);

  const minsDisplay = Math.floor(remainingSeconds / 60);
  const secsDisplay = remainingSeconds % 60;
  const formattedTime = `${String(minsDisplay).padStart(2, '0')}:${String(secsDisplay).padStart(2, '0')}`;
  const progressPercent = durationSeconds > 0 ? Math.min(100, Math.max(0, ((durationSeconds - remainingSeconds) / durationSeconds) * 100)) : 0;

  return (
    <FocusTimerContext.Provider
      value={{
        mode,
        durationSeconds,
        remainingSeconds,
        isRunning,
        linkedTaskId,
        customMinutes,
        setLinkedTaskId,
        selectMode,
        setCustomMinutes,
        start,
        pause,
        reset,
        completeEarly,
        formattedTime,
        progressPercent,
      }}
    >
      {children}
    </FocusTimerContext.Provider>
  );
};

export function useFocusTimer(): FocusTimerContextValue {
  const ctx = useContext(FocusTimerContext);
  if (!ctx) throw new Error('useFocusTimer must be used within FocusTimerProvider');
  return ctx;
}
