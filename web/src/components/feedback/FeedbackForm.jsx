import { useState } from 'react';
import { feedbackApi } from '../../api/crm.api';
import { getErrorMessage } from '../../api/client';
import EmptyState from '../common/EmptyState';
import { INTEREST_LABELS } from '../../utils/constants';
import { billionsToVnd, formatDateTime } from '../../utils/format';

export default function FeedbackForm({ viewings = [], initialViewingId = '', onSaved, onCancel }) {
  const [viewingId, setViewingId] = useState(initialViewingId);
  const [interest, setInterest] = useState('high');
  const [offer, setOffer] = useState('');
  const [comment, setComment] = useState('');
  const [nextStep, setNextStep] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (viewings.length === 0) {
    return <EmptyState>Chưa có buổi xem đã hoàn thành cần ghi phản hồi.</EmptyState>;
  }

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!viewingId) {
      setError('Chọn buổi xem');
      return;
    }

    setSaving(true);
    try {
      const res = await feedbackApi.create({
        viewingId,
        interest,
        offerPrice: billionsToVnd(offer),
        comment: comment.trim(),
        nextStep: nextStep.trim(),
      });
      onSaved(res.data.data.feedback);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form className="stack-form" onSubmit={submit} noValidate>
      {error && <div className="form-error" role="alert">{error}</div>}

      <div className="form-field">
        <label htmlFor="fb-viewing">Buổi xem</label>
        <select id="fb-viewing" className="form-input" value={viewingId} onChange={(e) => setViewingId(e.target.value)}>
          <option value="">Chọn buổi xem</option>
          {viewings.map((v) => (
            <option key={v.id} value={v.id}>
              {v.customer?.name || 'Khách'}, {v.property?.code}, {formatDateTime(v.scheduledAt)}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="check-fieldset">
        <legend>Mức quan tâm</legend>
        <div className="check-row">
          {Object.entries(INTEREST_LABELS).map(([key, label]) => (
            <label key={key} className={`check-pill${interest === key ? ' is-on' : ''}`}>
              <input
                type="radio"
                name="interest"
                value={key}
                checked={interest === key}
                onChange={() => setInterest(key)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="form-field">
        <label htmlFor="fb-offer">Khách đề nghị (tỷ đồng)</label>
        <input id="fb-offer" className="form-input" type="number" min="0" step="0.1" value={offer} onChange={(e) => setOffer(e.target.value)} />
      </div>

      <div className="form-field">
        <label htmlFor="fb-comment">Nhận xét của khách</label>
        <textarea id="fb-comment" className="form-input form-textarea" rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
      </div>

      <div className="form-field">
        <label htmlFor="fb-next">Bước tiếp theo</label>
        <input id="fb-next" className="form-input" maxLength={300} value={nextStep} onChange={(e) => setNextStep(e.target.value)} placeholder="Ví dụ: Gửi bảng phí quản lý" />
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-outline" onClick={onCancel}>Hủy</button>
        <button type="submit" className="btn" disabled={saving}>
          {saving ? 'Đang lưu...' : 'Lưu phản hồi'}
        </button>
      </div>
    </form>
  );
}