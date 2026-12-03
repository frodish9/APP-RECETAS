import React from 'react';
import type { ActiveTimer } from '../hooks/useTimers';
import { formatCountdown } from '../utils/sound';
import { CloseIcon, TimerIcon } from './Icons';

interface FloatingTimersProps {
  timers: ActiveTimer[];
  onToggle: (key: string, totalSeconds: number, label: string, recipeTitle: string) => void;
  onDismiss: (key: string) => void;
}

export const FloatingTimers: React.FC<FloatingTimersProps> = ({
  timers,
  onToggle,
  onDismiss,
}) => {
  if (timers.length === 0) return null;

  return (
    <div className="floating-timers" aria-live="polite">
      {timers.map((timer) => (
        <div
          key={timer.key}
          className={`floating-timer-pill ${timer.finished ? 'finished' : ''}`}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <TimerIcon size={17} />
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.75rem',
                  opacity: 0.84,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 155,
                }}
              >
                {timer.label} · {timer.recipeTitle}
              </div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', fontVariantNumeric: 'tabular-nums' }}>
                {timer.finished ? '¡Tiempo listo!' : formatCountdown(timer.remainingSeconds)}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {!timer.finished && (
              <button
                type="button"
                className="btn btn-sm"
                style={{
                  background: 'rgba(255,255,255,0.16)',
                  color: '#fff',
                  padding: '4px 10px',
                  fontSize: '0.75rem',
                }}
                onClick={() =>
                  onToggle(timer.key, timer.totalSeconds, timer.label, timer.recipeTitle)
                }
              >
                {timer.running ? 'Pausar' : 'Seguir'}
              </button>
            )}
            <button
              type="button"
              className="btn btn-icon"
              style={{
                width: 28,
                height: 28,
                background: 'rgba(255,255,255,0.14)',
                color: '#fff',
              }}
              onClick={() => onDismiss(timer.key)}
              aria-label="Cerrar temporizador"
            >
              <CloseIcon size={14} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
