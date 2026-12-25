import { useState } from 'react';
import { Upload, X, FileSpreadsheet, Loader2 } from 'lucide-react';
import { extractErrorMessage } from '../utils/format.js';

const SAMPLE_CSV = `company,role,status,priority,workMode,location,salaryMin,salaryMax,currency,source,appliedDate,notes
Notion,Software Engineer,Applied,High,Remote,Remote,95000,125000,USD,Company Site,2026-12-20,Strong product culture
CRED,Frontend Engineer,Wishlist,Medium,Onsite,Bengaluru,1800000,2400000,INR,LinkedIn,2026-12-22,Tailor portfolio case study`;

export default function CsvImportModal({ open, onImport, onClose }) {
  const [csvText, setCsvText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (!open) return null;

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setResult(null);
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.onerror = () => setError('Could not read file');
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (!csvText.trim()) {
      setError('Upload a .csv file or paste CSV rows first.');
      return;
    }
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const res = await onImport(csvText);
      setResult(res);
      if (res.imported > 0 && res.skipped === 0) {
        setCsvText('');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Import failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={onClose} role="dialog" aria-modal="true">
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FileSpreadsheet size={18} style={{ color: 'var(--accent)' }} />
            <h2 className="modal-title">Import Applications from CSV</h2>
          </div>
          <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            Required columns: <code className="mono">company</code>, <code className="mono">role</code>. Optional columns include{' '}
            <code className="mono">status, priority, workMode, location, salaryMin, salaryMax, currency, source, appliedDate, followUpDate, jobUrl, tags, notes</code>.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} />
              <span>Choose .csv file</span>
              <input type="file" accept=".csv,text/csv" hidden onChange={handleFile} />
            </label>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => { setCsvText(SAMPLE_CSV); setResult(null); setError(''); }}
            >
              Load example CSV
            </button>
          </div>

          <textarea
            className="textarea mono"
            style={{ minHeight: 160, fontSize: 12 }}
            placeholder="Paste CSV content here…"
            value={csvText}
            onChange={(e) => { setCsvText(e.target.value); setError(''); }}
          />

          {error && <div className="alert alert-danger">{error}</div>}
          {result && (
            <div className={`alert ${result.skipped > 0 ? 'alert-warning' : 'alert-info'}`}>
              <div>
                <strong>{result.message}</strong>
                {result.errors?.length > 0 && (
                  <ul style={{ margin: '6px 0 0 18px', fontSize: 12 }}>
                    {result.errors.map((err, i) => <li key={i}>{err}</li>)}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn btn-primary" onClick={handleImport} disabled={busy}>
            {busy ? (
              <>
                <Loader2 size={14} className="spin" />
                <span>Importing…</span>
              </>
            ) : (
              <span>Import Rows</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
