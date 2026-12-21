import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { APP_NAME, NAV_ITEMS } from '../../utils/constants';

export default function Sidebar() {
  const { user } = useAuth();
  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">{APP_NAME}</div>
      <nav className="sidebar-nav" aria-label="Menu chính">
        {items.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'}>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}