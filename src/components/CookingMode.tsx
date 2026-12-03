import React, { useEffect, useState } from 'react';
import { formatIngredientQuantity } from '../../shared/fractions';
import type { Recipe } from '../../shared/types';
import type { ActiveTimer } from '../hooks/useTimers';
import { formatCountdown } from '../utils/sound';
import { CloseIcon, TimerIcon } from './Icons';

interface CookingModeProps {
  recipe: Recipe;
  targetServings: number;
  timers: Record<string, ActiveTimer>;
  onStartOrToggleTimer: (
    key: string,
    totalSeconds: number,
    label: string,
    recipeTitle: string
  ) => void;
  onResetTimer: (key: string) => void;
  onAddMinute: (key: string) => void;
  onClose: () => void;
}

export const CookingMode: React.FC<CookingModeProps> = ({
  recipe,
  targetServings,
  timers,
  onStartOrToggleTimer,
  onResetTimer,
  onAddMinute,
  onClose,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [showIngredients, setShowIngredients] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);

  const steps = recipe.steps;
  const currentStep = steps[stepIdx];
  const progress = steps.length > 0 ? ((stepIdx + 1) / steps.length) * 100 : 100;

  // Screen Wake Lock so the phone stays awake while cooking
  useEffect(() => {
    let sentinel: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };

    if (nav.wakeLock) {
      nav.wakeLock
        .request('screen')
        .then((s) => {
          sentinel = s;
          setWakeLockActive(true);
        })
        .catch(() => {});
    }

    return () => {
      if (sentinel) {
        sentinel.release().catch(() => {});
      }
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setStepIdx((i) => Math.min(steps.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setStepIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [steps.length, onClose]);

  const timerKey = currentStep ? `${recipe.id}::${currentStep.id}` : '';
  const activeTimer = timerKey ? timers[timerKey] : undefined;

  return (
    <div className="cooking-overlay" role="dialog" aria-modal="true" aria-label="Modo Cocina">
      <div className="cooking-topbar">
        <div>
          <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem' }}>
            {recipe.title}
          </strong>
          <span
            style={{
              display: 'block',
              fontSize: '0.78rem',
              color: 'var(--ink-muted)',
            }}
          >
            {targetServings} {targetServings === 1 ? 'ración' : 'raciones'}
            {wakeLockActive ? ' · Pantalla activa' : ''}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${showIngredients ? 'btn-sage' : 'btn-secondary'}`}
            onClick={() => setShowIngredients((v) => !v)}
          >
            {showIngredients ? 'Ocultar ingredientes' : 'Ver ingredientes'}
          </button>
          <button
            id="close-cooking-mode-btn"
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Salir del Modo Cocina"
          >
            <CloseIcon size={20} />
          </button>
        </div>
      </div>

      <div className="cooking-progress-track">
        <div className="cooking-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className={`cooking-main ${showIngredients ? 'with-drawer' : ''}`}>
        {showIngredients && (
          <aside
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-md)',
              padding: 18,
            }}
          >
            <h3 style={{ fontSize: '1.1rem', marginBottom: 12 }}>
              Ingredientes ({targetServings} rac.)
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
              {recipe.ingredients.map((ing) => {
                const qty = formatIngredientQuantity(
                  ing.amount,
                  ing.amountMax,
                  ing.unit,
                  recipe.servings,
                  targetServings
                );
                return (
                  <li key={ing.id} style={{ fontSize: '0.9rem' }}>
                    {qty && <strong style={{ color: 'var(--terracotta)' }}>{qty} </strong>}
                    {ing.name}
                  </li>
                );
              })}
            </ul>
          </aside>
        )}

        <div>
          {currentStep ? (
            <>
              <div className="cooking-step-kicker">
                Paso {stepIdx + 1} de {steps.length}
              </div>
              <p className="cooking-step-text">{currentStep.instruction}</p>

              {currentStep.timerSeconds && currentStep.timerSeconds > 0 && (
                <div
                  className={`step-timer-bar ${activeTimer?.running ? 'running' : ''} ${
                    activeTimer?.finished ? 'finished' : ''
                  }`}
                  style={{ padding: '10px 14px 10px 18px' }}
                >
                  <TimerIcon size={18} />
                  <span className="timer-readout" style={{ fontSize: '1.15rem' }}>
                    {activeTimer?.finished
                      ? '¡Tiempo completado!'
                      : formatCountdown(
                          activeTimer ? activeTimer.remainingSeconds : currentStep.timerSeconds
                        )}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      onStartOrToggleTimer(
                        timerKey,
                        currentStep.timerSeconds!,
                        `Paso ${currentStep.stepNumber}`,
                        recipe.title
                      )
                    }
                  >
                    {activeTimer?.running
                      ? 'Pausar'
                      : activeTimer?.finished
                        ? 'Repetir'
                        : activeTimer
                          ? 'Reanudar'
                          : 'Iniciar temporizador'}
                  </button>
                  {activeTimer && (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onAddMinute(timerKey)}
                      >
                        +1 min
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onResetTimer(timerKey)}
                      >
                        Reiniciar
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="cooking-step-text">Esta receta todavía no tiene pasos añadidos.</p>
          )}
        </div>
      </div>

      <div className="cooking-bottombar">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={stepIdx === 0}
          onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
        >
          ← Paso anterior
        </button>

        <span style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
          {stepIdx + 1} / {Math.max(1, steps.length)}
        </span>

        {stepIdx < steps.length - 1 ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
          >
            Siguiente paso →
          </button>
        ) : (
          <button type="button" className="btn btn-sage" onClick={onClose}>
            ¡Listo para servir!
          </button>
        )}
      </div>
    </div>
  );
};
