import React, { useRef, useState } from 'react';
import type { AIProvider, AISettings } from '../../shared/types';
import { testAIConnectionRequest } from '../utils/api';
import { CloseIcon, DownloadIcon, SparkleIcon } from './Icons';

interface SettingsModalProps {
  aiSettings: AISettings;
  onSaveAISettings: (next: AISettings) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string, mode: 'merge' | 'replace') => void;
  onRestoreInitialRecipes: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  aiSettings,
  onSaveAISettings,
  onExportBackup,
  onImportBackup,
  onRestoreInitialRecipes,
  onClose,
}) => {
  const [draft, setDraft] = useState<AISettings>(aiSettings);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [backupError, setBackupError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectProvider = (provider: AIProvider) => {
    setDraft((prev) => ({ ...prev, provider }));
    setTestResult(null);
  };

  const handleTestAI = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testAIConnectionRequest(draft);
    setTesting(false);
    setTestResult(res);
  };

  const handleSave = () => {
    onSaveAISettings(draft);
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onImportBackup(String(reader.result || ''), importMode);
      } catch (err) {
        setBackupError(
          err instanceof Error ? err.message : 'No se pudo leer la copia de seguridad.'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Ajustes de RecetaLink">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: '1.35rem' }}>Ajustes y copia de seguridad</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: 2 }}>
              Todo se guarda en tu navegador sin necesidad de cuenta ni registro.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Cerrar ajustes"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* AI Engine Configuration */}
          <div className="settings-card-section">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <SparkleIcon size={17} />
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.08rem' }}>
                Motor de extracción de recetas
              </strong>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
              RecetaLink incluye un motor culinario gratuito que funciona sin claves. Si lo deseas,
              puedes activar Google Gemini u OpenAI para textos muy desordenados.
            </p>

            <div className="provider-grid">
              <button
                type="button"
                className={`provider-option ${draft.provider === 'local' ? 'active' : ''}`}
                onClick={() => handleSelectProvider('local')}
              >
                <strong>Local gratuito</strong>
                <span>Sin API key · Privado</span>
              </button>
              <button
                type="button"
                className={`provider-option ${draft.provider === 'gemini' ? 'active' : ''}`}
                onClick={() => handleSelectProvider('gemini')}
              >
                <strong>Google Gemini</strong>
                <span>Opcional · Muy rápido</span>
              </button>
              <button
                type="button"
                className={`provider-option ${draft.provider === 'openai' ? 'active' : ''}`}
                onClick={() => handleSelectProvider('openai')}
              >
                <strong>OpenAI</strong>
                <span>Opcional · GPT-4o mini</span>
              </button>
            </div>

            {draft.provider === 'gemini' && (
              <div className="form-grid-2">
                <div>
                  <label htmlFor="gemini-key-input" className="form-label">
                    API Key de Google Gemini
                  </label>
                  <input
                    id="gemini-key-input"
                    type="password"
                    className="input-field"
                    placeholder="AIza..."
                    value={draft.geminiApiKey}
                    onChange={(e) => setDraft((p) => ({ ...p, geminiApiKey: e.target.value }))}
                  />
                </div>
                <div>
                  <label htmlFor="gemini-model-select" className="form-label">
                    Modelo
                  </label>
                  <select
                    id="gemini-model-select"
                    className="select-field"
                    value={draft.geminiModel}
                    onChange={(e) => setDraft((p) => ({ ...p, geminiModel: e.target.value }))}
                  >
                    <option value="gemini-2.0-flash">gemini-2.0-flash (Recomendado)</option>
                    <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                    <option value="gemini-1.5-flash">gemini-1.5-flash</option>
                  </select>
                </div>
              </div>
            )}

            {draft.provider === 'openai' && (
              <div className="form-grid-2">
                <div>
                  <label htmlFor="openai-key-input" className="form-label">
                    API Key de OpenAI
                  </label>
                  <input
                    id="openai-key-input"
                    type="password"
                    className="input-field"
                    placeholder="sk-..."
                    value={draft.openaiApiKey}
                    onChange={(e) => setDraft((p) => ({ ...p, openaiApiKey: e.target.value }))}
                  />
                </div>
                <div>
                  <label htmlFor="openai-model-select" className="form-label">
                    Modelo
                  </label>
                  <select
                    id="openai-model-select"
                    className="select-field"
                    value={draft.openaiModel}
                    onChange={(e) => setDraft((p) => ({ ...p, openaiModel: e.target.value }))}
                  >
                    <option value="gpt-4o-mini">gpt-4o-mini (Recomendado)</option>
                    <option value="gpt-4o">gpt-4o</option>
                  </select>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={testing}
                onClick={handleTestAI}
              >
                {testing ? 'Comprobando…' : 'Probar conexión'}
              </button>
              <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                Tu clave se guarda únicamente en este navegador (localStorage).
              </span>
            </div>

            {testResult && (
              <div className={`status-banner ${testResult.ok ? 'success' : 'error'}`} style={{ marginTop: 2 }}>
                <span>{testResult.message}</span>
              </div>
            )}
          </div>

          {/* JSON Backup Section */}
          <div className="settings-card-section">
            <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.08rem' }}>
              Copia de seguridad (.json)
            </strong>
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
              Descarga todas tus recetas y tu lista de la compra en un archivo .json para guardarlas
              a salvo o pasarlas a tu móvil u otro ordenador.
            </p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                id="export-json-btn"
                type="button"
                className="btn btn-sage btn-sm"
                onClick={onExportBackup}
              >
                <DownloadIcon size={15} />
                Exportar copia (.json)
              </button>

              <select
                aria-label="Modo de importación de copia"
                className="select-field"
                style={{ width: 'auto', padding: '6px 10px', fontSize: '0.82rem' }}
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
              >
                <option value="merge">Al importar: combinar con las actuales</option>
                <option value="replace">Al importar: sustituir todo</option>
              </select>

              <button
                id="import-json-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Importar archivo .json
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
            </div>

            {backupError && (
              <div className="status-banner error" style={{ marginTop: 4 }}>
                <span>{backupError}</span>
              </div>
            )}
          </div>

          {/* Restore initial recipes */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              paddingTop: 4,
            }}
          >
            <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              ¿Borraste alguna de las 4 recetas editoriales de ejemplo?
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onRestoreInitialRecipes}
            >
              Recuperar las 4 recetas iniciales
            </button>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button id="save-settings-btn" type="button" className="btn btn-primary" onClick={handleSave}>
            Guardar ajustes
          </button>
        </div>
      </div>
    </div>
  );
};
