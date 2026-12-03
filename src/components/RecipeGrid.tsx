import React, { useMemo, useState } from 'react';
import { PLATFORM_META } from '../../shared/platforms';
import {
  RECIPE_CATEGORIES,
  type Recipe,
  type RecipeCategory,
  type SocialPlatform,
} from '../../shared/types';
import { ClockIcon, HeartIcon, SearchIcon, UsersIcon } from './Icons';

interface RecipeGridProps {
  recipes: Recipe[];
  onSelectRecipe: (recipe: Recipe) => void;
  onToggleFavorite: (recipeId: string) => void;
}

const PLATFORM_FILTER_OPTIONS: Array<{ id: SocialPlatform | 'all'; label: string }> = [
  { id: 'all', label: 'Todas las redes' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'x', label: 'X / Twitter' },
  { id: 'pinterest', label: 'Pinterest' },
  { id: 'blog', label: 'Blogs' },
  { id: 'manual', label: 'Propias' },
];

export const RecipeGrid: React.FC<RecipeGridProps> = ({
  recipes,
  onSelectRecipe,
  onToggleFavorite,
}) => {
  const [query, setQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<SocialPlatform | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<RecipeCategory | 'all'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const filteredRecipes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipes.filter((recipe) => {
      if (onlyFavorites && !recipe.isFavorite) return false;
      if (platformFilter !== 'all' && recipe.platform !== platformFilter) return false;
      if (categoryFilter !== 'all' && recipe.category !== categoryFilter) return false;
      if (!q) return true;

      const inTitle = recipe.title.toLowerCase().includes(q);
      const inDesc = recipe.description.toLowerCase().includes(q);
      const inIngredients = recipe.ingredients.some((i) =>
        i.name.toLowerCase().includes(q)
      );
      const inAuthor = recipe.authorName?.toLowerCase().includes(q) ?? false;
      return inTitle || inDesc || inIngredients || inAuthor;
    });
  }, [recipes, query, platformFilter, categoryFilter, onlyFavorites]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    platformFilter !== 'all' ||
    categoryFilter !== 'all' ||
    onlyFavorites;

  return (
    <section aria-label="Recetario guardado">
      <div className="section-bar">
        <div>
          <h2 className="section-heading">Tu recetario</h2>
          <p className="section-meta">
            {filteredRecipes.length}{' '}
            {filteredRecipes.length === 1 ? 'receta disponible' : 'recetas disponibles'} · Guardado
            automáticamente en este dispositivo
          </p>
        </div>
      </div>

      <div className="filter-toolbar">
        <div className="filter-top-row">
          <div className="search-box">
            <SearchIcon size={16} className="search-icon" />
            <input
              id="recipe-search-input"
              type="search"
              className="search-input"
              placeholder="Buscar por plato o ingrediente (ej. salmón, limón, feta)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <button
            id="filter-favorites-btn"
            type="button"
            className={`filter-chip ${onlyFavorites ? 'fav-active' : ''}`}
            onClick={() => setOnlyFavorites((v) => !v)}
          >
            <HeartIcon size={14} filled={onlyFavorites} />
            Favoritas
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setQuery('');
                setPlatformFilter('all');
                setCategoryFilter('all');
                setOnlyFavorites(false);
              }}
            >
              Limpiar filtros
            </button>
          )}
        </div>

        <div className="chip-scroll" aria-label="Filtrar por red social">
          {PLATFORM_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`filter-chip ${platformFilter === opt.id ? 'active' : ''}`}
              onClick={() => setPlatformFilter(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="chip-scroll" aria-label="Filtrar por categoría">
          <button
            type="button"
            className={`filter-chip ${categoryFilter === 'all' ? 'active' : ''}`}
            onClick={() => setCategoryFilter('all')}
          >
            Todas las categorías
          </button>
          {RECIPE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-chip ${categoryFilter === cat ? 'active' : ''}`}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filteredRecipes.length === 0 ? (
        <div className="empty-state">
          <h3>No encontramos recetas con ese filtro</h3>
          <p>
            Prueba con otro ingrediente, borra los filtros activos o importa un nuevo enlace desde
            Instagram, TikTok o YouTube.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setQuery('');
                setPlatformFilter('all');
                setCategoryFilter('all');
                setOnlyFavorites(false);
              }}
            >
              Ver todas las recetas
            </button>
          )}
        </div>
      ) : (
        <div className="recipe-grid">
          {filteredRecipes.map((recipe) => {
            const pMeta = PLATFORM_META[recipe.platform];
            const totalMinutes =
              (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0);

            return (
              <article
                key={recipe.id}
                className="recipe-card"
                onClick={() => onSelectRecipe(recipe)}
              >
                <div className="recipe-card-media">
                  <img
                    src={recipe.imageUrl || '/images/recipes/shakshuka-mediterranea.jpg'}
                    alt={recipe.title}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = '/images/recipes/shakshuka-mediterranea.jpg';
                    }}
                  />
                  <span
                    className="card-platform-badge"
                    style={{ color: pMeta.color }}
                  >
                    {pMeta.label}
                  </span>
                  <button
                    type="button"
                    className={`card-fav-btn ${recipe.isFavorite ? 'is-fav' : ''}`}
                    aria-label={
                      recipe.isFavorite ? 'Quitar de favoritas' : 'Marcar como favorita'
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(recipe.id);
                    }}
                  >
                    <HeartIcon size={17} filled={recipe.isFavorite} />
                  </button>
                </div>

                <div className="recipe-card-body">
                  <span className="card-category">{recipe.category}</span>
                  <h3 className="card-title">{recipe.title}</h3>
                  <p className="card-desc">{recipe.description}</p>

                  <div className="card-meta-row">
                    <span className="card-meta-item">
                      <UsersIcon size={14} />
                      {recipe.servings} rac.
                    </span>
                    {totalMinutes > 0 && (
                      <span className="card-meta-item">
                        <ClockIcon size={14} />
                        {totalMinutes} min
                      </span>
                    )}
                    <span className="card-meta-item" style={{ marginLeft: 'auto' }}>
                      {recipe.ingredients.length} ingr.
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
