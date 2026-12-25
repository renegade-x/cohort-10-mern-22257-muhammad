import { ChangeEvent, useRef, useState } from 'react';
import { errorMessage } from '../api/client';
import { notesApi } from '../api/notes';
import { downloadJson } from '../utils/downloadJson';

// Same limit as the server
const MAX_FILE_BYTES = 5 * 1024 * 1024;

interface ExportImportProps {
  onImported: () => void;
}

export default function ExportImport({ onImported }: ExportImportProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function start(action: 'export' | 'import') {
    setBusy(action);
    setError(null);
    setSuccess(null);
  }

  function handleExport() {
    start('export');
    notesApi
      .exportAll()
      .then((file) => {
        if (file.notes.length === 0) {
          setError('You have no notes to export');
          return;
        }
        downloadJson(file, 'notes.json');
      })
      .catch((err: unknown) => {
        setError(errorMessage(err));
      })
      .finally(() => {
        setBusy(null);
      });
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Without this, picking the same file again after fixing it does nothing
    event.target.value = '';
    if (!file) {
      return;
    }

    start('import');
    if (file.size > MAX_FILE_BYTES) {
      setError('This file is over the 5 MB limit. Split it into smaller files and import them one by one');
      setBusy(null);
      return;
    }
    file
      .text()
      .then((text) => notesApi.importAll(JSON.parse(text)))
      .then((count) => {
        setSuccess(count === 1 ? 'Imported 1 note' : `Imported ${count} notes`);
        onImported();
      })
      .catch((err: unknown) => {
        setError(err instanceof SyntaxError ? 'This file is not valid JSON' : errorMessage(err));
      })
      .finally(() => {
        setBusy(null);
      });
  }

  return (
    <section className="export-import" aria-label="Export and import">
      <div className="form-actions">
        <button className="btn btn-secondary" type="button" onClick={handleExport} disabled={busy !== null}>
          {busy === 'export' ? 'Exporting...' : 'Export notes'}
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={busy !== null}
        >
          {busy === 'import' ? 'Importing...' : 'Import notes'}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          aria-label="Notes file"
          onChange={handleFile}
          hidden
        />
      </div>
      {error && (
        <p className="alert-error" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="alert-success" role="status">
          {success}
        </p>
      )}
    </section>
  );
}
