import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { customerApi } from '../../api/crm.api';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import { PROPERTY_TYPE_LABELS, ROLES } from '../../utils/constants';
import { formatBudget, formatDate } from '../../utils/format';

const PAGE_SIZE = 10;

export default function CustomerListPage() {
  const { user } = useAuth();
  const isManager = user.role === ROLES.MANAGER;

  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setSearch(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    setPage(1);
  }, [search, type, sort]);

  useEffect(() => {
    let active = true;
    const params = { page, limit: PAGE_SIZE, sort };
    if (search) params.q = search;
    if (type) params.type = type;

    setLoading(true);
    setError('');
    customerApi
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
  }, [search, type, sort, page]);

  const totalPages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const noFilter = !search && !type;
  const emptyText =
    noFilter ? 'Chưa có khách hàng nào. Bấm Thêm khách để bắt đầu.' : 'Không có khách nào khớp bộ lọc.';

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Khách hàng</h1>
          <p className="page-lead">
            {isManager ? 'Hồ sơ nhu cầu của toàn đội.' : 'Hồ sơ nhu cầu của các khách bạn phụ trách.'}
          </p>
        </div>
        <Link className="btn" to="/customers/new">Thêm khách</Link>
      </div>

      <div className="toolbar">
        <input
          className="form-input toolbar-search"
          placeholder="Tìm theo tên hoặc số điện thoại"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Tìm khách hàng"
        />
        <select className="form-input" value={type} onChange={(e) => setType(e.target.value)} aria-label="Lọc theo loại hình">
          <option value="">Mọi loại hình</option>
          {Object.entries(PROPERTY_TYPE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <select className="form-input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sắp xếp">
          <option value="newest">Mới cập nhật</option>
          <option value="name">Theo tên</option>
          <option value="budget_desc">Ngân sách cao nhất</option>
        </select>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}

      <div className="table-wrap">
        <table className="prop-table">
          <thead>
            <tr>
              <th>Khách hàng</th>
              <th>Ngân sách</th>
              <th>Khu vực</th>
              <th>Loại hình</th>
              <th>Môi giới</th>
              <th>Liên hệ gần nhất</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="table-note">Đang tải...</td>
              </tr>
            )}
            {!loading && result.items.length === 0 && (
              <tr>
                <td colSpan={6} className="table-note">{emptyText}</td>
              </tr>
            )}
            {!loading &&
              result.items.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link to={`/customers/${c.id}`} className="prop-title">{c.name}</Link>
                    <div className="muted num">{c.phone}</div>
                  </td>
                  <td>{formatBudget(c.budgetMin, c.budgetMax)}</td>
                  <td>{c.districts.length ? c.districts.join(', ') : <span className="muted">Chưa có</span>}</td>
                  <td>{c.types.length ? c.types.map((t) => PROPERTY_TYPE_LABELS[t]).join(', ') : <span className="muted">Chưa có</span>}</td>
                  <td>{c.agent ? c.agent.name : <span className="muted">Chưa giao</span>}</td>
                  <td>{c.lastContactAt ? formatDate(c.lastContactAt) : <span className="muted">Chưa liên hệ</span>}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </>
  );
}