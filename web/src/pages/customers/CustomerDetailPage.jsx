import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { customerApi, opportunityApi, viewingApi } from '../../api/crm.api';
import { propertyApi } from '../../api/property.api';
import { userApi } from '../../api/user.api';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import CustomerMatches from '../../components/crm/CustomerMatches';
import InteractionTimeline from '../../components/crm/InteractionTimeline';
import OpportunityForm from '../../components/pipeline/OpportunityForm';
import { PROPERTY_TYPE_LABELS, ROLES, STAGE_LABELS, VIEWING_LABELS } from '../../utils/constants';
import { formatBudget, formatDate, formatDateTime, formatPrice } from '../../utils/format';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isManager = user.role === ROLES.MANAGER;

  const [customer, setCustomer] = useState(null);
  const [opportunities, setOpportunities] = useState([]);
  const [viewings, setViewings] = useState([]);
  const [properties, setProperties] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showOpportunity, setShowOpportunity] = useState(false);

  const reloadLists = () =>
    Promise.all([
      opportunityApi.list({ customerId: id, limit: 20 }),
      viewingApi.list({ customerId: id, limit: 20, order: 'desc' }),
    ]).then(([o, v]) => {
      setOpportunities(o.data.data.items);
      setViewings(v.data.data.items);
    });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    Promise.all([
      customerApi.get(id),
      opportunityApi.list({ customerId: id, limit: 20 }),
      viewingApi.list({ customerId: id, limit: 20, order: 'desc' }),
      propertyApi.list({ limit: 50 }),
      isManager ? userApi.agents() : Promise.resolve(null),
    ])
      .then(([c, o, v, p, a]) => {
        if (!active) return;
        setCustomer(c.data.data.customer);
        setOpportunities(o.data.data.items);
        setViewings(v.data.data.items);
        setProperties(p.data.data.items.filter((x) => x.status !== 'sold'));
        if (a) setAgents(a.data.data.agents);
      })
      .catch((err) => {
        if (active) setLoadError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isManager]);

  const handleDelete = async () => {
    if (!window.confirm(`Xóa hồ sơ khách ${customer.name}?`)) return;
    setBusy(true);
    setActionError('');
    try {
      await customerApi.remove(id);
      navigate('/customers', { replace: true });
    } catch (err) {
      setActionError(getErrorMessage(err));
      setBusy(false);
    }
  };

  if (loading) return <p className="muted">Đang tải...</p>;
  if (loadError) return <div className="form-error">{loadError}</div>;

  const c = customer;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">{c.name}</h1>
          <p className="page-lead num">
            {c.phone}
            {c.email ? `, ${c.email}` : ''}
          </p>
        </div>
        <div className="head-actions">
          <Link className="btn btn-outline" to={`/viewings?customer=${c.id}`}>Đặt lịch xem</Link>
          <Link className="btn btn-outline" to={`/customers/${c.id}/edit`}>Sửa</Link>
          <button className="btn btn-danger" onClick={handleDelete} disabled={busy}>Xóa</button>
        </div>
      </div>

      {actionError && <div className="form-error" role="alert">{actionError}</div>}

      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel">
            <h2 className="section-h">Nhu cầu</h2>
            <dl className="facts">
              <div>
                <dt>Ngân sách</dt>
                <dd className="num">{formatBudget(c.budgetMin, c.budgetMax)}</dd>
              </div>
              <div>
                <dt>Phòng ngủ</dt>
                <dd>{c.bedrooms ? `Ít nhất ${c.bedrooms}` : 'Không yêu cầu'}</dd>
              </div>
              <div>
                <dt>Khu vực</dt>
                <dd>{c.districts.length ? c.districts.join(', ') : 'Chưa có'}</dd>
              </div>
              <div>
                <dt>Loại hình</dt>
                <dd>{c.types.length ? c.types.map((t) => PROPERTY_TYPE_LABELS[t]).join(', ') : 'Chưa có'}</dd>
              </div>
              <div>
                <dt>Môi giới phụ trách</dt>
                <dd>{c.agent ? c.agent.name : 'Chưa giao'}</dd>
              </div>
              <div>
                <dt>Liên hệ gần nhất</dt>
                <dd>{c.lastContactAt ? formatDate(c.lastContactAt) : 'Chưa có'}</dd>
              </div>
              <div className="is-wide">
                <dt>Ghi chú</dt>
                <dd>{c.note || 'Chưa có ghi chú'}</dd>
              </div>
            </dl>
          </section>

          <section className="panel">
            <h2 className="section-h">Lịch sử tương tác</h2>
            <InteractionTimeline
              customerId={c.id}
              interactions={c.interactions}
              onAdded={(updated) => setCustomer(updated)}
            />
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="section-h">Cơ hội giao dịch</h2>
              <button className="btn btn-outline small-btn" onClick={() => setShowOpportunity(true)}>
                Tạo cơ hội
              </button>
            </div>
            {opportunities.length === 0 ? (
              <EmptyState>Khách chưa có cơ hội nào.</EmptyState>
            ) : (
              <ul className="list-plain">
                {opportunities.map((o) => (
                  <li key={o.id} className="list-row">
                    <span className={`stage-tag stage-${o.stage}`}>{STAGE_LABELS[o.stage]}</span>
                    <div className="grow">
                      <strong>{o.property?.code}</strong> {o.property?.title}
                    </div>
                    <span className="num">{o.expectedPrice ? formatPrice(o.expectedPrice) : 'Chưa có giá'}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel">
            <h2 className="section-h">Lịch xem nhà</h2>
            {viewings.length === 0 ? (
              <EmptyState>Chưa có lịch xem nào.</EmptyState>
            ) : (
              <ul className="list-plain">
                {viewings.map((v) => (
                  <li key={v.id} className="list-row">
                    <span className="num">{formatDateTime(v.scheduledAt)}</span>
                    <div className="grow">
                      {v.property?.code} {v.property?.title}
                    </div>
                    <span className={`chip chip-${v.status}`}>{VIEWING_LABELS[v.status]}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="detail-side">
          <section className="panel">
            <h2 className="section-h">Gợi ý bất động sản phù hợp</h2>
            <CustomerMatches customerId={c.id} />
          </section>
        </div>
      </div>

      {showOpportunity && (
        <Modal title="Tạo cơ hội giao dịch" onClose={() => setShowOpportunity(false)}>
          <OpportunityForm
            customers={[]}
            properties={properties}
            agents={agents}
            isManager={isManager}
            lockedCustomerId={c.id}
            onCancel={() => setShowOpportunity(false)}
            onSaved={() => {
              setShowOpportunity(false);
              reloadLists().catch(() => {});
            }}
          />
        </Modal>
      )}
    </>
  );
}