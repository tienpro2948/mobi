import { useEffect, useState } from 'react';
import { userApi } from '../../api/user.api';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { CreateAgentModal, ResetPasswordModal } from '../../components/users/UserModals';
import { ROLE_LABELS } from '../../utils/constants';
import { formatDate } from '../../utils/format';

export default function UserListPage() {
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [creating, setCreating] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    let active = true;
    const params = {};
    if (search) params.q = search;
    if (role) params.role = role;

    setLoading(true);
    setError('');
    userApi
      .list(params)
      .then((res) => {
        if (active) setItems(res.data.data.items);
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
  }, [search, role, reloadKey]);

  const replaceUser = (updated) =>
    setItems((list) => list.map((u) => (u.id === updated.id ? updated : u)));

  const toggleActive = async (u) => {
    const next = !u.active;
    if (!next && !window.confirm(`Khóa tài khoản ${u.name}? Người này sẽ không đăng nhập được.`)) return;

    setBusyId(u.id);
    setError('');
    setNotice('');
    try {
      const res = await userApi.update(u.id, { active: next });
      replaceUser(res.data.data.user);
      setNotice(next ? `Đã mở khóa ${u.name}.` : `Đã khóa ${u.name}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  const afterCreate = (created) => {
    setCreating(false);
    setNotice(`Đã thêm môi giới ${created.name}.`);
    setReloadKey((k) => k + 1);
  };

  const afterReset = (message) => {
    setResetTarget(null);
    setNotice(message);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Người dùng</h1>
          <p className="page-lead">Tạo tài khoản môi giới, khóa hoặc mở khóa và đặt lại mật khẩu.</p>
        </div>
        <button className="btn" onClick={() => setCreating(true)}>Thêm môi giới</button>
      </div>

      <div className="toolbar">
        <input
          className="form-input toolbar-search"
          placeholder="Tìm theo tên, email hoặc số điện thoại"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Tìm người dùng"
        />
        <select className="form-input" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Lọc theo vai trò">
          <option value="">Mọi vai trò</option>
          <option value="manager">Quản lý</option>
          <option value="agent">Môi giới</option>
        </select>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}
      {notice && <div className="notice-ok" role="status">{notice}</div>}

      <div className="table-wrap">
        <table className="prop-table">
          <thead>
            <tr>
              <th>Tên</th>
              <th>Đăng nhập bằng</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th>Ngày tạo</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="table-note">Đang tải...</td>
              </tr>
            )}
            {!loading && items.length === 0 && (
              <tr>
                <td colSpan={6} className="table-note">Không có tài khoản nào khớp.</td>
              </tr>
            )}
            {!loading &&
              items.map((u) => {
                const self = u.id === me.id;
                return (
                  <tr key={u.id}>
                    <td className="prop-title">
                      {u.name}
                      {self && <span className="muted"> (bạn)</span>}
                    </td>
                    <td className="num">{u.email || u.phone}</td>
                    <td>{ROLE_LABELS[u.role]}</td>
                    <td>
                      <span className={`chip ${u.active ? 'chip-done' : 'chip-cancelled'}`}>
                        {u.active ? 'Đang dùng' : 'Đã khóa'}
                      </span>
                    </td>
                    <td>{formatDate(u.createdAt)}</td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-outline small-btn" onClick={() => setResetTarget(u)}>
                          Đặt lại mật khẩu
                        </button>
                        <button
                          className={`btn small-btn${u.active ? ' btn-danger' : ''}`}
                          disabled={self || busyId === u.id}
                          title={self ? 'Không thể khóa tài khoản đang đăng nhập' : ''}
                          onClick={() => toggleActive(u)}
                        >
                          {u.active ? 'Khóa' : 'Mở khóa'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {creating && <CreateAgentModal onClose={() => setCreating(false)} onCreated={afterCreate} />}
      {resetTarget && (
        <ResetPasswordModal user={resetTarget} onClose={() => setResetTarget(null)} onDone={afterReset} />
      )}
    </>
  );
}