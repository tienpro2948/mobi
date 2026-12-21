import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { feedbackApi, viewingApi } from '../../api/crm.api';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import FeedbackForm from '../../components/feedback/FeedbackForm';
import { INTEREST_LABELS, ROLES } from '../../utils/constants';
import { formatDateTime, formatPrice } from '../../utils/format';

export default function FeedbackLogPage() {
  const { user } = useAuth();
  const isManager = user.role === ROLES.MANAGER;
  const [params, setParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [interest, setInterest] = useState('');
  const [readFilter, setReadFilter] = useState('');
  const [pending, setPending] = useState([]);
  const [creating, setCreating] = useState(Boolean(params.get('viewing')));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const query = { limit: 50 };
    if (interest) query.interest = interest;
    if (readFilter) query.read = readFilter;

    setLoading(true);
    setError('');
    feedbackApi
      .list(query)
      .then((res) => {
        if (!active) return;
        setItems(res.data.data.items);
        setTotal(res.data.data.total);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [interest, readFilter, reloadKey]);

  // Buổi xem đã hoàn thành nhưng chưa có phản hồi
  useEffect(() => {
    let active = true;
    Promise.all([
      viewingApi.list({ status: 'done', limit: 50, order: 'desc' }),
      feedbackApi.list({ limit: 50 }),
    ])
      .then(([v, f]) => {
        if (!active) return;
        const written = new Set(f.data.data.items.map((x) => x.viewingId));
        setPending(v.data.data.items.filter((x) => !written.has(x.id)));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const markRead = async (item) => {
    setError('');
    try {
      const res = await feedbackApi.markRead(item.id);
      const updated = res.data.data.feedback;
      setItems((list) => list.map((x) => (x.id === updated.id ? updated : x)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const closeForm = () => {
    setCreating(false);
    setParams({}, { replace: true });
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Nhật ký phản hồi</h1>
          <p className="page-lead">Phản hồi của khách sau mỗi buổi xem nhà.</p>
        </div>
        <button className="btn" onClick={() => setCreating(true)}>Ghi phản hồi</button>
      </div>

      <div className="toolbar">
        <select className="form-input" value={interest} onChange={(e) => setInterest(e.target.value)} aria-label="Lọc theo mức quan tâm">
          <option value="">Mọi mức quan tâm</option>
          {Object.entries(INTEREST_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <select className="form-input" value={readFilter} onChange={(e) => setReadFilter(e.target.value)} aria-label="Lọc theo trạng thái đọc">
          <option value="">Tất cả</option>
          <option value="false">Chưa đọc</option>
          <option value="true">Đã đọc</option>
        </select>
        <span className="muted toolbar-count">{total} phản hồi</span>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}

      {loading ? (
        <p className="muted">Đang tải...</p>
      ) : items.length === 0 ? (
        <EmptyState>Chưa có phản hồi nào. Ghi phản hồi sau khi buổi xem hoàn thành.</EmptyState>
      ) : (
        <ul className="feed-list">
          {items.map((f) => (
            <li key={f.id} className={`feed-item${f.isRead ? '' : ' is-unread'}`}>
              <div className="feed-top">
                <span className={`interest interest-${f.interest}`}>{INTEREST_LABELS[f.interest]}</span>
                <Link to={`/customers/${f.customer?.id}`} className="prop-title">
                  {f.customer?.name || 'Khách'}
                </Link>
                <span className="muted">{f.property?.code}</span>
                <span className="muted num">{formatDateTime(f.createdAt)}</span>
              </div>

              {f.offerPrice > 0 && (
                <div>
                  Khách đề nghị: <strong className="num">{formatPrice(f.offerPrice)}</strong>
                </div>
              )}
              {f.comment && <p>{f.comment}</p>}
              {f.nextStep && <p className="next-step">Bước tiếp theo: {f.nextStep}</p>}

              <div className="feed-foot">
                <span className="muted">Môi giới: {f.agent?.name}</span>
                {f.isRead ? (
                  <span className="muted">Đã đọc</span>
                ) : (
                  isManager && (
                    <button className="btn btn-outline small-btn" onClick={() => markRead(f)}>
                      Đánh dấu đã đọc
                    </button>
                  )
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {creating && (
        <Modal title="Ghi phản hồi sau buổi xem" onClose={closeForm}>
          <FeedbackForm
            viewings={pending}
            initialViewingId={params.get('viewing') || ''}
            onCancel={closeForm}
            onSaved={() => {
              closeForm();
              setReloadKey((k) => k + 1);
            }}
          />
        </Modal>
      )}
    </>
  );
}