import { useCallback, useEffect, useState } from 'react';
import { addIngredientsToShoppingList } from '../shared/shopping';
import type {
  AISettings,
  ImportResponsePayload,
  Ingredient,
  Recipe,
  ShoppingItem,
} from '../shared/types';
import { CookingMode } from './components/CookingMode';
import { FloatingTimers } from './components/FloatingTimers';
import { Header, type MainView } from './components/Header';
import { ImporterPanel } from './components/ImporterPanel';
import { RecipeDetail } from './components/RecipeDetail';
import { RecipeEditorModal } from './components/RecipeEditorModal';
import { RecipeGrid } from './components/RecipeGrid';
import { SettingsModal } from './components/SettingsModal';
import { ShoppingListView } from './components/ShoppingListView';
import { INITIAL_RECIPES } from './data/initialRecipes';
import { useTimers } from './hooks/useTimers';
import {
  createBackupJson,
  loadAISettings,
  loadRecipes,
  loadShoppingList,
  parseBackupJson,
  saveAISettings,
  saveRecipes,
  saveShoppingList,
} from './utils/storage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [recipes, setRecipes] = useState<Recipe[]>(() => loadRecipes());
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>(() => loadShoppingList());
  const [aiSettings, setAISettings] = useState<AISettings>(() => loadAISettings());

  const [activeView, setActiveView] = useState<MainView>('recipes');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [cookingServings, setCookingServings] = useState<number | null>(null);
  const [editorTarget, setEditorTarget] = useState<{ open: boolean; recipe: Recipe | null }>({
    open: false,
    recipe: null,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const {
    timers,
    activeTimerList,
    startOrToggleTimer,
    resetTimer,
    addMinute,
    dismissTimer,
  } = useTimers();

  // Persist changes to localStorage
  useEffect(() => {
    saveRecipes(recipes);
  }, [recipes]);

  useEffect(() => {
    saveShoppingList(shoppingList);
  }, [shoppingList]);

  useEffect(() => {
    saveAISettings(aiSettings);
  }, [aiSettings]);

  // Capture PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const notify = useCallback((message: string) => {
    setToastMsg(message);
    window.setTimeout(() => {
      setToastMsg((current) => (current === message ? null : current));
    }, 3400);
  }, []);

  const selectedRecipe = selectedRecipeId
    ? recipes.find((r) => r.id === selectedRecipeId) || null
    : null;

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      notify('¡RecetaLink instalada en tu dispositivo!');
      setInstallPrompt(null);
    }
  };

  const handleRecipeImported = (
    draft: NonNullable<ImportResponsePayload['recipe']>
  ): Recipe => {
    const now = new Date().toISOString();
    const newRecipe: Recipe = {
      ...draft,
      id: `receta-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      isFavorite: false,
      createdAt: now,
      updatedAt: now,
    };
    setRecipes((prev) => [newRecipe, ...prev]);
    setSelectedRecipeId(newRecipe.id);
    setActiveView('recipes');
    notify(`Receta «${newRecipe.title}» importada.`);
    return newRecipe;
  };

  const handleToggleFavorite = (recipeId: string) => {
    setRecipes((prev) =>
      prev.map((r) => (r.id === recipeId ? { ...r, isFavorite: !r.isFavorite } : r))
    );
  };

  const handleSaveEditedRecipe = (saved: Recipe) => {
    setRecipes((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      return exists ? prev.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...prev];
    });
    setEditorTarget({ open: false, recipe: null });
    setSelectedRecipeId(saved.id);
    setActiveView('recipes');
    notify('Receta guardada correctamente.');
  };

  const handleDeleteRecipe = (recipeId: string) => {
    setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
    setSelectedRecipeId(null);
    notify('Receta eliminada del recetario.');
  };

  const handleAddToShoppingList = (
    ingredients: Ingredient[],
    recipeTitle: string,
    originalServings: number,
    targetServings: number
  ) => {
    setShoppingList((prev) =>
      addIngredientsToShoppingList(
        prev,
        ingredients,
        recipeTitle,
        originalServings,
        targetServings
      )
    );
    notify(`Añadidos ${ingredients.length} ingredientes a tu lista de la compra.`);
  };

  const handleExportBackup = () => {
    const json = createBackupJson(recipes, shoppingList);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `recetalink-copia-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Copia de seguridad .json descargada.');
  };

  const handleImportBackup = (jsonText: string, mode: 'merge' | 'replace') => {
    const parsed = parseBackupJson(jsonText);
    if (mode === 'replace') {
      setRecipes(parsed.recipes);
      setShoppingList(parsed.shoppingList);
    } else {
      setRecipes((prev) => {
        const existingIds = new Set(prev.map((r) => r.id));
        const incoming = parsed.recipes.filter((r) => !existingIds.has(r.id));
        return [...incoming, ...prev];
      });
      setShoppingList((prev) => {
        const existingKeys = new Set(prev.map((i) => `${i.normalizedName}::${i.unit}`));
        const incoming = parsed.shoppingList.filter(
          (i) => !existingKeys.has(`${i.normalizedName}::${i.unit}`)
        );
        return [...prev, ...incoming];
      });
    }
    setSettingsOpen(false);
    notify(`Importadas ${parsed.recipes.length} recetas correctamente.`);
  };

  const handleRestoreInitialRecipes = () => {
    setRecipes((prev) => {
      const existingIds = new Set(prev.map((r) => r.id));
      const missing = INITIAL_RECIPES.filter((r) => !existingIds.has(r.id));
      return [...missing, ...prev];
    });
    notify('Recetas iniciales restauradas.');
  };

  const pendingShoppingCount = shoppingList.filter((i) => !i.checked).length;

  return (
    <div className="app-shell">
      <Header
        activeView={activeView}
        onSelectView={(view) => {
          setActiveView(view);
          if (view === 'recipes') setSelectedRecipeId(null);
        }}
        recipeCount={recipes.length}
        pendingShoppingCount={pendingShoppingCount}
        onOpenNewRecipe={() => setEditorTarget({ open: true, recipe: null })}
        onOpenSettings={() => setSettingsOpen(true)}
        canInstallPwa={Boolean(installPrompt)}
        onInstallPwa={handleInstallPwa}
      />

      <main className="container" style={{ flex: 1 }}>
        {activeView === 'shopping' ? (
          <ShoppingListView
            items={shoppingList}
            onToggleItem={(id) =>
              setShoppingList((prev) =>
                prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
              )
            }
            onRemoveItem={(id) =>
              setShoppingList((prev) => prev.filter((item) => item.id !== id))
            }
            onAddManualItem={(item) => {
              setShoppingList((prev) => [item, ...prev]);
              notify(`«${item.name}» añadido a la lista.`);
            }}
            onClearChecked={() => {
              setShoppingList((prev) => prev.filter((item) => !item.checked));
              notify('Productos comprados eliminados.');
            }}
            onClearAll={() => {
              setShoppingList([]);
              notify('Lista de la compra vaciada.');
            }}
            onNotify={notify}
          />
        ) : selectedRecipe ? (
          <RecipeDetail
            recipe={selectedRecipe}
            timers={timers}
            onStartOrToggleTimer={startOrToggleTimer}
            onResetTimer={resetTimer}
            onAddMinute={addMinute}
            onBack={() => setSelectedRecipeId(null)}
            onToggleFavorite={handleToggleFavorite}
            onOpenEditor={(r) => setEditorTarget({ open: true, recipe: r })}
            onDeleteRecipe={handleDeleteRecipe}
            onAddToShoppingList={handleAddToShoppingList}
            onOpenCookingMode={(servings) => setCookingServings(servings)}
          />
        ) : (
          <>
            <ImporterPanel
              aiSettings={aiSettings}
              onRecipeImported={handleRecipeImported}
              onOpenSettings={() => setSettingsOpen(true)}
            />
            <RecipeGrid
              recipes={recipes}
              onSelectRecipe={(r) => {
                setSelectedRecipeId(r.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onToggleFavorite={handleToggleFavorite}
            />
          </>
        )}
      </main>

      {selectedRecipe && cookingServings !== null && (
        <CookingMode
          recipe={selectedRecipe}
          targetServings={cookingServings}
          timers={timers}
          onStartOrToggleTimer={startOrToggleTimer}
          onResetTimer={resetTimer}
          onAddMinute={addMinute}
          onClose={() => setCookingServings(null)}
        />
      )}

      {editorTarget.open && (
        <RecipeEditorModal
          recipe={editorTarget.recipe}
          onSave={handleSaveEditedRecipe}
          onClose={() => setEditorTarget({ open: false, recipe: null })}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          aiSettings={aiSettings}
          onSaveAISettings={(next) => {
            setAISettings(next);
            notify('Ajustes guardados.');
          }}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onRestoreInitialRecipes={handleRestoreInitialRecipes}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      <FloatingTimers
        timers={activeTimerList}
        onToggle={startOrToggleTimer}
        onDismiss={dismissTimer}
      />

      {toastMsg && (
        <div className="toast" role="status">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default App;
