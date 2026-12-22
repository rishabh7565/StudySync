import { useCallback, useEffect, useRef, useState } from 'react';
import { TimerContext } from './TimerContext.jsx';
import { sessionApi } from '../services/index.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';
import { extractApiError } from '../utils/formatters.js';

const DEFAULT_DURATIONS = {
  focus: 25,
  shortBreak: 5,
  longBreak: 15,
  custom: 45,
};

function playCompletionChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.38);
    });
  } catch {
    // Ignore audio context blocks silently
  }
}

function loadSavedState(storageKey) {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (!state || !Object.hasOwn(DEFAULT_DURATIONS, state.mode)) return null;
    if (
      !Number.isInteger(state.durationMinutes) ||
      state.durationMinutes < 1 ||
      state.durationMinutes > 180
    )
      return null;
    if (
      !Number.isInteger(state.remainingSeconds) ||
      state.remainingSeconds < 0 ||
      state.remainingSeconds > state.durationMinutes * 60
    )
      return null;
    if (typeof state.notes !== 'string' || state.notes.length > 400) return null;
    if (state.isRunning && (!Number.isFinite(state.endTimestamp) || !state.startedAt)) return null;
    if (state.startedAt && !Number.isFinite(Date.parse(state.startedAt))) return null;
    return state;
  } catch {
    return null;
  }
}

