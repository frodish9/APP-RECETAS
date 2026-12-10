import React, { useMemo, useState } from 'react';
import {
  detectPlatformFromUrl,
  PLATFORM_META,
  QUICK_DEMO_SAMPLES,
} from '../../shared/platforms';
import type { AISettings, ImportResponsePayload, Recipe } from '../../shared/types';
import { importRecipeRequest } from '../utils/api';
import { ClipboardIcon, CloseIcon, LinkIcon, SparkleIcon } from './Icons';

interface ImporterPanelProps {
  aiSettings: AISettings;
  onRecipeImported: (
    draft: NonNullable<ImportResponsePayload['recipe']>,
    layers: string[]
  ) => Recipe;
  onOpenSettings: () => void;
}

export const ImporterPanel: React.FC<ImporterPanelProps> = ({
  aiSettings,
  onRecipeImported,
  onOpenSettings,
}) => {
  const [mode, setMode] = useState<'url' | 'text'>('url');
  const [urlInput, setUrlInput] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [titleOverride, setTitleOverride] = useState('');
  const [imageOverride, setImageOverride] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);

  // Anti-block assistant state
  const [blockedState, setBlockedState] = useState<{
    reason: string;
    platform: ImportResponsePayload['platform'];
    sourceUrl: string;
    partialTitle?: string;
    partialImage?: string;
  } | null>(null);

  const detectedPlatform = useMemo(() => {
    if (!urlInput.trim()) return null;
    return detectPlatformFromUrl(urlInput);
  }, [urlInput]);

  const handlePasteFromClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.trim()) {
        if (mode === 'url' && !blockedState) {
          setUrlInput(clip.trim());
        } else {
          setPastedText(clip.trim());
        }
        setErrorMsg(null);
      }
    } catch {
      setErrorMsg('Tu navegador no permitió leer el portapapeles. Pega el texto con Ctrl+V o manteniendo pulsado.');
    }
  };

  const handleExtractUrl = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!urlInput.trim()) {
      setErrorMsg('Pega primero un enlace de Instagram, TikTok, YouTube, Facebook, X, Pinterest o un blog.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessInfo(null);
    setBlockedState(null);

    const res = await importRecipeRequest({ url: urlInput.trim() }, aiSettings);
    setLoading(false);

    if (res.ok && res.recipe) {
      const saved = onRecipeImported(res.recipe, res.extractionLayers);
      setUrlInput('');
      setSuccessInfo(
        `¡Receta "${saved.title}" guardada! (${res.extractionLayers.join(' · ')})`
      );
      return;
    }

    if (res.blocked) {
      setBlockedState({
        reason:
          res.blockedReason ||
          'Esta red social bloqueó la lectura directa. Pega aquí la descripción del post y la convertimos al instante.',
        platform: res.platform,
        sourceUrl: res.partialMeta?.sourceUrl || urlInput.trim(),
        partialTitle: res.partialMeta?.title,
        partialImage: res.partialMeta?.imageUrl,
      });
      setTitleOverride(res.partialMeta?.title || '');
      setImageOverride(res.partialMeta?.imageUrl || '');
      setPastedText(res.partialMeta?.description || '');
      return;
    }

    setErrorMsg(res.error || 'No pudimos leer ese enlace. Prueba a pegar la descripción del post.');
  };

  const handleExtractText = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (pastedText.trim().length < 20) {
      setErrorMsg('Pega al menos los ingredientes o pasos de la receta para poder estructurarla.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessInfo(null);

    const res = await importRecipeRequest(
      {
        url: blockedState?.sourceUrl || urlInput.trim() || undefined,
        pastedText: pastedText.trim(),
        titleOverride: titleOverride.trim() || undefined,
        imageUrlOverride: imageOverride.trim() || undefined,
        platformOverride: blockedState?.platform || (urlInput.trim() ? detectPlatformFromUrl(urlInput) : 'manual'),
      },
      aiSettings
    );

    setLoading(false);

    if (res.ok && res.recipe) {
      const saved = onRecipeImported(res.recipe, res.extractionLayers);
      setPastedText('');
      setTitleOverride('');
      setImageOverride('');
      setUrlInput('');
      setBlockedState(null);
      setMode('url');
      setSuccessInfo(`¡Receta "${saved.title}" organizada y guardada en tu recetario!`);
    } else {
      setErrorMsg(res.error || 'No se pudo interpretar el texto. Revisa que contenga ingredientes o pasos.');
    }
  };

  const handleQuickDemo = async (demoId: string) => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessInfo(null);
    setBlockedState(null);

    const res = await importRecipeRequest({ demoId }, aiSettings);
    setLoading(false);

    if (res.ok && res.recipe) {
      const saved = onRecipeImported(res.recipe, res.extractionLayers);
      setSuccessInfo(`¡Ejemplo "${saved.title}" importado con éxito!`);
    } else {
      setErrorMsg(res.error || 'No se pudo cargar el ejemplo.');
    }
  };

  const platformBadge = detectedPlatform ? PLATFORM_META[detectedPlatform] : null;
  const aiModeBadge =
    aiSettings.provider === 'gemini'
      ? 'IA activa: Google Gemini'
      : aiSettings.provider === 'openai'
        ? 'IA activa: OpenAI'
        : 'Motor gratuito local (sin API key)';

  return (
    <section className="hero-section">
      <div className="hero-editorial">
        <div className="hero-copy">
          <p className="hero-kicker">Importador culinario inteligente</p>
          <h1 className="hero-title">
            Guarda cualquier receta de redes sociales y cocínala sin distracciones
          </h1>
          <p className="hero-subtitle">
            Pega un enlace de Instagram, TikTok, YouTube, Facebook, X, Pinterest o tu blog
            favorito. Separamos ingredientes, cantidades, pasos y temporizadores automáticamente.
          </p>
        </div>

        <div className="importer-card">
          <div className="importer-tabs">
            <button
              id="mode-url-tab"
              type="button"
              className={`importer-mode-btn ${mode === 'url' ? 'active' : ''}`}
              onClick={() => {
                setMode('url');
                setErrorMsg(null);
              }}
            >
              <LinkIcon size={15} />
              Importar desde enlace
            </button>
            <button
              id="mode-text-tab"
              type="button"
              className={`importer-mode-btn ${mode === 'text' ? 'active' : ''}`}
              onClick={() => {
                setMode('text');
                setBlockedState(null);
                setErrorMsg(null);
              }}
            >
              <ClipboardIcon size={15} />
              Pegar descripción o texto
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ marginLeft: 'auto', fontSize: '0.78rem' }}
              onClick={onOpenSettings}
            >
              <SparkleIcon size={14} />
              {aiModeBadge}
            </button>
          </div>

          {mode === 'url' ? (
            <form onSubmit={handleExtractUrl}>
              <div className="importer-input-row">
                <div className="url-input-wrap">
                  <input
                    id="recipe-url-input"
                    type="text"
                    className="url-input"
                    placeholder="Pega aquí un enlace de Instagram, TikTok, YouTube, Pinterest o blog..."
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    aria-label="Enlace de receta"
                  />
                  {platformBadge && (
                    <span
                      className="detected-pill"
                      style={{
                        color: platformBadge.color,
                        backgroundColor: platformBadge.bgTint,
                      }}
                    >
                      {platformBadge.label}
                    </span>
                  )}
                  <button
                    id="paste-url-btn"
                    type="button"
                    className="paste-inline-btn"
                    onClick={handlePasteFromClipboard}
                    title="Pegar enlace desde el portapapeles"
                  >
                    <ClipboardIcon size={14} />
                    Pegar
                  </button>
                </div>

                <button
                  id="import-submit-btn"
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? 'Extrayendo receta…' : 'Importar receta'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleExtractText} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div>
                  <label htmlFor="manual-title-input" className="form-label">
                    Nombre del plato (opcional)
                  </label>
                  <input
                    id="manual-title-input"
                    type="text"
                    className="input-field"
                    placeholder="Ej. Lentejas estofadas de la abuela"
                    value={titleOverride}
                    onChange={(e) => setTitleOverride(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="manual-url-input" className="form-label">
                    Enlace original (opcional)
                  </label>
                  <input
                    id="manual-url-input"
                    type="text"
                    className="input-field"
                    placeholder="https://instagram.com/reel/..."
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                  <label htmlFor="manual-text-input" className="form-label" style={{ marginBottom: 0 }}>
                    Pega aquí la descripción del post, subtítulos o notas
                  </label>
                  <button
                    type="button"
                    className="paste-inline-btn"
                    onClick={handlePasteFromClipboard}
                  >
                    <ClipboardIcon size={13} />
                    Pegar texto
                  </button>
                </div>
                <textarea
                  id="manual-text-input"
                  className="textarea-field"
                  placeholder={'Ingredientes:\n- 200 g de pasta\n- 2 dientes de ajo...\n\nPreparación:\n1. Cuece la pasta 10 minutos...'}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  id="parse-text-submit-btn"
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? 'Organizando receta…' : 'Convertir en receta paso a paso'}
                </button>
              </div>
            </form>
          )}

          {/* Anti-block assistant for Instagram/Facebook/TikTok login walls */}
          {blockedState && (
            <div className="assistant-box" role="region" aria-label="Asistente anti-bloqueo">
              <div className="assistant-header">
                <div>
                  <h3 className="assistant-title">
                    Asistente anti-bloqueo ({PLATFORM_META[blockedState.platform].label})
                  </h3>
                  <p className="assistant-desc">{blockedState.reason}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => setBlockedState(null)}
                  aria-label="Cerrar asistente"
                >
                  <CloseIcon size={16} />
                </button>
              </div>

              <div className="assistant-steps-hint">
                <strong>Solución en 5 segundos:</strong> abre la publicación en{' '}
                {PLATFORM_META[blockedState.platform].label}, copia el texto de la descripción y
                pégalo abajo. Conservaremos tu enlace original y foto automáticamente.
              </div>

              <form onSubmit={handleExtractText} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="form-grid-2">
                  <div>
                    <label htmlFor="antiblock-title" className="form-label">
                      Título del plato (opcional)
                    </label>
                    <input
                      id="antiblock-title"
                      type="text"
                      className="input-field"
                      placeholder="Se detectará automáticamente si lo dejas vacío"
                      value={titleOverride}
                      onChange={(e) => setTitleOverride(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="antiblock-image" className="form-label">
                      URL de foto (opcional)
                    </label>
                    <input
                      id="antiblock-image"
                      type="text"
                      className="input-field"
                      placeholder="https://..."
                      value={imageOverride}
                      onChange={(e) => setImageOverride(e.target.value)}
                    />
                  </div>
                </div>

                <textarea
                  id="antiblock-textarea"
                  className="textarea-field"
                  placeholder="Pega aquí el texto de la descripción del reel o publicación..."
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handlePasteFromClipboard}
                  >
                    <ClipboardIcon size={14} />
                    Pegar desde portapapeles
                  </button>
                  <button
                    id="antiblock-submit-btn"
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading}
                  >
                    {loading ? 'Procesando…' : 'Extraer receta del texto'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {errorMsg && (
            <div className="status-banner error" role="alert">
              <span>{errorMsg}</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setErrorMsg(null)}
              >
                Cerrar
              </button>
            </div>
          )}

          {successInfo && (
            <div className="status-banner success" role="status">
              <span>{successInfo}</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSuccessInfo(null)}
              >
                Ocultar
              </button>
            </div>
          )}

          {/* 3 Quick 1-click Demo Samples */}
          <div className="quick-demos">
            <span className="quick-demos-label">Prueba rápida en 1 clic:</span>
            {QUICK_DEMO_SAMPLES.map((demo) => (
              <button
                key={demo.id}
                id={`demo-btn-${demo.id}`}
                type="button"
                className="demo-chip"
                disabled={loading}
                onClick={() => handleQuickDemo(demo.id)}
              >
                <span className="demo-chip-source">{demo.badge}</span>
                <span>{demo.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
