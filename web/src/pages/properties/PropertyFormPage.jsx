import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { propertyApi } from '../../api/property.api';
import { userApi } from '../../api/user.api';
import { getErrorMessage } from '../../api/client';
import PropertyForm from '../../components/property/PropertyForm';

export default function PropertyFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [agents, setAgents] = useState([]);
  const [takenLots, setTakenLots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [serverErrors, setServerErrors] = useState({});

  useEffect(() => {
    let active = true;
    const jobs = [propertyApi.plan(), userApi.agents()];
    if (isEdit) jobs.push(propertyApi.get(id));

    setLoading(true);
    setLoadError('');
    Promise.all(jobs)
      .then(([planRes, agentRes, propRes]) => {
        if (!active) return;
        setTakenLots(
          planRes.data.data.lots.map((l) => ({ key: `${l.col},${l.row}`, propertyId: l.propertyId }))
        );
        setAgents(agentRes.data.data.agents);
        if (propRes) setProperty(propRes.data.data.property);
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
  }, [id, isEdit]);

  const handleSubmit = async (payload) => {
    setSaving(true);
    setFormError('');
    setServerErrors({});
    try {
      const res = isEdit
        ? await propertyApi.update(id, payload)
        : await propertyApi.create(payload);
      navigate(`/properties/${res.data.data.property.id}`, { replace: true });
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
          <h1 className="page-title">{isEdit ? 'Sửa bất động sản' : 'Thêm bất động sản'}</h1>
          <p className="page-lead">Điền thông tin cơ bản. Ảnh có thể thêm sau khi lưu.</p>
        </div>
        <Link className="btn btn-outline" to={isEdit ? `/properties/${id}` : '/properties'}>
          Hủy
        </Link>
      </div>

      <section className="panel form-panel">
        <PropertyForm
          initial={property}
          agents={agents}
          takenLots={takenLots}
          currentId={id}
          submitting={saving}
          formError={formError}
          serverErrors={serverErrors}
          onSubmit={handleSubmit}
        />
      </section>
    </>
  );
}