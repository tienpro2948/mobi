import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../api/crm.api';
import { propertyApi } from '../api/property.api';
import { getErrorMessage } from '../api/client';
import SitePlan from '../components/plan/SitePlan';
import StatusLegend from '../components/plan/StatusLegend';
import EmptyState from '../components/common/EmptyState';
import Icon from '../components/common/Icon';
import { OPEN_STAGES, ROLES, STAGE_LABELS, VIEWING_LABELS } from '../utils/constants';
import { formatTime } from '../utils/format';

export default function DashboardPage() {
  const { user } = useAuth();
  const isManager = user.role === ROLES.MANAGER;

  const [summary, setSummary] = useState(null);
  const [lots, setLots] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([dashboardApi.summary(), propertyApi.plan()])
      .then(([s, p]) => {
        if (!active) return;
        setSummary(s.data.data);
        setLots(p.data.data.lots);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) return <div className="form-error" role="alert">{error}</div>;
  if (!summary) return <p className="muted">Đang tải...</p>;

  const openDeals = OPEN_STAGES.reduce((sum, s) => sum + (summary.opportunities[s] || 0), 0);
  const maxStage = Math.max(1, ...OPEN_STAGES.map((s) => summary.opportunities[s] || 0));
  const hasLots = Array.isArray(lots) && lots.length > 0;

  const tiles = [
    { label: 'Khách hàng', value: summary.customers, tone: 'blue', icon: 'user' },
    { label: 'Lịch xem hôm nay', value: summary.viewingsToday, tone: 'amber', icon: 'calendar' },
    { label: 'Cơ hội đang mở', value: openDeals, tone: 'jade', icon: 'funnel' },
    isManager
      ? { label: 'Phản hồi chưa đọc', value: summary.unreadFeedback, tone: 'clay', icon: 'message' }
      : { label: 'Căn đang bán', value: summary.properties.available, tone: 'clay', icon: 'building' },
  ];

  return (
    <>
      <h1 className="page-title">Xin chào, {user.name}</h1>
      <p className="page-lead">
        Hôm nay có {summary.viewingsToday} buổi xem và {openDeals} cơ hội đang mở.
      </p>

      <div className="tiles">
        {tiles.map((t) => (
          <div key={t.label} className={`tile tile-${t.tone}`}>
            <span className="tile-icon">
              <Icon name={t.icon} size={20} />
            </span>
            <div>
              <strong>{t.value}</strong>
              <span>{t.label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="dash-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>Mặt bằng dự án</h2>
            <span className="muted">Cột càng cao, giá càng cao</span>
          </div>
          <div className="plan-sheet">
            <SitePlan lots={hasLots ? lots : undefined} />
            <StatusLegend />
            <div className="sheet-frame">
              <span>{hasLots ? `${lots.length} lô đã đặt vị trí` : 'Dữ liệu mẫu'}</span>
              <span>Mặt bằng dự án</span>
            </div>
          </div>
        </section>

        <div className="dash-side">
          <section className="panel">
            <div className="panel-head">
              <h2>Lịch xem hôm nay</h2>
              <Link className="link-muted" to="/viewings">Mở lịch tuần</Link>
            </div>
            {summary.todayViewings.length === 0 ? (
              <EmptyState>Hôm nay không có buổi xem nào.</EmptyState>
            ) : (
              <ul className="today-list">
                {summary.todayViewings.map((v) => (
                  <li key={v.id}>
                    <span className="num">{formatTime(v.scheduledAt)}</span>
                    <div>
                      <Link to={`/customers/${v.customer?.id}`} className="prop-title">
                        {v.customer?.name || 'Khách'}
                      </Link>
                      <div className="muted">{v.property?.code}</div>
                    </div>
                    <span className={`chip chip-${v.status}`}>{VIEWING_LABELS[v.status]}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Phễu giao dịch</h2>
              <span className="muted">Cơ hội đang mở</span>
            </div>
            <ul className="funnel">
              {OPEN_STAGES.map((stage) => {
                const count = summary.opportunities[stage] || 0;
                return (
                  <li key={stage}>
                    <span>{STAGE_LABELS[stage]}</span>
                    <span className="funnel-track">
                      <span className="funnel-fill" style={{ width: `${(count / maxStage) * 100}%` }} />
                    </span>
                    <span className="num funnel-count">{count}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}