import React from 'react';
import { BookIcon, CartIcon, DownloadIcon, PlusIcon, SettingsIcon } from './Icons';

export type MainView = 'recipes' | 'shopping';

interface HeaderProps {
  activeView: MainView;
  onSelectView: (view: MainView) => void;
  recipeCount: number;
  pendingShoppingCount: number;
  onOpenNewRecipe: () => void;
  onOpenSettings: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  aiActiveLabel?: string;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onSelectView,
  recipeCount,
  pendingShoppingCount,
  onOpenNewRecipe,
  onOpenSettings,
  canInstallPwa,
  onInstallPwa,
  aiActiveLabel,
}) => {
  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <button
            id="brand-home-btn"
            type="button"
            className="brand-btn"
            onClick={() => onSelectView('recipes')}
          >
            <span className="brand-mark">
              <img src="/icons/icon-192.png" alt="RecetaLink" />
            </span>
            <span>
              <span className="brand-title">RecetaLink</span>
              <span className="brand-tagline">Tu recetario sin registro</span>
            </span>
          </button>

          <nav className="desktop-nav" aria-label="Navegación principal">
            <button
              id="nav-recipes-btn"
              type="button"
              className={`nav-tab ${activeView === 'recipes' ? 'active' : ''}`}
              onClick={() => onSelectView('recipes')}
            >
              <BookIcon size={16} />
              Recetario
              <span className="nav-badge">{recipeCount}</span>
            </button>
            <button
              id="nav-shopping-btn"
              type="button"
              className={`nav-tab ${activeView === 'shopping' ? 'active' : ''}`}
              onClick={() => onSelectView('shopping')}
            >
              <CartIcon size={16} />
              Lista de la compra
              {pendingShoppingCount > 0 && (
                <span className="nav-badge">{pendingShoppingCount}</span>
              )}
            </button>
          </nav>

          <div className="header-actions">
            {canInstallPwa && (
              <button
                id="install-pwa-btn"
                type="button"
                className="btn btn-sage btn-sm"
                onClick={onInstallPwa}
                title="Instalar RecetaLink como app en tu dispositivo"
              >
                <DownloadIcon size={15} />
                Instalar app
              </button>
            )}
            <button
              id="new-recipe-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onOpenNewRecipe}
            >
              <PlusIcon size={15} />
              Nueva receta
            </button>
            <button
              id="open-settings-btn"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onOpenSettings}
              title={aiActiveLabel || 'Ajustes y copia de seguridad'}
              aria-label="Abrir ajustes y copia de seguridad"
            >
              <SettingsIcon size={18} />
            </button>
          </div>
        </div>
      </header>

      <nav className="mobile-bottom-nav" aria-label="Navegación móvil">
        <button
          type="button"
          className={`mobile-tab ${activeView === 'recipes' ? 'active' : ''}`}
          onClick={() => onSelectView('recipes')}
        >
          <BookIcon size={20} />
          <span>Recetario</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${activeView === 'shopping' ? 'active' : ''}`}
          onClick={() => onSelectView('shopping')}
        >
          <CartIcon size={20} />
          <span>Compra {pendingShoppingCount > 0 ? `(${pendingShoppingCount})` : ''}</span>
        </button>
        <button
          type="button"
          className="mobile-tab"
          onClick={onOpenSettings}
        >
          <SettingsIcon size={20} />
          <span>Ajustes</span>
        </button>
      </nav>
    </>
  );
};
