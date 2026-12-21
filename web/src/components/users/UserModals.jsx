import { useState } from 'react';
import Modal from '../common/Modal';
import StatusIcon from '../common/StatusIcon';
import { userApi } from '../../api/user.api';
import { getErrorMessage } from '../../api/client';
import { checkPassword, parseIdentifier } from '../../utils/validators';

function Field({ id, label, error, hint, children }) {
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

function PasswordRules({ password }) {
  return (
    <ul className="auth-rules">
      {checkPassword(password).map((r) => {
        const state = !password ? 'idle' : r.ok ? 'ok' : 'bad';
        return (
          <li key={r.id} className={`auth-rule is-${state}`}>
            <StatusIcon state={state} size={15} />
            {r.label}
          </li>
        );
      })}
    </ul>
  );
}

// Lỗi kiểm tra từng ô do máy chủ trả về
function fieldDetails(err) {
  const d = err.response?.data?.details;
  return d && typeof d === 'object' && !Array.isArray(d) ? d : null;
}

export function CreateAgentModal({ onClose, onCreated }) {
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    const id = parseIdentifier(identifier);
    if (!identifier.trim()) found.identifier = 'Nhập email hoặc số điện thoại';
    else if (!id.valid) found.identifier = id.message;
    if (name.trim().length < 2) found.name = 'Tên cần ít nhất 2 ký tự';
    if (!checkPassword(password).every((r) => r.ok)) found.password = 'Mật khẩu chưa đủ điều kiện';
    if (confirm !== password) found.confirm = 'Mật khẩu nhập lại chưa khớp';

    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const res = await userApi.create({ identifier: identifier.trim(), name: name.trim(), password });
      onCreated(res.data.data.user);
    } catch (err) {
      setErrors(fieldDetails(err) || {});
      setFormError(getErrorMessage(err));
      setSaving(false);
    }
  };

  const footer = (
    <>
      <button type="button" className="btn btn-outline" onClick={onClose}>Hủy</button>
      <button type="submit" form="create-agent-form" className="btn" disabled={saving}>
        {saving ? 'Đang tạo...' : 'Tạo tài khoản'}
      </button>
    </>
  );

  return (
    <Modal title="Thêm môi giới" onClose={onClose} footer={footer}>
      <form id="create-agent-form" className="stack-form" onSubmit={submit} noValidate>
        {formError && <div className="form-error" role="alert">{formError}</div>}

        <Field id="ca-id" label="Email hoặc số điện thoại" error={errors.identifier} hint="Môi giới đăng nhập bằng giá trị này">
          <input id="ca-id" className="form-input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoCapitalize="none" />
        </Field>

        <Field id="ca-name" label="Tên hiển thị" error={errors.name}>
          <input id="ca-name" className="form-input" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>

        <Field id="ca-pw" label="Mật khẩu ban đầu" error={errors.password}>
          <input id="ca-pw" className="form-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </Field>
        <PasswordRules password={password} />

        <Field id="ca-confirm" label="Nhập lại mật khẩu" error={errors.confirm}>
          <input id="ca-confirm" className="form-input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </Field>
      </form>
    </Modal>
  );
}

export function ResetPasswordModal({ user, onClose, onDone }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!checkPassword(password).every((r) => r.ok)) found.password = 'Mật khẩu chưa đủ điều kiện';
    if (confirm !== password) found.confirm = 'Mật khẩu nhập lại chưa khớp';

    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const res = await userApi.resetPassword(user.id, password);
      onDone(res.data.message);
    } catch (err) {
      setErrors(fieldDetails(err) || {});
      setFormError(getErrorMessage(err));
      setSaving(false);
    }
  };

  const footer = (
    <>
      <button type="button" className="btn btn-outline" onClick={onClose}>Hủy</button>
      <button type="submit" form="reset-form" className="btn" disabled={saving}>
        {saving ? 'Đang lưu...' : 'Đặt lại mật khẩu'}
      </button>
    </>
  );

  return (
    <Modal title={`Đặt lại mật khẩu: ${user.name}`} onClose={onClose} footer={footer}>
      <form id="reset-form" className="stack-form" onSubmit={submit} noValidate>
        {formError && <div className="form-error" role="alert">{formError}</div>}
        <p className="muted">Từ lần đăng nhập sau, người dùng dùng mật khẩu mới.</p>

        <Field id="rp-pw" label="Mật khẩu mới" error={errors.password}>
          <input id="rp-pw" className="form-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </Field>
        <PasswordRules password={password} />

        <Field id="rp-confirm" label="Nhập lại mật khẩu" error={errors.confirm}>
          <input id="rp-confirm" className="form-input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </Field>
      </form>
    </Modal>
  );
}