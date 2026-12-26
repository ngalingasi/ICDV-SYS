// ┌──────────────────────────────────────────────────────────────────────────┐
// │ ALHAMDULLILAH - KASSAM MUSTAPHA - 12/11/2026
// │ Add forgotten chassis numbers to an existing manifest (paste, preview, add)
// └──────────────────────────────────────────────────────────────────────────┘
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import Modal from './Modal';
import { toast } from './Toast';
import { manifestsApi } from '../../api';

interface Duplicate { chassis: string; vehicle_id: number; manifest_id: number; manifest_number: string | null; same_manifest: boolean }
interface AddResult {
  preview: boolean;
  to_add: string[];
  added: { vehicle_id: number; chassis: string }[];
  duplicates: Duplicate[];
  invalid: string[];
  in_paste_duplicates: string[];
}

interface Props { manifestId: number; onClose: () => void; onAdded: () => void }

// Mirrors the server: one per line / comma / semicolon, trimmed, upper-cased.
const parse = (text: string) => text.split(/[\n,;\t]+/).map(s => s.trim()).filter(Boolean);

export default function AddChassisModal({ manifestId, onClose, onAdded }: Props) {
  const [text, setText]       = useState('');
  const [busy, setBusy]       = useState(false);
  const [preview, setPreview] = useState<AddResult | null>(null);
  const [done, setDone]       = useState<AddResult | null>(null);

  const count = useMemo(() => parse(text).length, [text]);

  const call = async (isPreview: boolean) => {
    setBusy(true);
    try {
      const r = await manifestsApi.addChassis(manifestId, parse(text), isPreview);
      const data = r.data as AddResult;
      if (isPreview) setPreview(data);
      else { setDone(data); setPreview(null); if (data.added.length) onAdded(); }
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to add chassis numbers');
    } finally { setBusy(false); }
  };

  const edit = (v: string) => { setText(v); setPreview(null); };

  const chip = 'inline-block text-xs font-mono px-1.5 py-0.5 rounded';

  return (
    <Modal isOpen onClose={onClose} title="Add Chassis Numbers" size="lg">
      <div className="space-y-4">
        {!done && (
          <>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Paste chassis numbers forgotten at import — one per line, or separated by commas.
              They are added as <strong>Manifested</strong>. A chassis that already exists anywhere in this ICDV is
              reported and <strong>not</strong> added. Other details can be edited on each vehicle afterwards.
            </p>
            <textarea
              value={text} onChange={e => edit(e.target.value)} rows={8} spellCheck={false}
              placeholder={'KR42-5075581\nGP5-3088572\n…'}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm font-mono text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <p className="text-xs text-gray-400">{count} chassis number{count !== 1 ? 's' : ''} entered</p>
          </>
        )}

        {(preview || done) && (() => {
          const r = (done ?? preview)!;
          const okList = done ? done.added.map(a => a.chassis) : r.to_add;
          return (
            <div className="space-y-3 text-sm">
              <div>
                <p className="font-semibold text-green-700 dark:text-green-400">
                  {done ? `Added ${r.added.length}` : `${okList.length} will be added`}
                </p>
                {done ? (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {done.added.map(a => (
                      <Link key={a.vehicle_id} to={`/vehicles/${a.vehicle_id}`}
                        className={`${chip} bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 hover:underline`}>{a.chassis}</Link>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {okList.map(c => <span key={c} className={`${chip} bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400`}>{c}</span>)}
                  </div>
                )}
              </div>
              {r.duplicates.length > 0 && (
                <div>
                  <p className="font-semibold text-amber-700 dark:text-amber-400">Already exist — not added ({r.duplicates.length})</p>
                  <ul className="mt-1 space-y-0.5">
                    {r.duplicates.map(d => (
                      <li key={d.chassis} className="text-xs text-gray-600 dark:text-gray-300">
                        <span className="font-mono">{d.chassis}</span> —{' '}
                        {d.same_manifest ? 'already on this manifest' : <>on manifest <Link className="text-brand-600 hover:underline" to={`/manifests/${d.manifest_id}`}>{d.manifest_number ?? `#${d.manifest_id}`}</Link></>}
                        {' · '}<Link className="text-brand-600 hover:underline" to={`/vehicles/${d.vehicle_id}`}>view vehicle</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {r.invalid.length > 0 && (
                <p className="text-xs text-red-600 dark:text-red-400"><strong>Invalid (spaces or over 50 chars):</strong> {r.invalid.join(', ')}</p>
              )}
              {r.in_paste_duplicates.length > 0 && (
                <p className="text-xs text-gray-500"><strong>Repeated in your list (ignored):</strong> {r.in_paste_duplicates.join(', ')}</p>
              )}
            </div>
          );
        })()}

        <div className="flex justify-end gap-3 pt-1">
          <button onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800">
            {done ? 'Close' : 'Cancel'}
          </button>
          {!done && !preview && (
            <button onClick={() => call(true)} disabled={busy || count === 0}
              className="px-5 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed">
              {busy ? 'Checking…' : 'Check'}
            </button>
          )}
          {!done && preview && (
            <button onClick={() => call(false)} disabled={busy || preview.to_add.length === 0}
              className="px-5 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed">
              {busy ? 'Adding…' : `Add ${preview.to_add.length} vehicle${preview.to_add.length !== 1 ? 's' : ''}`}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
