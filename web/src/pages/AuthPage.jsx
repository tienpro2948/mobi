import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SitePlan from '../components/plan/SitePlan';
import LoginForm from '../components/auth/LoginForm';
import RegisterForm from '../components/auth/RegisterForm';
import '../styles/auth.css';

const SWITCH_MS = 380;
const ENTER_DELAY_MS = 700;

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const mode = location.pathname === '/register' ? 'register' : 'login';

  const [dir, setDir] = useState(1);
  const [leaving, setLeaving] = useState(false);
  const [swing, setSwing] = useState(0);
  const cameraRef = useRef(null);
  const timerRef = useRef(null);

  // Đăng nhập hoặc đăng ký xong thì chờ một nhịp để thấy dấu xanh, rồi vào trang chính
  useEffect(() => {
    if (!user) return undefined;
    const timer = setTimeout(() => {
      navigate(location.state?.from?.pathname || '/', { replace: true });
    }, ENTER_DELAY_MS);
    return () => clearTimeout(timer);
  }, [user, navigate, location.state]);

  // Mặt bằng nghiêng theo chiều chuyển cảnh rồi trở lại thẳng
  useEffect(() => {
    if (!swing || !cameraRef.current || prefersReducedMotion()) return;
    const turn = dir > 0 ? -22 : 22;
    const shift = dir > 0 ? -24 : 24;
    cameraRef.current.animate(
      [
        { transform: 'rotateY(0deg) translateX(0px) scale(1)' },
        { transform: `rotateY(${turn}deg) translateX(${shift}px) scale(0.96)`, offset: 0.45 },
        { transform: 'rotateY(0deg) translateX(0px) scale(1)' },
      ],
      { duration: 900, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
    );
  }, [swing, dir]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const switchTo = (target) => {
    if (leaving || target === mode) return;
    setDir(target === 'register' ? 1 : -1);
    setSwing((n) => n + 1);
    setLeaving(true);
    timerRef.current = setTimeout(() => {
      navigate(target === 'register' ? '/register' : '/login');
      setLeaving(false);
    }, SWITCH_MS);
  };

  return (
    <div className="auth-page">
      <section className="auth-plan">
        <div className="plan-camera" ref={cameraRef}>
          <div className="plan-float">
            <SitePlan animated variant="dusk" title="Mặt bằng minh họa các lô đất" />
          </div>
        </div>
        <p key={mode} className="auth-tagline">
          {mode === 'login'
            ? 'Theo dõi lô đất, khách hàng và lịch xem nhà ở một nơi.'
            : 'Tạo tài khoản để bắt đầu theo dõi lô đất và khách hàng của mình.'}
        </p>
        <p className="auth-hint">Kéo ngang để xoay mặt bằng.</p>
      </section>

      <section className="auth-form-wrap" style={{ '--dir': dir }}>
        <div key={mode} className={`auth-form-panel ${leaving ? 'is-leaving' : 'is-entering'}`}>
          {mode === 'login' ? (
            <LoginForm onSwitch={() => switchTo('register')} />
          ) : (
            <RegisterForm onSwitch={() => switchTo('login')} />
          )}
        </div>
      </section>
    </div>
  );
}