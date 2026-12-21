import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import { checkPassword, parseIdentifier } from '../../utils/validators';
import AuthField from './AuthField';
import StatusIcon from '../common/StatusIcon';

// Ô đúng hiện xanh ngay. Ô sai chỉ hiện đỏ sau khi rời ô, để không đỏ liên tục lúc đang gõ
function fieldState(value, ok, touched) {
  if (!value) return 'idle';
  if (ok) return 'ok';
  return touched ? 'bad' : 'idle';
}

export default function RegisterForm({ onSwitch }) {
  const { register } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ id: false, name: false, pw: false, confirm: false });
  const [idTaken, setIdTaken] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const id = parseIdentifier(identifier);
  const rules = checkPassword(password);
  const rulesOk = rules.every((r) => r.ok);
  const nameOk = name.trim().length >= 2;
  const confirmOk = confirm.length > 0 && confirm === password;
  const allOk = id.valid && nameOk && rulesOk && confirmOk && !idTaken;

  const idState = idTaken ? 'bad' : fieldState(identifier, id.valid, touched.id);
  const nameState = fieldState(name, nameOk, touched.name);
  const pwState = fieldState(password, rulesOk, touched.pw);
  const confirmState = fieldState(confirm, confirmOk, touched.confirm);

  const idHelp = idTaken
    ? 'Email hoặc số điện thoại này đã có tài khoản'
    : identifier
      ? id.message
      : 'Dùng để đăng nhập, có thể là email hoặc số điện thoại';
  const confirmHelp = !confirm
    ? ''
    : confirmOk
      ? 'Khớp với mật khẩu'
      : touched.confirm
        ? 'Chưa khớp với mật khẩu'
        : '';

  const touch = (key) => setTouched((t) => ({ ...t, [key]: true }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ id: true, name: true, pw: true, confirm: true });
    setFormError('');

    if (!allOk) {
      setFormError('Kiểm tra lại các ô còn màu đỏ hoặc chưa đủ điều kiện.');
      return;
    }

    setSubmitting(true);
    try {
      await register({ identifier: id.value, name: name.trim(), password });
      setSuccess(true);
    } catch (err) {
      setSubmitting(false);
      if (err.response?.status === 409) {
        setIdTaken(true);
      } else {
        setFormError(getErrorMessage(err));
      }
    }
  };

  return (
    <form className="auth-form auth-wave" onSubmit={handleSubmit} noValidate>
      <h1>Tạo tài khoản</h1>
      <p className="auth-sub">Chỉ cần email hoặc số điện thoại, tên và mật khẩu.</p>

      {formError && <div className="auth-alert" role="alert">{formError}</div>}

      <AuthField
        id="reg-identifier"
        label="Email hoặc số điện thoại"
        value={identifier}
        onChange={(e) => {
          setIdentifier(e.target.value);
          setIdTaken(false);
        }}
        onBlur={() => touch('id')}
        state={idState}
        help={idHelp}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
      />

      <AuthField
        id="reg-name"
        label="Tên hiển thị"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => touch('name')}
        state={nameState}
        help="Tên hiển thị trên hệ thống, ít nhất 2 ký tự"
        autoComplete="name"
      />

      <AuthField
        id="reg-password"
        label="Mật khẩu"
        type={showPassword ? 'text' : 'password'}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onBlur={() => touch('pw')}
        state={pwState}
        showToggle
        visible={showPassword}
        onToggle={() => setShowPassword((v) => !v)}
        autoComplete="new-password"
      />

      <ul className="auth-rules" aria-label="Yêu cầu mật khẩu">
        {rules.map((r) => {
          const s = !password ? 'idle' : r.ok ? 'ok' : touched.pw ? 'bad' : 'idle';
          return (
            <li key={r.id} className={`auth-rule is-${s}`}>
              <StatusIcon state={s} size={15} />
              {r.label}
            </li>
          );
        })}
      </ul>

      <AuthField
        id="reg-confirm"
        label="Nhập lại mật khẩu"
        type={showPassword ? 'text' : 'password'}
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        onBlur={() => touch('confirm')}
        state={confirmState}
        help={confirmHelp}
        autoComplete="new-password"
      />

      <button className="btn btn-block auth-submit" type="submit" disabled={submitting || success}>
        {success ? 'Đang vào trang chính...' : submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
      </button>

      <p className="auth-switch">
        Đã có tài khoản?{' '}
        <button type="button" className="link-btn" onClick={onSwitch}>
          Đăng nhập
        </button>
      </p>
    </form>
  );
}