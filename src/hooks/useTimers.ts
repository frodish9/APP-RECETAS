import { useCallback, useEffect, useState } from 'react';
import { playTimerChime } from '../utils/sound';

export interface ActiveTimer {
  key: string;
  label: string;
  recipeTitle: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  finished: boolean;
}

export function useTimers() {
  const [timers, setTimers] = useState<Record<string, ActiveTimer>>({});

  useEffect(() => {
    const hasRunning = Object.values(timers).some((t) => t.running);
    if (!hasRunning) return;

    const interval = window.setInterval(() => {
      let chimeTriggered = false;
      setTimers((prev) => {
        const next: Record<string, ActiveTimer> = { ...prev };
        for (const [key, timer] of Object.entries(prev)) {
          if (!timer.running) continue;
          if (timer.remainingSeconds <= 1) {
            next[key] = {
              ...timer,
              remainingSeconds: 0,
              running: false,
              finished: true,
            };
            chimeTriggered = true;
          } else {
            next[key] = {
              ...timer,
              remainingSeconds: timer.remainingSeconds - 1,
            };
          }
        }
        return next;
      });
      if (chimeTriggered) {
        playTimerChime();
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timers]);

  const startOrToggleTimer = useCallback(
    (key: string, totalSeconds: number, label: string, recipeTitle: string) => {
      setTimers((prev) => {
        const existing = prev[key];
        if (!existing) {
          return {
            ...prev,
            [key]: {
              key,
              label,
              recipeTitle,
              totalSeconds,
              remainingSeconds: totalSeconds,
              running: true,
              finished: false,
            },
          };
        }
        if (existing.finished) {
          return {
            ...prev,
            [key]: {
              ...existing,
              remainingSeconds: existing.totalSeconds,
              running: true,
              finished: false,
            },
          };
        }
        return {
          ...prev,
          [key]: {
            ...existing,
            running: !existing.running,
          },
        };
      });
    },
    []
  );

  const resetTimer = useCallback((key: string) => {
    setTimers((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      return {
        ...prev,
        [key]: {
          ...existing,
          remainingSeconds: existing.totalSeconds,
          running: false,
          finished: false,
        },
      };
    });
  }, []);

  const addMinute = useCallback((key: string) => {
    setTimers((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      return {
        ...prev,
        [key]: {
          ...existing,
          remainingSeconds: existing.remainingSeconds + 60,
          totalSeconds: Math.max(existing.totalSeconds, existing.remainingSeconds + 60),
          finished: false,
        },
      };
    });
  }, []);

  const dismissTimer = useCallback((key: string) => {
    setTimers((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }, []);

  return {
    timers,
    activeTimerList: Object.values(timers),
    startOrToggleTimer,
    resetTimer,
    addMinute,
    dismissTimer,
  };
}
