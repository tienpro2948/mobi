import { useState } from 'react';
import Modal from '../common/Modal';
import { LOST_REASON_LABELS } from '../../utils/constants';

export default function LostReasonModal({ saving, onCancel, onConfirm }) {
  const [reason, setReason] = useState('price_high');

  const footer = (
    <>
      <button type="button" className="btn btn-outline" onClick={onCancel}>Quay lại</button>
      <button type="button" className="btn btn-danger" disabled={saving} onClick={() => onConfirm(reason)}>
        Xác nhận mất cơ hội
      </button>
    </>
  );

  return (
    <Modal title="Lý do mất cơ hội" onClose={onCancel} footer={footer}>
      <p className="muted">Lý do giúp báo cáo chỉ ra điểm cần cải thiện trong tư vấn.</p>
      <div className="form-field">
        <label htmlFor="lost-reason">Lý do</label>
        <select id="lost-reason" className="form-input" value={reason} onChange={(e) => setReason(e.target.value)}>
          {Object.entries(LOST_REASON_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>
    </Modal>
  );
}