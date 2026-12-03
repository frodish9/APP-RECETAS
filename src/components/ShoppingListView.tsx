import React, { useMemo, useState } from 'react';
import { parseIngredientLine } from '../../shared/culinaryEngine';
import { formatCulinaryAmount } from '../../shared/fractions';
import {
  formatShoppingListForWhatsApp,
  groupShoppingItemsByAisle,
  normalizeIngredientKey,
} from '../../shared/shopping';
import type { ShoppingItem } from '../../shared/types';
import { CheckIcon, PlusIcon, ShareIcon, TrashIcon } from './Icons';

interface ShoppingListViewProps {
  items: ShoppingItem[];
  onToggleItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onAddManualItem: (item: ShoppingItem) => void;
  onClearChecked: () => void;
  onClearAll: () => void;
  onNotify: (msg: string) => void;
}

export const ShoppingListView: React.FC<ShoppingListViewProps> = ({
  items,
  onToggleItem,
  onRemoveItem,
  onAddManualItem,
  onClearChecked,
  onClearAll,
  onNotify,
}) => {
  const [newItemText, setNewItemText] = useState('');

  const grouped = useMemo(() => groupShoppingItemsByAisle(items), [items]);
  const checkedCount = items.filter((i) => i.checked).length;
  const pendingCount = items.length - checkedCount;

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    const parsed = parseIngredientLine(newItemText.trim());
    onAddManualItem({
      id: `shop-manual-${Date.now()}`,
      name: parsed.name,
      normalizedName: normalizeIngredientKey(parsed.name) || parsed.name.toLowerCase(),
      amount: parsed.amount,
      unit: parsed.unit,
      aisle: parsed.aisle,
      checked: false,
      fromRecipes: ['Añadido manual'],
    });
    setNewItemText('');
  };

  const handleCopyWhatsApp = async () => {
    const formatted = formatShoppingListForWhatsApp(items);
    try {
      await navigator.clipboard.writeText(formatted);
      onNotify('Lista copiada y lista para pegar en WhatsApp.');
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = formatted;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      onNotify('Lista copiada para WhatsApp.');
    }
  };

  return (
    <section className="shopping-layout" aria-label="Lista de la compra">
      <div className="shopping-header-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 14,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h1 style={{ fontSize: '1.85rem', marginBottom: 4 }}>Lista de la compra</h1>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
              Agrupada automáticamente por pasillos del supermercado.{' '}
              {pendingCount > 0
                ? `Te faltan ${pendingCount} ${pendingCount === 1 ? 'producto' : 'productos'}.`
                : 'No tienes productos pendientes.'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              id="copy-whatsapp-btn"
              type="button"
              className="btn btn-sage btn-sm"
              disabled={items.length === 0}
              onClick={handleCopyWhatsApp}
            >
              <ShareIcon size={15} />
              Copiar para WhatsApp
            </button>
            {checkedCount > 0 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onClearChecked}
              >
                Limpiar comprados ({checkedCount})
              </button>
            )}
            {items.length > 0 && (
              <button
                type="button"
                className="btn btn-danger-ghost btn-sm"
                onClick={onClearAll}
              >
                Vaciar lista
              </button>
            )}
          </div>
        </div>

        <form className="shopping-add-row" onSubmit={handleAddManual}>
          <input
            id="shopping-manual-input"
            type="text"
            className="input-field"
            placeholder="Añadir producto (ej. 500 g de fresas, 2 aguacates, aceite de oliva)..."
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <PlusIcon size={16} />
            Añadir
          </button>
        </form>
      </div>

      {grouped.length === 0 ? (
        <div className="empty-state">
          <h3>Tu cesta está vacía</h3>
          <p>
            Abre cualquier receta de tu recetario y pulsa «Añadir ingredientes a la compra», o
            escribe un producto arriba para empezar tu lista agrupada.
          </p>
        </div>
      ) : (
        grouped.map((section) => (
          <div key={section.aisle} className="aisle-group">
            <div className="aisle-title">
              <span>{section.aisle}</span>
              <span style={{ fontSize: '0.78rem', fontFamily: 'var(--font-sans)', color: 'var(--ink-muted)' }}>
                {(() => {
                  const n = section.items.filter((i) => !i.checked).length;
                  return `${n} ${n === 1 ? 'pendiente' : 'pendientes'}`;
                })()}
              </span>
            </div>

            {section.items.map((item) => {
              const qty = formatCulinaryAmount(item.amount, item.unit);
              const qtyLabel = qty ? `${qty}${item.unit ? ` ${item.unit}` : ''}` : '';
              return (
                <div
                  key={item.id}
                  className="shopping-item-row"
                  style={{ opacity: item.checked ? 0.52 : 1 }}
                >
                  <div
                    className="shopping-item-left"
                    onClick={() => onToggleItem(item.id)}
                  >
                    <span className={`custom-checkbox ${item.checked ? 'checked' : ''}`}>
                      {item.checked && <CheckIcon size={13} />}
                    </span>
                    <div>
                      <span
                        style={{
                          textDecoration: item.checked ? 'line-through' : 'none',
                          fontWeight: 500,
                        }}
                      >
                        {qtyLabel && (
                          <strong style={{ color: 'var(--terracotta)', marginRight: 6 }}>
                            {qtyLabel}
                          </strong>
                        )}
                        {item.name}
                      </span>
                      {item.fromRecipes.length > 0 && (
                        <span className="shopping-item-recipes">
                          {item.fromRecipes.join(' · ')}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    style={{ width: 32, height: 32 }}
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Quitar ${item.name}`}
                  >
                    <TrashIcon size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        ))
      )}
    </section>
  );
};
