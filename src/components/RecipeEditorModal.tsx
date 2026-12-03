import React, { useState } from 'react';
import { classifyGroceryAisle, extractTimerSeconds } from '../../shared/culinaryEngine';
import { parseAmountToken } from '../../shared/fractions';
import { PLATFORM_META } from '../../shared/platforms';
import {
  RECIPE_CATEGORIES,
  type Ingredient,
  type Recipe,
  type RecipeCategory,
  type RecipeStep,
  type SocialPlatform,
} from '../../shared/types';
import { CloseIcon, PlusIcon, TrashIcon } from './Icons';

interface RecipeEditorModalProps {
  recipe: Recipe | null; // null = create new recipe
  onSave: (recipe: Recipe) => void;
  onClose: () => void;
}

interface EditableIngredient {
  id: string;
  amountStr: string;
  unit: string;
  name: string;
}

interface EditableStep {
  id: string;
  instruction: string;
  timerMinutesStr: string;
}

export const RecipeEditorModal: React.FC<RecipeEditorModalProps> = ({
  recipe,
  onSave,
  onClose,
}) => {
  const [title, setTitle] = useState(recipe?.title || '');
  const [description, setDescription] = useState(recipe?.description || '');
  const [imageUrl, setImageUrl] = useState(
    recipe?.imageUrl || '/images/recipes/shakshuka-mediterranea.jpg'
  );
  const [platform, setPlatform] = useState<SocialPlatform>(recipe?.platform || 'manual');
  const [sourceUrl, setSourceUrl] = useState(recipe?.sourceUrl || '');
  const [authorName, setAuthorName] = useState(recipe?.authorName || '');
  const [category, setCategory] = useState<RecipeCategory>(recipe?.category || 'Comidas');
  const [servings, setServings] = useState(String(recipe?.servings || 2));
  const [prepMin, setPrepMin] = useState(
    recipe?.prepTimeMinutes != null ? String(recipe.prepTimeMinutes) : ''
  );
  const [cookMin, setCookMin] = useState(
    recipe?.cookTimeMinutes != null ? String(recipe.cookTimeMinutes) : ''
  );
  const [notes, setNotes] = useState(recipe?.notes || '');

  const [ingredients, setIngredients] = useState<EditableIngredient[]>(
    recipe?.ingredients.length
      ? recipe.ingredients.map((i) => ({
          id: i.id,
          amountStr: i.amount != null ? String(i.amount) : '',
          unit: i.unit,
          name: i.name,
        }))
      : [{ id: 'new-i-1', amountStr: '', unit: 'g', name: '' }]
  );

  const [steps, setSteps] = useState<EditableStep[]>(
    recipe?.steps.length
      ? recipe.steps.map((s) => ({
          id: s.id,
          instruction: s.instruction,
          timerMinutesStr: s.timerSeconds ? String(Math.round(s.timerSeconds / 60)) : '',
        }))
      : [{ id: 'new-s-1', instruction: '', timerMinutesStr: '' }]
  );

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const cleanIngredients: Ingredient[] = ingredients
      .filter((i) => i.name.trim().length > 0)
      .map((i, idx) => ({
        id: i.id || `ing-${Date.now()}-${idx}`,
        amount: i.amountStr.trim() ? parseAmountToken(i.amountStr) : null,
        unit: i.unit.trim(),
        name: i.name.trim(),
        aisle: classifyGroceryAisle(i.name),
      }));

    const cleanSteps: RecipeStep[] = steps
      .filter((s) => s.instruction.trim().length > 0)
      .map((s, idx) => {
        const manualMin = Number(s.timerMinutesStr.replace(',', '.'));
        const timerSeconds =
          Number.isFinite(manualMin) && manualMin > 0
            ? Math.round(manualMin * 60)
            : extractTimerSeconds(s.instruction);
        return {
          id: s.id || `step-${Date.now()}-${idx}`,
          stepNumber: idx + 1,
          instruction: s.instruction.trim(),
          timerSeconds,
        };
      });

    const now = new Date().toISOString();
    const saved: Recipe = {
      id: recipe?.id || `receta-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      description:
        description.trim() || 'Receta guardada y personalizada en tu recetario RecetaLink.',
      imageUrl: imageUrl.trim() || '/images/recipes/shakshuka-mediterranea.jpg',
      sourceUrl: sourceUrl.trim(),
      platform,
      authorName: authorName.trim() || undefined,
      category,
      servings: Math.max(1, Math.min(50, Number(servings) || 2)),
      prepTimeMinutes: prepMin.trim() ? Math.max(0, Number(prepMin) || 0) : null,
      cookTimeMinutes: cookMin.trim() ? Math.max(0, Number(cookMin) || 0) : null,
      ingredients: cleanIngredients,
      steps: cleanSteps,
      isFavorite: recipe?.isFavorite ?? false,
      notes: notes.trim() || undefined,
      extractionMethod: recipe?.extractionMethod || 'Edición manual',
      createdAt: recipe?.createdAt || now,
      updatedAt: now,
    };

    onSave(saved);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Editor de receta">
      <div className="modal-card" style={{ maxWidth: 740 }}>
        <div className="modal-header">
          <h2 style={{ fontSize: '1.35rem' }}>
            {recipe ? 'Editar receta' : 'Crear receta nueva'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Cerrar editor"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
          <div className="modal-body">
            <div>
              <label htmlFor="ed-title" className="form-label">
                Nombre del plato *
              </label>
              <input
                id="ed-title"
                required
                type="text"
                className="input-field"
                placeholder="Ej. Arroz meloso de setas y parmesano"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="ed-desc" className="form-label">
                Descripción corta
              </label>
              <textarea
                id="ed-desc"
                className="textarea-field"
                style={{ minHeight: 72 }}
                placeholder="Un breve resumen de qué hace especial esta receta..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-grid-2">
              <div>
                <label htmlFor="ed-category" className="form-label">
                  Categoría
                </label>
                <select
                  id="ed-category"
                  className="select-field"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as RecipeCategory)}
                >
                  {RECIPE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ed-platform" className="form-label">
                  Origen / Red social
                </label>
                <select
                  id="ed-platform"
                  className="select-field"
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
                >
                  {Object.values(PLATFORM_META).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              <div>
                <label htmlFor="ed-servings" className="form-label">
                  Raciones
                </label>
                <input
                  id="ed-servings"
                  type="number"
                  min={1}
                  max={50}
                  className="input-field"
                  value={servings}
                  onChange={(e) => setServings(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="ed-prep" className="form-label">
                  Prep (min)
                </label>
                <input
                  id="ed-prep"
                  type="number"
                  min={0}
                  className="input-field"
                  placeholder="15"
                  value={prepMin}
                  onChange={(e) => setPrepMin(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="ed-cook" className="form-label">
                  Cocción (min)
                </label>
                <input
                  id="ed-cook"
                  type="number"
                  min={0}
                  className="input-field"
                  placeholder="25"
                  value={cookMin}
                  onChange={(e) => setCookMin(e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label htmlFor="ed-source-url" className="form-label">
                  Enlace original (opcional)
                </label>
                <input
                  id="ed-source-url"
                  type="text"
                  className="input-field"
                  placeholder="https://..."
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="ed-author" className="form-label">
                  Autor / Cuenta (opcional)
                </label>
                <input
                  id="ed-author"
                  type="text"
                  className="input-field"
                  placeholder="@cocinacasera"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label htmlFor="ed-image-url" className="form-label">
                  Foto (URL o elige archivo)
                </label>
                <input
                  id="ed-image-url"
                  type="text"
                  className="input-field"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="ed-image-file" className="form-label">
                  Subir foto desde tu dispositivo
                </label>
                <input
                  id="ed-image-file"
                  type="file"
                  accept="image/*"
                  className="input-field"
                  style={{ padding: '7px 10px' }}
                  onChange={handleImageFileChange}
                />
              </div>
            </div>

            {/* Ingredients repeater */}
            <div className="settings-card-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.05rem' }}>
                  Ingredientes
                </strong>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    setIngredients((prev) => [
                      ...prev,
                      { id: `ing-${Date.now()}`, amountStr: '', unit: '', name: '' },
                    ])
                  }
                >
                  <PlusIcon size={14} />
                  Añadir ingrediente
                </button>
              </div>

              {ingredients.map((ing, idx) => (
                <div key={ing.id} className="editor-list-row editor-ing-row">
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Cant."
                    value={ing.amountStr}
                    onChange={(e) =>
                      setIngredients((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, amountStr: e.target.value } : row))
                      )
                    }
                  />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Unidad"
                    value={ing.unit}
                    onChange={(e) =>
                      setIngredients((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, unit: e.target.value } : row))
                      )
                    }
                  />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Ingrediente (ej. Tomate triturado)"
                    value={ing.name}
                    onChange={(e) =>
                      setIngredients((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                      )
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-icon"
                    style={{ width: 34, height: 38 }}
                    onClick={() => setIngredients((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Eliminar ingrediente"
                  >
                    <TrashIcon size={15} />
                  </button>
                </div>
              ))}
            </div>

            {/* Steps repeater */}
            <div className="settings-card-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.05rem' }}>
                  Pasos y temporizadores
                </strong>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    setSteps((prev) => [
                      ...prev,
                      { id: `step-${Date.now()}`, instruction: '', timerMinutesStr: '' },
                    ])
                  }
                >
                  <PlusIcon size={14} />
                  Añadir paso
                </button>
              </div>

              {steps.map((step, idx) => (
                <div key={step.id} className="editor-list-row editor-step-row">
                  <textarea
                    className="textarea-field"
                    style={{ minHeight: 62 }}
                    placeholder={`Paso ${idx + 1}...`}
                    value={step.instruction}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, instruction: e.target.value } : row
                        )
                      )
                    }
                  />
                  <input
                    type="number"
                    min={0}
                    className="input-field"
                    placeholder="Min"
                    title="Minutos de temporizador para este paso (opcional)"
                    value={step.timerMinutesStr}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, timerMinutesStr: e.target.value } : row
                        )
                      )
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-icon"
                    style={{ width: 34, height: 38 }}
                    onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Eliminar paso"
                  >
                    <TrashIcon size={15} />
                  </button>
                </div>
              ))}
            </div>

            <div>
              <label htmlFor="ed-notes" className="form-label">
                Notas personales o trucos (opcional)
              </label>
              <textarea
                id="ed-notes"
                className="textarea-field"
                style={{ minHeight: 64 }}
                placeholder="Ej. Si la hago en freidora de aire, 10 minutos a 190 °C."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button id="save-recipe-editor-btn" type="submit" className="btn btn-primary">
              Guardar receta
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
