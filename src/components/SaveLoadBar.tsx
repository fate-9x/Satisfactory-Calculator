import { useRef, useState } from 'react';
import { useStore } from '../store/useStore';

/** Save/load named factory configurations, plus JSON export/import. */
export default function SaveLoadBar() {
  const savedFactories = useStore((s) => s.savedFactories);
  const saveFactory = useStore((s) => s.saveFactory);
  const loadFactory = useStore((s) => s.loadFactory);
  const deleteFactory = useStore((s) => s.deleteFactory);
  const exportJSON = useStore((s) => s.exportJSON);
  const importJSON = useStore((s) => s.importJSON);

  const [name, setName] = useState('');
  const [selected, setSelected] = useState('');
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const savedNames = Object.keys(savedFactories);

  const flash = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 2500);
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    saveFactory(trimmed);
    setName('');
    setSelected(trimmed);
    flash(`Guardado "${trimmed}"`);
  };

  const handleLoad = () => {
    if (!selected) return;
    loadFactory(selected);
    flash(`Cargado "${selected}"`);
  };

  const handleDelete = () => {
    if (!selected) return;
    deleteFactory(selected);
    flash(`Eliminado "${selected}"`);
    setSelected('');
  };

  const handleExport = async () => {
    const json = exportJSON();
    try {
      await navigator.clipboard.writeText(json);
      flash('JSON copiado al portapapeles');
    } catch {
      // Clipboard unavailable: fall back to download.
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'fabrica.json';
      a.click();
      URL.revokeObjectURL(url);
      flash('JSON descargado');
    }
  };

  const handleImportText = () => {
    if (!importText.trim()) return;
    try {
      importJSON(importText);
      setImportText('');
      setShowImport(false);
      flash('Configuración importada');
    } catch {
      flash('JSON inválido');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      importJSON(text);
      flash('Configuración importada desde archivo');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="save-load-bar">
      <div className="save-load-group">
        <input
          type="text"
          placeholder="Nombre de la fábrica"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="save-name-input"
        />
        <button type="button" className="btn-secondary" onClick={handleSave} disabled={!name.trim()}>
          Guardar
        </button>
      </div>

      {savedNames.length > 0 && (
        <div className="save-load-group">
          <select value={selected} onChange={(e) => setSelected(e.target.value)} aria-label="Fábricas guardadas">
            <option value="">— Fábricas guardadas —</option>
            {savedNames.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <button type="button" className="btn-secondary" onClick={handleLoad} disabled={!selected}>
            Cargar
          </button>
          <button type="button" className="btn-icon danger" onClick={handleDelete} disabled={!selected} title="Eliminar">
            ✕
          </button>
        </div>
      )}

      <div className="save-load-group">
        <button type="button" className="btn-secondary" onClick={handleExport}>
          Exportar JSON
        </button>
        <button type="button" className="btn-secondary" onClick={() => setShowImport((v) => !v)}>
          Importar JSON
        </button>
      </div>

      {message && <span className="save-load-message">{message}</span>}

      {showImport && (
        <div className="import-panel">
          <textarea
            placeholder="Pega aquí el JSON exportado…"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            rows={4}
          />
          <div className="import-actions">
            <button type="button" className="btn-secondary" onClick={handleImportText} disabled={!importText.trim()}>
              Importar
            </button>
            <button type="button" className="btn-secondary" onClick={() => fileInputRef.current?.click()}>
              Importar desde archivo…
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
