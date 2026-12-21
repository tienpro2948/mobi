import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { customerApi } from '../../api/crm.api';
import { userApi } from '../../api/user.api';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import CustomerForm from '../../components/crm/CustomerForm';
import { ROLES } from '../../utils/constants';

export default function CustomerFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const isManager = user.role === ROLES.MANAGER;

  const [customer, setCustomer] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [serverErrors, setServerErrors] = useState({});

  useEffect(() => {
    let active = true;
    const jobs = [isManager ? userApi.agents() : Promise.resolve(null)];
    if (isEdit) jobs.push(customerApi.get(id));

    setLoading(true);
    setLoadError('');
    Promise.all(jobs)
      .then(([agentRes, custRes]) => {
        if (!active) return;
        if (agentRes) setAgents(agentRes.data.data.agents);
        if (custRes) setCustomer(custRes.data.data.customer);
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
  }, [id, isEdit, isManager]);

  const handleSubmit = async (payload) => {
    setSaving(true);
    setFormError('');
    setServerErrors({});
    try {
      const res = isEdit ? await customerApi.update(id, payload) : await customerApi.create(payload);
      navigate(`/customers/${res.data.data.customer.id}`, { replace: true });
    } catch (err) {
      setSaving(false);
      const details = err.response?.data?.details;
      if (details && typeof details === 'object' && !Array.isArray(details)) {
        setServerErrors(details);
      }
      setFormError(getErrorMessage(err));
    }
  };

  if (loading) return <p className="muted">Đang tải...</p>;
  if (loadError) return <div className="form-error">{loadError}</div>;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">{isEdit ? 'Sửa khách hàng' : 'Thêm khách hàng'}</h1>
          <p className="page-lead">Nhập nhu cầu để hệ thống gợi ý căn phù hợp.</p>
        </div>
        <Link className="btn btn-outline" to={isEdit ? `/customers/${id}` : '/customers'}>Hủy</Link>
      </div>

      <section className="panel form-panel">
        <CustomerForm
          initial={customer}
          agents={agents}
          isManager={isManager}
          submitting={saving}
          formError={formError}
          serverErrors={serverErrors}
          onSubmit={handleSubmit}
        />
      </section>
    </>
  );
}