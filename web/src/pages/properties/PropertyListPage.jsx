import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { propertyApi } from '../../api/property.api';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import StatusStamp from '../../components/common/StatusStamp';
import { PROPERTY_TYPE_LABELS, ROLES, STATUS_LABELS } from '../../utils/constants';
import { formatArea, formatPrice } from '../../utils/format';

const PAGE_SIZE = 10;

export default function PropertyListPage() {
  const { user } = useAuth();
  const isManager = user.role === ROLES.MANAGER;

  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Chờ người dùng gõ xong rồi mới tìm
  useEffect(() => {
    const timer = setTimeout(() => setSearch(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  // Đổi bộ lọc thì quay về trang đầu
  useEffect(() => {
    setPage(1);
  }, [search, status, type, sort]);

  useEffect(() => {
    let active = true;
    const params = { page, limit: PAGE_SIZE, sort };
    if (search) params.q = search;
    if (status) params.status = status;
    if (type) params.type = type;

    setLoading(true);
    setError('');
    propertyApi
      .list(params)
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
  }, [search, status, type, sort, page]);

  const totalPages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const noFilter = !search && !status && !type;
  const emptyText =
    isManager && noFilter
      ? 'Chưa có bất động sản nào. Bấm Thêm bất động sản để bắt đầu.'
      : 'Không có bất động sản nào khớp bộ lọc.';

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Bất động sản</h1>
          <p className="page-lead">
            {isManager ? 'Tất cả căn đang quản lý.' : 'Các căn được giao cho bạn.'}
          </p>
        </div>
        {isManager && (
          <Link className="btn" to="/properties/new">Thêm bất động sản</Link>
        )}
      </div>

      <div className="toolbar">
        <input
          className="form-input toolbar-search"
          placeholder="Tìm theo mã, tên, địa chỉ, khu vực"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Tìm bất động sản"
        />
        <select className="form-input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc theo trạng thái">
          <option value="">Mọi trạng thái</option>
          {Object.entries(STATUS_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <select className="form-input" value={type} onChange={(e) => setType(e.target.value)} aria-label="Lọc theo loại hình">
          <option value="">Mọi loại hình</option>
          {Object.entries(PROPERTY_TYPE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <select className="form-input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sắp xếp">
          <option value="newest">Mới cập nhật</option>
          <option value="price_asc">Giá thấp đến cao</option>
          <option value="price_desc">Giá cao đến thấp</option>
        </select>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}

      <div className="table-wrap">
        <table className="prop-table">
          <thead>
            <tr>
              <th>Mã căn</th>
              <th>Bất động sản</th>
              <th>Loại hình</th>
              <th>Khu vực</th>
              <th className="num-col">Diện tích</th>
              <th className="num-col">Giá</th>
              <th>Trạng thái</th>
              <th>Môi giới</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8} className="table-note">Đang tải...</td>
              </tr>
            )}
            {!loading && result.items.length === 0 && (
              <tr>
                <td colSpan={8} className="table-note">{emptyText}</td>
              </tr>
            )}
            {!loading &&
              result.items.map((p) => (
                <tr key={p.id}>
                  <td><span className="code">{p.code}</span></td>
                  <td>
                    <Link to={`/properties/${p.id}`} className="prop-title">{p.title}</Link>
                    <div className="muted">{p.address}</div>
                  </td>
                  <td>{PROPERTY_TYPE_LABELS[p.type]}</td>
                  <td>{p.district}</td>
                  <td className="num-col">{formatArea(p.area)}</td>
                  <td className="num-col">{formatPrice(p.price)}</td>
                  <td><StatusStamp status={p.status} /></td>
                  <td>{p.agent ? p.agent.name : <span className="muted">Chưa giao</span>}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <div className="page-nav">
        <button className="btn btn-outline" disabled={page <= 1} onClick={() => setPage((n) => n - 1)}>
          Trước
        </button>
        <span className="muted">Trang {page} / {totalPages}</span>
        <button className="btn btn-outline" disabled={page >= totalPages} onClick={() => setPage((n) => n + 1)}>
          Sau
        </button>
      </div>
    </>
  );
}