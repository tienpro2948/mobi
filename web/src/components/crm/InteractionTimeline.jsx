import { useState } from 'react';
import { customerApi } from '../../api/crm.api';
import { getErrorMessage } from '../../api/client';
import EmptyState from '../common/EmptyState';
import { INTERACTION_LABELS } from '../../utils/constants';
import { formatDateTime } from '../../utils/format';

export default function InteractionTimeline({ customerId, interactions, onAdded }) {
  const [type, setType] = useState('call');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await customerApi.addInteraction(customerId, { type, note: note.trim() });
      onAdded(res.data.data.customer);
      setNote('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <form className="inline-form" onSubmit={submit}>
        <select
          className="form-input"
          value={type}
          onChange={(e) => setType(e.target.value)}
          aria-label="Loại tương tác"
        >
          {Object.entries(INTERACTION_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <input
          className="form-input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Nội dung ngắn"
          aria-label="Nội dung tương tác"
          maxLength={500}
        />
        <button className="btn" type="submit" disabled={saving}>
          {saving ? 'Đang lưu...' : 'Lưu'}
        </button>
      </form>

      {error && <div className="form-error" role="alert">{error}</div>}

      {interactions.length === 0 ? (
        <EmptyState>Chưa có tương tác nào.</EmptyState>
      ) : (
        <ol className="timeline">
          {interactions.map((i) => (
            <li key={i.id}>
              <div className="timeline-head">
                <strong>{INTERACTION_LABELS[i.type]}</strong>
                <span className="muted">{formatDateTime(i.at)}</span>
              </div>
              {i.note && <p>{i.note}</p>}
              <div className="muted">{i.byName}</div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}