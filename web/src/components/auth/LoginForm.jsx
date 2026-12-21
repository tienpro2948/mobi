import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import { parseIdentifier } from '../../utils/validators';
import AuthField from './AuthField';

export default function LoginForm({ onSwitch }) {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [idTouched, setIdTouched] = useState(false);
  const [pwTouched, setPwTouched] = useState(false);
  const [wrongPassword, setWrongPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const id = parseIdentifier(identifier);
  const idState = identifier ? (id.valid ? 'ok' : idTouched ? 'bad' : 'idle') : 'idle';

  const emptyPassword = pwTouched && !password;
  const pwState = success ? 'ok' : wrongPassword || emptyPassword ? 'bad' : 'idle';
  const pwHelp = success
    ? 'Đăng nhập thành công'
    : wrongPassword
      ? 'Mật khẩu chưa đúng'
      : emptyPassword
        ? 'Nhập mật khẩu'
        : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIdTouched(true);
    setPwTouched(true);
    setFormError('');
    setWrongPassword(false);

    if (!id.valid || !password) return;

    setSubmitting(true);
    try {
      await login(id.value, password);
      setSuccess(true);
    } catch (err) {
      setSubmitting(false);
      if (err.response?.status === 401) {
        setWrongPassword(true);
      } else {
        setFormError(getErrorMessage(err));
      }
    }
  };

  return (
    <form className="auth-form auth-wave" onSubmit={handleSubmit} noValidate>
      <h1>Đăng nhập</h1>
      <p className="auth-sub">Dùng email hoặc số điện thoại đã gắn với tài khoản.</p>

      {formError && <div className="auth-alert" role="alert">{formError}</div>}

      <AuthField
        id="identifier"
        label="Email hoặc số điện thoại"
        value={identifier}
        onChange={(e) => setIdentifier(e.target.value)}
        onBlur={() => setIdTouched(true)}
        state={idState}
        help={identifier ? id.message : 'Ví dụ: ten@gmail.com hoặc 0901 234 567'}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
      />

      <AuthField
        id="password"
        label="Mật khẩu"
        type={showPassword ? 'text' : 'password'}
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          setWrongPassword(false);
        }}
        onBlur={() => setPwTouched(true)}
        state={pwState}
        help={pwHelp}
        showToggle
        visible={showPassword}
        onToggle={() => setShowPassword((v) => !v)}
        autoComplete="current-password"
      />

      <button className="btn btn-block auth-submit" type="submit" disabled={submitting || success}>
        {success ? 'Đang vào trang chính...' : submitting ? 'Đang kiểm tra...' : 'Đăng nhập'}
      </button>

      <p className="auth-switch">
        Chưa có tài khoản?{' '}
        <button type="button" className="link-btn" onClick={onSwitch}>
          Đăng ký
        </button>
      </p>
    </form>
  );
}