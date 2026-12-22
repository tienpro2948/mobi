import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../common/Icon';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../utils/constants';
import { getTheme, toggleTheme } from '../../utils/theme';

const today = () =>
  new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

const initials = (name = '') => {
  const parts = name.trim().split(/\s+/);
  return (parts[parts.length - 1] || '?').charAt(0).toUpperCase();
};

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(getTheme);
  const isDark = theme === 'dark';

  const handleTheme = () => setTheme(toggleTheme());

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="topbar">
      <div className="topbar-date">{today()}</div>
      <div className="topbar-right">
        <button
          type="button"
          className="theme-btn"
          onClick={handleTheme}
          aria-label={isDark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
          title={isDark ? 'Chế độ sáng' : 'Chế độ tối'}
        >
          <Icon key={theme} name={isDark ? 'sun' : 'moon'} size={18} />
        </button>
        <div className="user-chip">
          <span className="avatar">{initials(user.name)}</span>
          <span className="user-meta">
            <strong>{user.name}</strong>
            <span>{ROLE_LABELS[user.role]}</span>
          </span>
        </div>
        <button type="button" className="btn btn-ghost" onClick={handleLogout}>
          Đăng xuất
        </button>
      </div>
    </header>
  );
}