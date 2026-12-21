import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { customerApi, viewingApi } from '../../api/crm.api';
import { propertyApi } from '../../api/property.api';
import { userApi } from '../../api/user.api';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import ViewingForm from '../../components/viewing/ViewingForm';
import ViewingDetailModal from '../../components/viewing/ViewingDetailModal';
import { ROLES, VIEWING_LABELS } from '../../utils/constants';
import {
  addDays,
  formatDate,
  formatTime,
  isSameDay,
  startOfWeek,
  weekdayLabel,
} from '../../utils/format';

export default function ViewingCalendarPage() {
  const { user } = useAuth();
  const isManager = user.role === ROLES.MANAGER;
  const [params, setParams] = useSearchParams();

  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [agentFilter, setAgentFilter] = useState('');
  const [agents, setAgents] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [result, setResult] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(Boolean(params.get('customer') || params.get('property')));
  const [reloadKey, setReloadKey] = useState(0);

  const initial = {
    customerId: params.get('customer') || '',
    propertyId: params.get('property') || '',
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      customerApi.list({ limit: 50 }),
      propertyApi.list({ limit: 50 }),
      isManager ? userApi.agents() : Promise.resolve(null),
    ])
      .then(([c, p, a]) => {
        if (!active) return;
        setCustomers(c.data.data.items);
        setProperties(p.data.data.items.filter((x) => x.status !== 'sold'));
        if (a) setAgents(a.data.data.agents);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isManager]);

  useEffect(() => {
    let active = true;
    const query = {
      from: weekStart.toISOString(),
      to: addDays(weekStart, 7).toISOString(),
      limit: 50,
      order: 'asc',
    };
    if (agentFilter) query.agent = agentFilter;

    setLoading(true);
    setError('');
    viewingApi
      .list(query)
      .then((res) => {
        if (active) setResult(res.data.data);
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
  }, [weekStart, agentFilter, reloadKey]);

  const closeCreate = () => {
    setCreating(false);
    setParams({}, { replace: true });
  };

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = new Date();

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Lịch xem nhà</h1>
          <p className="page-lead">Bấm một buổi xem để xác nhận, đổi giờ, hủy hoặc ghi kết quả.</p>
        </div>
        <button className="btn" onClick={() => setCreating(true)}>Đặt lịch xem</button>
      </div>

      <div className="week-nav">
        <button className="btn btn-outline" onClick={() => setWeekStart(addDays(weekStart, -7))}>Tuần trước</button>
        <button className="btn btn-outline" onClick={() => setWeekStart(startOfWeek(new Date()))}>Hôm nay</button>
        <button className="btn btn-outline" onClick={() => setWeekStart(addDays(weekStart, 7))}>Tuần sau</button>
        <span className="week-title">
          Từ {formatDate(weekStart)} đến {formatDate(addDays(weekStart, 6))}
        </span>
        {isManager && (
          <select
            className="form-input toolbar-select"
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            aria-label="Lọc theo môi giới"
          >
            <option value="">Tất cả môi giới</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        )}
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}
      {result.total > result.items.length && (
        <p className="muted">Hiển thị {result.items.length} trên {result.total} lịch trong tuần.</p>
      )}

      <div className="week-grid">
        {days.map((day) => {
          const items = result.items.filter((v) => isSameDay(new Date(v.scheduledAt), day));
          return (
            <section key={day.toISOString()} className={`day-col${isSameDay(day, today) ? ' is-today' : ''}`}>
              <header className="day-head">
                <span>{weekdayLabel(day)}</span>
                <strong>{formatDate(day)}</strong>
              </header>

              {loading ? (
                <p className="muted">Đang tải...</p>
              ) : items.length === 0 ? (
                <p className="muted">Không có lịch</p>
              ) : (
                items.map((v) => (
                  <button key={v.id} type="button" className="viewing-item" onClick={() => setSelected(v)}>
                    <span className="num">{formatTime(v.scheduledAt)}</span>
                    <span>{v.customer?.name || 'Khách'}</span>
                    <span className="muted">{v.property?.code}</span>
                    <span className={`chip chip-${v.status}`}>{VIEWING_LABELS[v.status]}</span>
                  </button>
                ))
              )}
            </section>
          );
        })}
      </div>

      {selected && (
        <ViewingDetailModal
          viewing={selected}
          onChanged={(updated) => {
            setSelected(updated);
            setReloadKey((k) => k + 1);
          }}
          onClose={() => setSelected(null)}
        />
      )}

      {creating && (
        <Modal title="Đặt lịch xem nhà" onClose={closeCreate}>
          <ViewingForm
            customers={customers}
            properties={properties}
            agents={agents}
            isManager={isManager}
            initial={initial}
            onCancel={closeCreate}
            onSaved={() => {
              closeCreate();
              setReloadKey((k) => k + 1);
            }}
          />
        </Modal>
      )}
    </>
  );
}