import { useState } from 'react';
import { opportunityApi } from '../../api/crm.api';
import { getErrorMessage } from '../../api/client';
import { billionsToVnd } from '../../utils/format';

export default function OpportunityForm({
  customers = [],
  properties = [],
  agents = [],
  isManager = false,
  lockedCustomerId = '',
  onSaved,
  onCancel,
}) {
  const [customerId, setCustomerId] = useState(lockedCustomerId);
  const [propertyId, setPropertyId] = useState('');
  const [price, setPrice] = useState('');
  const [agent, setAgent] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!customerId) {
      setError('Chọn khách hàng');
      return;
    }
    if (!propertyId) {
      setError('Chọn bất động sản');
      return;
    }

    setSaving(true);
    try {
      const res = await opportunityApi.create({
        customerId,
        propertyId,
        expectedPrice: billionsToVnd(price),
        note: note.trim(),
        ...(isManager && agent ? { agent } : {}),
      });
      onSaved(res.data.data.opportunity);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form className="stack-form" onSubmit={submit} noValidate>
      {error && <div className="form-error" role="alert">{error}</div>}

      {!lockedCustomerId && (
        <div className="form-field">
          <label htmlFor="opp-customer">Khách hàng</label>
          <select id="opp-customer" className="form-input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">Chọn khách</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
            ))}
          </select>
        </div>
      )}

      <div className="form-field">
        <label htmlFor="opp-property">Bất động sản</label>
        <select id="opp-property" className="form-input" value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
          <option value="">Chọn căn</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>{p.code} - {p.title}</option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label htmlFor="opp-price">Giá dự kiến (tỷ đồng)</label>
        <input id="opp-price" className="form-input" type="number" min="0" step="0.1" value={price} onChange={(e) => setPrice(e.target.value)} />
      </div>

      {isManager && (
        <div className="form-field">
          <label htmlFor="opp-agent">Môi giới phụ trách</label>
          <select id="opp-agent" className="form-input" value={agent} onChange={(e) => setAgent(e.target.value)}>
            <option value="">Theo môi giới của khách</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
      )}

      <div className="form-field">
        <label htmlFor="opp-note">Ghi chú</label>
        <textarea id="opp-note" className="form-input form-textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-outline" onClick={onCancel}>Hủy</button>
        <button type="submit" className="btn" disabled={saving}>
          {saving ? 'Đang tạo...' : 'Tạo cơ hội'}
        </button>
      </div>
    </form>
  );
}