import React, { useEffect, useState } from 'react';
import { formatIngredientQuantity } from '../../shared/fractions';
import { PLATFORM_META } from '../../shared/platforms';
import type { Ingredient, Recipe } from '../../shared/types';
import type { ActiveTimer } from '../hooks/useTimers';
import { formatCountdown } from '../utils/sound';
import {
  ArrowLeftIcon,
  CartIcon,
  CheckIcon,
  ChefHatIcon,
  EditIcon,
  ExternalLinkIcon,
  HeartIcon,
  TimerIcon,
  TrashIcon,
} from './Icons';

interface RecipeDetailProps {
  recipe: Recipe;
  timers: Record<string, ActiveTimer>;
  onStartOrToggleTimer: (
    key: string,
    totalSeconds: number,
    label: string,
    recipeTitle: string
  ) => void;
  onResetTimer: (key: string) => void;
  onAddMinute: (key: string) => void;
  onBack: () => void;
  onToggleFavorite: (recipeId: string) => void;
  onOpenEditor: (recipe: Recipe) => void;
  onDeleteRecipe: (recipeId: string) => void;
  onAddToShoppingList: (
    ingredients: Ingredient[],
    recipeTitle: string,
    originalServings: number,
    targetServings: number
  ) => void;
  onOpenCookingMode: (targetServings: number) => void;
}

