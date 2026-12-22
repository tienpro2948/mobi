import { useLayoutEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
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
  const { pathname } = useLocation();
  const navRef = useRef(null);
  const [pill, setPill] = useState(null);
  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  // Thanh chọn trượt tới mục đang mở
  useLayoutEffect(() => {
    const active = navRef.current && navRef.current.querySelector('a.active');
    if (active) setPill({ top: active.offsetTop, height: active.offsetHeight });
  }, [pathname, items.length]);

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="brand-mark" aria-hidden="true">MB</span>
        <div>
          <div className="brand-name">{APP_NAME}</div>
          <div className="brand-sub">Bất động sản bán</div>
        </div>
      </div>
      <nav className="sidebar-nav" ref={navRef} aria-label="Menu chính">
        {pill && (
          <span
            className="nav-pill"
            aria-hidden="true"
            style={{ transform: `translateY(${pill.top}px)`, height: pill.height }}
          />
        )}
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