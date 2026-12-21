import { useState } from 'react';
import { Link } from 'react-router-dom';
import { viewingApi } from '../../api/crm.api';
import { getErrorMessage } from '../../api/client';
import Modal from '../common/Modal';
import { DURATION_OPTIONS, VIEWING_LABELS } from '../../utils/constants';
import { formatDateTime, fromLocalInput, toLocalInput } from '../../utils/format';

const ACTIONS = {
  pending: [
    { status: 'confirmed', label: 'Xác nhận lịch' },
    { status: 'cancelled', label: 'Hủy lịch', danger: true },
  ],
  confirmed: [
    { status: 'done', label: 'Đã xem' },
    { status: 'no_show', label: 'Khách vắng mặt' },
    { status: 'cancelled', label: 'Hủy lịch', danger: true },
  ],
};

export default function ViewingDetailModal({ viewing, onChanged, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('');
  const [reason, setReason] = useState('');
  const [when, setWhen] = useState(toLocalInput(viewing.scheduledAt));
  const [duration, setDuration] = useState(String(viewing.durationMin));

  const actions = ACTIONS[viewing.status] || [];
  const canReschedule = viewing.status === 'pending' || viewing.status === 'confirmed';

  const run = async (request) => {
    setBusy(true);
    setError('');
    try {
      const res = await request();
      onChanged(res.data.data.viewing);
      setMode('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const chooseAction = (status) => {
    if (status === 'cancelled') {
      setMode('cancel');
      return;
    }
    run(() => viewingApi.setStatus(viewing.id, { status }));
  };

  const confirmCancel = () => {
    if (reason.trim().length < 3) {
      setError('Nhập lý do hủy lịch');
      return;
    }
    run(() => viewingApi.setStatus(viewing.id, { status: 'cancelled', cancelReason: reason.trim() }));
  };

  const saveReschedule = () =>
    run(() =>
      viewingApi.update(viewing.id, {
        scheduledAt: fromLocalInput(when),
        durationMin: Number(duration),
      })
    );

  const footer = (
    <>
      {viewing.status === 'done' && (
        <Link className="btn btn-outline" to={`/feedback?viewing=${viewing.id}`}>
          Ghi phản hồi
        </Link>
      )}

      {mode === '' && (
        <>
          {actions.map((a) => (
            <button
              key={a.status}
              type="button"
              className={`btn${a.danger ? ' btn-danger' : ''}`}
              disabled={busy}
              onClick={() => chooseAction(a.status)}
            >
              {a.label}
            </button>
          ))}
          {canReschedule && (
            <button type="button" className="btn btn-outline" disabled={busy} onClick={() => setMode('reschedule')}>
              Đổi giờ
            </button>
          )}
        </>
      )}

      {mode === 'cancel' && (
        <>
          <button type="button" className="btn btn-outline" onClick={() => setMode('')}>Quay lại</button>
          <button type="button" className="btn btn-danger" disabled={busy} onClick={confirmCancel}>
            Xác nhận hủy
          </button>
        </>
      )}

      {mode === 'reschedule' && (
        <>
          <button type="button" className="btn btn-outline" onClick={() => setMode('')}>Quay lại</button>
          <button type="button" className="btn" disabled={busy} onClick={saveReschedule}>
            Lưu lịch mới
          </button>
        </>
      )}
    </>
  );

  return (
    <Modal title="Lịch xem nhà" onClose={onClose} footer={footer}>
      <div className="facts-plain">
        <div>
          <span className="muted">Trạng thái</span>{' '}
          <span className={`chip chip-${viewing.status}`}>{VIEWING_LABELS[viewing.status]}</span>
        </div>
        <div>
          <span className="muted">Thời gian</span>{' '}
          <strong className="num">{formatDateTime(viewing.scheduledAt)}</strong>
        </div>
        <div>
          <span className="muted">Khách</span>{' '}
          {viewing.customer?.name} {viewing.customer?.phone}
        </div>
        <div>
          <span className="muted">Căn</span>{' '}
          {viewing.property?.code} {viewing.property?.title}
        </div>
        {viewing.agent && (
          <div>
            <span className="muted">Môi giới</span> {viewing.agent.name}
          </div>
        )}
      </div>

      {viewing.meetingPoint && <p className="muted">Điểm hẹn: {viewing.meetingPoint}</p>}
      {viewing.status === 'cancelled' && viewing.cancelReason && <p>Lý do hủy: {viewing.cancelReason}</p>}

      {mode === 'cancel' && (
        <div className="form-field">
          <label htmlFor="cancel-reason">Lý do hủy lịch</label>
          <textarea
            id="cancel-reason"
            className="form-input form-textarea"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      )}

      {mode === 'reschedule' && (
        <div className="inline-form">
          <input
            className="form-input"
            type="datetime-local"
            value={when}
            min={toLocalInput(new Date().toISOString())}
            onChange={(e) => setWhen(e.target.value)}
            aria-label="Giờ mới"
          />
          <select className="form-input" value={duration} onChange={(e) => setDuration(e.target.value)} aria-label="Thời lượng">
            {DURATION_OPTIONS.map((d) => (
              <option key={d} value={d}>{d} phút</option>
            ))}
          </select>
        </div>
      )}

      {error && <div className="form-error" role="alert">{error}</div>}
    </Modal>
  );
}