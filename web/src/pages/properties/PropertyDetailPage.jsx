import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { propertyApi } from '../../api/property.api';
import { assetUrl, getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import StatusStamp from '../../components/common/StatusStamp';
import { PROPERTY_TYPE_LABELS, ROLES, STATUS_LABELS } from '../../utils/constants';
import { PLAN_COLORS } from '../../utils/planPalette';
import { formatArea, formatDateTime, formatPrice } from '../../utils/format';

export default function PropertyDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInput = useRef(null);

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const isManager = user.role === ROLES.MANAGER;
  const canChange = isManager || Boolean(property && property.agent && property.agent.id === user.id);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    propertyApi
      .get(id)
      .then((res) => {
        if (active) setProperty(res.data.data.property);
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
  }, [id]);

  // Chạy một thao tác rồi cập nhật dữ liệu theo kết quả máy chủ trả về
  const perform = async (request) => {
    setBusy(true);
    setActionError('');
    try {
      const res = await request();
      setProperty(res.data.data.property);
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const onChangeStatus = (status) => perform(() => propertyApi.setStatus(id, status));

  const onUpload = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length > 0) perform(() => propertyApi.uploadImages(id, files));
  };

  const onRemoveImage = (imageId) => {
    if (window.confirm('Xóa ảnh này khỏi bất động sản?')) {
      perform(() => propertyApi.removeImage(id, imageId));
    }
  };

  const onDelete = async () => {
    if (!window.confirm(`Xóa bất động sản ${property.code}? Căn sẽ được ẩn khỏi danh sách.`)) return;
    setBusy(true);
    try {
      await propertyApi.remove(id);
      navigate('/properties', { replace: true });
    } catch (err) {
      setActionError(getErrorMessage(err));
      setBusy(false);
    }
  };

  if (loading) return <p className="muted">Đang tải...</p>;
  if (loadError) return <div className="form-error">{loadError}</div>;

  const p = property;
  const history = [...p.statusHistory].reverse();

  return (
    <>
      <div className="page-head">
        <div>
          <div className="code-line">
            <span className="code">{p.code}</span>
            <StatusStamp status={p.status} />
          </div>
          <h1 className="page-title">{p.title}</h1>
          <p className="page-lead">{p.address}, {p.district}</p>
        </div>
        {isManager && (
          <div className="head-actions">
            <Link className="btn btn-outline" to={`/properties/${p.id}/edit`}>Sửa</Link>
            <button className="btn btn-danger" onClick={onDelete} disabled={busy}>Xóa</button>
          </div>
        )}
      </div>

      {actionError && <div className="form-error" role="alert">{actionError}</div>}

      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel">
            <div className="panel-head">
              <h2 className="section-h">Ảnh minh họa</h2>
              {canChange && (
                <button className="btn btn-outline" onClick={() => fileInput.current.click()} disabled={busy}>
                  Thêm ảnh
                </button>
              )}
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              onChange={onUpload}
            />
            {p.images.length === 0 ? (
              <p className="empty-note">Chưa có ảnh. Hỗ trợ JPG, PNG, WEBP, tối đa 5MB mỗi ảnh.</p>
            ) : (
              <div className="gallery">
                {p.images.map((img) => (
                  <figure key={img.id} className="gallery-item">
                    <img src={assetUrl(img.url)} alt={img.name || p.title} loading="lazy" />
                    {isManager && (
                      <button
                        type="button"
                        className="gallery-remove"
                        onClick={() => onRemoveImage(img.id)}
                        aria-label="Xóa ảnh"
                      >
                        ×
                      </button>
                    )}
                  </figure>
                ))}
              </div>
            )}
          </section>

          <section className="panel">
            <h2 className="section-h">Thông tin</h2>
            <dl className="facts">
              <div>
                <dt>Loại hình</dt>
                <dd>{PROPERTY_TYPE_LABELS[p.type]}</dd>
              </div>
              <div>
                <dt>Diện tích</dt>
                <dd className="num">{formatArea(p.area)}</dd>
              </div>
              <div>
                <dt>Phòng ngủ</dt>
                <dd>{p.bedrooms}</dd>
              </div>
              <div>
                <dt>Hướng</dt>
                <dd>{p.direction || 'Chưa có'}</dd>
              </div>
              <div>
                <dt>Giá</dt>
                <dd className="num price">{formatPrice(p.price)}</dd>
              </div>
              <div>
                <dt>Vị trí lô</dt>
                <dd>{p.lot ? p.lot.label : 'Chưa đặt trên mặt bằng'}</dd>
              </div>
              <div>
                <dt>Môi giới phụ trách</dt>
                <dd>{p.agent ? p.agent.name : 'Chưa giao'}</dd>
              </div>
              <div className="is-wide">
                <dt>Ghi chú pháp lý</dt>
                <dd>{p.legalNote || 'Chưa ghi chú'}</dd>
              </div>
              <div className="is-wide">
                <dt>Mô tả</dt>
                <dd>{p.description || 'Chưa có mô tả'}</dd>
              </div>
            </dl>
          </section>
        </div>

        <div className="detail-side">
          <section className="panel">
            <h2 className="section-h">Trạng thái</h2>
            <div className="status-seg" role="group" aria-label="Đổi trạng thái">
              {Object.entries(STATUS_LABELS).map(([key, label]) => {
                const c = PLAN_COLORS[key];
                const current = p.status === key;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`seg-btn${current ? ' is-current' : ''}`}
                    style={{ '--seg': c.top, '--seg-edge': c.stroke, '--seg-text': c.text }}
                    disabled={!canChange || busy || current}
                    onClick={() => onChangeStatus(key)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            {!canChange && (
              <p className="muted">Chỉ quản lý hoặc môi giới phụ trách mới đổi được trạng thái.</p>
            )}
          </section>

          <section className="panel">
            <h2 className="section-h">Lịch sử thay đổi</h2>
            {history.length === 0 ? (
              <p className="empty-note">Chưa có thay đổi trạng thái.</p>
            ) : (
              <ol className="history">
                {history.map((h, i) => (
                  <li key={`${h.at}-${i}`}>
                    <div>
                      Đổi từ <strong>{STATUS_LABELS[h.from] || 'Mới tạo'}</strong> sang{' '}
                      <strong>{STATUS_LABELS[h.to]}</strong>
                    </div>
                    <div className="muted">{h.byName}, {formatDateTime(h.at)}</div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </>
  );
}