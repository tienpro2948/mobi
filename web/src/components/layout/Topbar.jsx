import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../utils/constants';

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="topbar">
      <div />
      <div className="topbar-right">
        <span className="topbar-user">
          <strong>{user.name}</strong> · {ROLE_LABELS[user.role]}
        </span>
        <button className="btn btn-outline" onClick={handleLogout}>
          Đăng xuất
        </button>
      </div>
    </header>
  );
}