export function TimerProvider({ children }) {
  const { isAuthenticated, preferences, user } = useAuth();
  const toast = useToast();

  const storageKey = `studysync_timer_v2_${user._id}`;
  const [saved] = useState(() =>
    typeof window !== 'undefined' ? loadSavedState(storageKey) : null
  );

  const [mode, setMode] = useState(saved?.mode || 'focus');
  const [durationMinutes, setDurationMinutes] = useState(
    saved?.durationMinutes || preferences?.pomodoro?.focusMinutes || DEFAULT_DURATIONS.focus
  );
  const [subjectId, setSubjectId] = useState(saved?.subjectId || '');
  const [taskId, setTaskId] = useState(saved?.taskId || '');
  const [notes, setNotes] = useState(saved?.notes || '');
  const [soundEnabled, setSoundEnabled] = useState(saved?.soundEnabled ?? true);
  const [isRunning, setIsRunning] = useState(Boolean(saved?.isRunning && saved?.endTimestamp));
  const [endTimestamp, setEndTimestamp] = useState(saved?.endTimestamp || null);
  const [startedAt, setStartedAt] = useState(saved?.startedAt || null);
  const [clientSessionId, setClientSessionId] = useState(saved?.clientSessionId || null);
  const [remainingSeconds, setRemainingSeconds] = useState(() => {
    if (saved?.isRunning && saved?.endTimestamp) {
      return Math.max(0, Math.round((saved.endTimestamp - Date.now()) / 1000));
    }
    return (
      saved?.remainingSeconds ??
      (saved?.durationMinutes || preferences?.pomodoro?.focusMinutes || DEFAULT_DURATIONS.focus) *
        60
    );
  });
  const [completedCount, setCompletedCount] = useState(saved?.completedCount || 0);
  const [lastCompletedTick, setLastCompletedTick] = useState(0);

  const finishingRef = useRef(false);

  // Persist timer state so page refreshes recover cleanly
  useEffect(() => {
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          mode,
          durationMinutes,
          subjectId,
          taskId,
          notes,
          soundEnabled,
          isRunning,
          endTimestamp,
          startedAt,
          clientSessionId,
          remainingSeconds,
          completedCount,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    storageKey,
    mode,
    durationMinutes,
    subjectId,
    taskId,
    notes,
    soundEnabled,
    isRunning,
    endTimestamp,
    startedAt,
    clientSessionId,
    remainingSeconds,
    completedCount,
  ]);

  const getModeMinutes = useCallback(
    (targetMode) => {
      if (targetMode === 'focus')
        return preferences?.pomodoro?.focusMinutes || DEFAULT_DURATIONS.focus;
      if (targetMode === 'shortBreak')
        return preferences?.pomodoro?.shortBreakMinutes || DEFAULT_DURATIONS.shortBreak;
      if (targetMode === 'longBreak')
        return preferences?.pomodoro?.longBreakMinutes || DEFAULT_DURATIONS.longBreak;
      return durationMinutes || DEFAULT_DURATIONS.custom;
    },
    [preferences, durationMinutes]
  );

  const handleTimerComplete = useCallback(async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;

    setIsRunning(false);
    setEndTimestamp(null);
    setRemainingSeconds(0);

    if (soundEnabled && preferences?.notifications?.sound !== false) {
      playCompletionChime();
    }

    const isStudyMode = mode === 'focus' || mode === 'custom';
    if (isStudyMode && isAuthenticated) {
      const ended = new Date(endTimestamp || Date.now());
      const started = startedAt
        ? new Date(startedAt)
        : new Date(ended.getTime() - durationMinutes * 60 * 1000);
      const idempotencyKey =
        clientSessionId || `pomo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      try {
        await sessionApi.create({
          subjectId: subjectId || null,
          taskId: taskId || null,
          mode: mode === 'custom' ? 'custom' : 'pomodoro',
          durationMinutes: Math.max(1, Math.round(durationMinutes)),
          startedAt: started.toISOString(),
          endedAt: ended.toISOString(),
          notes: notes.trim(),
          clientSessionId: idempotencyKey,
        });
        setCompletedCount((c) => c + 1);
        setLastCompletedTick((t) => t + 1);
        toast.success(`Saved ${durationMinutes}-minute study session.`);
      } catch (error) {
        toast.error(extractApiError(error, 'Could not save completed study session.'));
      }
    } else if (!isStudyMode) {
      toast.info('Break finished. Ready for your next focus block.');
    }

    setStartedAt(null);
    setClientSessionId(null);
    finishingRef.current = false;
  }, [
    mode,
    endTimestamp,
    soundEnabled,
    preferences,
    isAuthenticated,
    startedAt,
    durationMinutes,
    clientSessionId,
    subjectId,
    taskId,
    notes,
    toast,
  ]);

  // Tick loop aligned to wall-clock endTimestamp for zero drift across tabs
  useEffect(() => {
    if (!isRunning || !endTimestamp) return undefined;

    const tick = () => {
      const left = Math.max(0, Math.round((endTimestamp - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left <= 0) {
        handleTimerComplete();
      }
    };

    tick();
    const interval = window.setInterval(tick, 500);
    return () => window.clearInterval(interval);
  }, [isRunning, endTimestamp, handleTimerComplete]);

  const selectMode = (nextMode, customMins = null) => {
    setIsRunning(false);
    setEndTimestamp(null);
    setStartedAt(null);
    setClientSessionId(null);
    setMode(nextMode);
    const mins =
      customMins !== null ? Math.max(1, Math.min(180, customMins)) : getModeMinutes(nextMode);
    setDurationMinutes(mins);
    setRemainingSeconds(mins * 60);
  };

  const setCustomMinutes = (mins) => {
    const safe = Math.max(1, Math.min(180, Number(mins) || 25));
    setIsRunning(false);
    setEndTimestamp(null);
    setStartedAt(null);
    setClientSessionId(null);
    setMode('custom');
    setDurationMinutes(safe);
    setRemainingSeconds(safe * 60);
  };

  const start = () => {
    const secs = remainingSeconds > 0 ? remainingSeconds : durationMinutes * 60;
    const now = Date.now();
    if (!startedAt) setStartedAt(new Date(now).toISOString());
    if (!clientSessionId) {
      setClientSessionId(`pomo_${now}_${Math.random().toString(36).slice(2, 8)}`);
    }
    setRemainingSeconds(secs);
    setEndTimestamp(now + secs * 1000);
    setIsRunning(true);
  };

  const pause = () => {
    if (!isRunning) return;
    const left = endTimestamp
      ? Math.max(0, Math.round((endTimestamp - Date.now()) / 1000))
      : remainingSeconds;
    setRemainingSeconds(left);
    setEndTimestamp(null);
    setIsRunning(false);
  };

  const reset = () => {
    setIsRunning(false);
    setEndTimestamp(null);
    setStartedAt(null);
    setClientSessionId(null);
    setRemainingSeconds(durationMinutes * 60);
  };

  const progress =
    durationMinutes > 0
      ? Math.min(
          100,
          Math.max(0, ((durationMinutes * 60 - remainingSeconds) / (durationMinutes * 60)) * 100)
        )
      : 0;

  return (
    <TimerContext.Provider
      value={{
        mode,
        durationMinutes,
        remainingSeconds,
        isRunning,
        progress,
        subjectId,
        setSubjectId,
        taskId,
        setTaskId,
        notes,
        setNotes,
        soundEnabled,
        setSoundEnabled,
        completedCount,
        lastCompletedTick,
        getModeMinutes,
        selectMode,
        setCustomMinutes,
        start,
        pause,
        reset,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}
