import { useState } from 'react';
import { viewingApi } from '../../api/crm.api';
import { getErrorMessage } from '../../api/client';
import { DURATION_OPTIONS } from '../../utils/constants';
import { fromLocalInput, toLocalInput } from '../../utils/format';

export default function ViewingForm({
  customers = [],
  properties = [],
  agents = [],
  isManager = false,
  initial = {},
  onSaved,
  onCancel,
}) {
  const [customerId, setCustomerId] = useState(initial.customerId || '');
  const [propertyId, setPropertyId] = useState(initial.propertyId || '');
  const [when, setWhen] = useState('');
  const [duration, setDuration] = useState('60');
  const [meetingPoint, setMeetingPoint] = useState('');
  const [agent, setAgent] = useState('');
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
    if (!when) {
      setError('Chọn ngày giờ xem nhà');
      return;
    }
    if (new Date(when).getTime() < Date.now()) {
      setError('Chọn giờ trong tương lai');
      return;
    }

    setSaving(true);
    try {
      const res = await viewingApi.create({
        customerId,
        propertyId,
        scheduledAt: fromLocalInput(when),
        durationMin: Number(duration),
        meetingPoint: meetingPoint.trim(),
        ...(isManager && agent ? { agent } : {}),
      });
      onSaved(res.data.data.viewing);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form className="stack-form" onSubmit={submit} noValidate>
      {error && <div className="form-error" role="alert">{error}</div>}

      <div className="form-field">
        <label htmlFor="v-customer">Khách hàng</label>
        <select id="v-customer" className="form-input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
          <option value="">Chọn khách</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label htmlFor="v-property">Bất động sản</label>
        <select id="v-property" className="form-input" value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
          <option value="">Chọn căn</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>{p.code} - {p.title}</option>
          ))}
        </select>
      </div>

      <div className="form-grid two">
        <div className="form-field">
          <label htmlFor="v-when">Ngày giờ</label>
          <input
            id="v-when"
            className="form-input"
            type="datetime-local"
            value={when}
            min={toLocalInput(new Date().toISOString())}
            onChange={(e) => setWhen(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="v-duration">Thời lượng</label>
          <select id="v-duration" className="form-input" value={duration} onChange={(e) => setDuration(e.target.value)}>
            {DURATION_OPTIONS.map((d) => (
              <option key={d} value={d}>{d} phút</option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="v-point">Điểm hẹn</label>
        <input id="v-point" className="form-input" value={meetingPoint} onChange={(e) => setMeetingPoint(e.target.value)} placeholder="Ví dụ: Cổng khu A" />
      </div>

      {isManager && (
        <div className="form-field">
          <label htmlFor="v-agent">Môi giới</label>
          <select id="v-agent" className="form-input" value={agent} onChange={(e) => setAgent(e.target.value)}>
            <option value="">Theo môi giới của khách</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
      )}

      <div className="form-actions">
        <button type="button" className="btn btn-outline" onClick={onCancel}>Hủy</button>
        <button type="submit" className="btn" disabled={saving}>
          {saving ? 'Đang đặt lịch...' : 'Đặt lịch xem'}
        </button>
      </div>
    </form>
  );
}