export const RecipeDetail: React.FC<RecipeDetailProps> = ({
  recipe,
  timers,
  onStartOrToggleTimer,
  onResetTimer,
  onAddMinute,
  onBack,
  onToggleFavorite,
  onOpenEditor,
  onDeleteRecipe,
  onAddToShoppingList,
  onOpenCookingMode,
}) => {
  const [targetServings, setTargetServings] = useState(recipe.servings);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setTargetServings(recipe.servings);
    setCheckedIngredients({});
    setCompletedSteps({});
    setConfirmDelete(false);
  }, [recipe.id, recipe.servings]);

  const pMeta = PLATFORM_META[recipe.platform];
  const totalTime = (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0);

  const uncheckedIngredients = recipe.ingredients.filter((i) => !checkedIngredients[i.id]);

  const toggleIngredient = (id: string) => {
    setCheckedIngredients((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleStep = (id: string) => {
    setCompletedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <article aria-label={recipe.title}>
      <div className="detail-back-bar">
        <button id="detail-back-btn" type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
          <ArrowLeftIcon size={16} />
          Volver al recetario
        </button>

        <div className="detail-actions">
          <button
            id="detail-fav-btn"
            type="button"
            className={`btn btn-sm ${recipe.isFavorite ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => onToggleFavorite(recipe.id)}
          >
            <HeartIcon size={15} filled={recipe.isFavorite} />
            {recipe.isFavorite ? 'Favorita' : 'Guardar favorita'}
          </button>
          <button
            id="detail-edit-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onOpenEditor(recipe)}
          >
            <EditIcon size={15} />
            Editar
          </button>
          {confirmDelete ? (
            <button
              id="detail-confirm-delete-btn"
              type="button"
              className="btn btn-primary btn-sm"
              style={{ background: 'var(--danger)' }}
              onClick={() => onDeleteRecipe(recipe.id)}
            >
              ¿Confirmar borrado?
            </button>
          ) : (
            <button
              id="detail-delete-btn"
              type="button"
              className="btn btn-danger-ghost btn-sm"
              onClick={() => setConfirmDelete(true)}
              aria-label="Eliminar receta"
            >
              <TrashIcon size={15} />
              Eliminar
            </button>
          )}
        </div>
      </div>

      {/* Editorial Hero */}
      <div className="detail-hero">
        <div className="detail-photo">
          <img
            src={recipe.imageUrl || '/images/recipes/shakshuka-mediterranea.jpg'}
            alt={recipe.title}
            onError={(e) => {
              e.currentTarget.src = '/images/recipes/shakshuka-mediterranea.jpg';
            }}
          />
        </div>

        <div>
          <div className="detail-badges">
            <span
              className="pill-tag"
              style={{ color: pMeta.color, backgroundColor: pMeta.bgTint }}
            >
              {pMeta.label}
            </span>
            <span
              className="pill-tag"
              style={{ color: 'var(--sage)', backgroundColor: 'var(--sage-tint)' }}
            >
              {recipe.category}
            </span>
            {recipe.authorName && (
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                por {recipe.authorName}
              </span>
            )}
          </div>

          <h1 className="detail-title">{recipe.title}</h1>
          <p className="detail-description">{recipe.description}</p>

          <div className="detail-stats">
            <div className="stat-block">
              <span className="stat-label">Raciones</span>
              <span className="stat-value">
                {targetServings} {targetServings === 1 ? 'ración' : 'raciones'}
              </span>
            </div>
            {recipe.prepTimeMinutes !== null && (
              <div className="stat-block">
                <span className="stat-label">Preparación</span>
                <span className="stat-value">{recipe.prepTimeMinutes} min</span>
              </div>
            )}
            {recipe.cookTimeMinutes !== null && (
              <div className="stat-block">
                <span className="stat-label">Cocción</span>
                <span className="stat-value">{recipe.cookTimeMinutes} min</span>
              </div>
            )}
            {totalTime > 0 && (
              <div className="stat-block">
                <span className="stat-label">Total</span>
                <span className="stat-value">{totalTime} min</span>
              </div>
            )}
          </div>

          <div className="detail-cta-row">
            <button
              id="start-cooking-mode-btn"
              type="button"
              className="btn btn-primary"
              onClick={() => onOpenCookingMode(targetServings)}
            >
              <ChefHatIcon size={18} />
              Modo Cocina a pantalla completa
            </button>

            {recipe.sourceUrl && (
              <a
                href={recipe.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
                style={{ textDecoration: 'none' }}
              >
                Ver publicación original
                <ExternalLinkIcon size={14} />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Ingredients + Steps Two-Column Layout */}
      <div className="detail-body-grid">
        <aside className="ingredients-panel" aria-label="Ingredientes">
          <div className="panel-header">
            <h2 className="panel-title">Ingredientes</h2>
            <div className="servings-control" aria-label="Ajustar raciones">
              <button
                id="servings-decrease-btn"
                type="button"
                className="servings-btn"
                disabled={targetServings <= 1}
                onClick={() => setTargetServings((s) => Math.max(1, s - 1))}
                aria-label="Reducir raciones"
              >
                −
              </button>
              <span className="servings-count">
                {targetServings} {targetServings === 1 ? 'rac.' : 'rac.'}
              </span>
              <button
                id="servings-increase-btn"
                type="button"
                className="servings-btn"
                disabled={targetServings >= 24}
                onClick={() => setTargetServings((s) => Math.min(24, s + 1))}
                aria-label="Aumentar raciones"
              >
                +
              </button>
            </div>
          </div>

          {targetServings !== recipe.servings && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--terracotta-tint)',
                color: 'var(--terracotta)',
                padding: '7px 11px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.8rem',
                fontWeight: 600,
                marginBottom: 12,
              }}
            >
              <span>Escalado desde {recipe.servings} raciones</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: '2px 8px', color: 'var(--terracotta)' }}
                onClick={() => setTargetServings(recipe.servings)}
              >
                Restaurar
              </button>
            </div>
          )}

          <ul className="ingredient-list">
            {recipe.ingredients.map((ing) => {
              const checked = Boolean(checkedIngredients[ing.id]);
              const qtyText = formatIngredientQuantity(
                ing.amount,
                ing.amountMax,
                ing.unit,
                recipe.servings,
                targetServings
              );

              return (
                <li
                  key={ing.id}
                  className={`ingredient-row ${checked ? 'checked' : ''}`}
                  onClick={() => toggleIngredient(ing.id)}
                >
                  <span className={`custom-checkbox ${checked ? 'checked' : ''}`}>
                    {checked && <CheckIcon size={13} />}
                  </span>
                  <span className="ingredient-text">
                    {qtyText && <span className="ingredient-qty">{qtyText}</span>}
                    <span>{ing.name}</span>
                    {ing.notes && <span className="ingredient-note">({ing.notes})</span>}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="ingredients-footer">
            <button
              id="add-to-shopping-btn"
              type="button"
              className="btn btn-sage"
              style={{ width: '100%' }}
              onClick={() =>
                onAddToShoppingList(
                  uncheckedIngredients.length > 0 ? uncheckedIngredients : recipe.ingredients,
                  recipe.title,
                  recipe.servings,
                  targetServings
                )
              }
            >
              <CartIcon size={16} />
              {uncheckedIngredients.length > 0 &&
              uncheckedIngredients.length < recipe.ingredients.length
                ? `Añadir ${uncheckedIngredients.length} faltantes a la compra`
                : 'Añadir ingredientes a la compra'}
            </button>
          </div>
        </aside>

        <section className="steps-panel" aria-label="Pasos de preparación">
          <div className="panel-header">
            <h2 className="panel-title">Paso a paso</h2>
            <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              {Object.values(completedSteps).filter(Boolean).length} de {recipe.steps.length} hechos
            </span>
          </div>

          <ol className="steps-list">
            {recipe.steps.map((step) => {
              const isDone = Boolean(completedSteps[step.id]);
              const timerKey = `${recipe.id}::${step.id}`;
              const activeTimer = timers[timerKey];
              const displaySeconds = activeTimer
                ? activeTimer.remainingSeconds
                : (step.timerSeconds ?? 0);

              return (
                <li key={step.id} className={`step-card ${isDone ? 'completed' : ''}`}>
                  <div className="step-header">
                    <button
                      type="button"
                      className="step-number-btn"
                      onClick={() => toggleStep(step.id)}
                    >
                      <span className="step-badge">
                        {isDone ? <CheckIcon size={14} /> : step.stepNumber}
                      </span>
                      <span>Paso {step.stepNumber}</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => toggleStep(step.id)}
                    >
                      {isDone ? 'Hecho' : 'Marcar hecho'}
                    </button>
                  </div>

                  <p className="step-instruction">{step.instruction}</p>

                  {step.timerSeconds && step.timerSeconds > 0 && (
                    <div
                      className={`step-timer-bar ${activeTimer?.running ? 'running' : ''} ${
                        activeTimer?.finished ? 'finished' : ''
                      }`}
                    >
                      <TimerIcon size={15} />
                      <span className="timer-readout">
                        {activeTimer?.finished
                          ? '¡Tiempo listo!'
                          : formatCountdown(displaySeconds)}
                      </span>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ padding: '4px 11px', fontSize: '0.78rem' }}
                        onClick={() =>
                          onStartOrToggleTimer(
                            timerKey,
                            step.timerSeconds!,
                            `Paso ${step.stepNumber}`,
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
                              : 'Iniciar'}
                      </button>
                      {activeTimer && (
                        <>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '4px 8px', fontSize: '0.76rem' }}
                            onClick={() => onAddMinute(timerKey)}
                          >
                            +1 min
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '4px 8px', fontSize: '0.76rem' }}
                            onClick={() => onResetTimer(timerKey)}
                          >
                            Reiniciar
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          {recipe.notes && (
            <div
              style={{
                marginTop: 20,
                padding: '14px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--ochre-tint)',
                fontSize: '0.9rem',
                color: 'var(--ink-secondary)',
              }}
            >
              <strong style={{ color: 'var(--ink-primary)' }}>Nota del recetario: </strong>
              {recipe.notes}
            </div>
          )}
        </section>
      </div>
    </article>
  );
};
