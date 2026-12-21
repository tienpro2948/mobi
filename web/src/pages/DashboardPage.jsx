import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../api/crm.api';
import { propertyApi } from '../api/property.api';
import { getErrorMessage } from '../api/client';
import SitePlan from '../components/plan/SitePlan';
import StatusLegend from '../components/plan/StatusLegend';
import EmptyState from '../components/common/EmptyState';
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

  return (
    <>
      <h1 className="page-title">Xin chào, {user.name}</h1>
      <p className="page-lead">Việc cần làm hôm nay và mặt bằng các lô.</p>

      <div className="dash-grid">
        <div className="dash-main">
          <section className="panel">
            <div className="panel-head">
              <h2>Mặt bằng dự án</h2>
              <p className="muted">{hasLots ? 'Theo căn đã đặt vị trí' : 'Chưa có căn nào đặt vị trí'}</p>
            </div>
            <SitePlan lots={hasLots ? lots : undefined} />
            <StatusLegend />
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Phễu giao dịch</h2>
              <p className="muted">Cơ hội đang mở theo giai đoạn</p>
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

        <div className="dash-side">
          <section className="panel">
            <div className="panel-head">
              <h2>Số liệu</h2>
            </div>
            <dl className="metrics">
              <div>
                <dt>Khách hàng</dt>
                <dd className="num">{summary.customers}</dd>
              </div>
              <div>
                <dt>Lịch xem hôm nay</dt>
                <dd className="num">{summary.viewingsToday}</dd>
              </div>
              <div>
                <dt>Lịch trong 7 ngày</dt>
                <dd className="num">{summary.viewingsNext7Days}</dd>
              </div>
              <div>
                <dt>Cơ hội đang mở</dt>
                <dd className="num">{openDeals}</dd>
              </div>
              <div>
                <dt>Căn đang bán</dt>
                <dd className="num">{summary.properties.available}</dd>
              </div>
              {isManager && (
                <div>
                  <dt>Phản hồi chưa đọc</dt>
                  <dd className="num">{summary.unreadFeedback}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Lịch xem hôm nay</h2>
              <Link className="muted" to="/viewings">Mở lịch tuần</Link>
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
        </div>
      </div>
    </>
  );
}