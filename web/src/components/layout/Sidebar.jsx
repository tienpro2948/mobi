import { NavLink } from 'react-router-dom';
import Icon from '../common/Icon';
import { useAuth } from '../../context/AuthContext';
import { APP_NAME, NAV_ITEMS } from '../../utils/constants';

const ICON_BY_PATH = {
  '/': 'home',
  '/properties': 'building',
  '/customers': 'user',
  '/viewings': 'calendar',
  '/pipeline': 'funnel',
  '/feedback': 'message',
  '/reports': 'chart',
  '/users': 'team',
  '/android': 'download',
};

export default function Sidebar() {
  const { user } = useAuth();
  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="brand-mark" aria-hidden="true">MB</span>
        <div>
          <div className="brand-name">{APP_NAME}</div>
          <div className="brand-sub">Bất động sản bán</div>
        </div>
      </div>
      <nav className="sidebar-nav" aria-label="Menu chính">
        {items.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'}>
            <Icon name={ICON_BY_PATH[item.to]} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}