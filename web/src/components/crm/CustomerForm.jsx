import { useState } from 'react';
import { PROPERTY_TYPE_LABELS } from '../../utils/constants';
import { billionsToVnd, toBillions } from '../../utils/format';

const EMPTY = {
  name: '',
  phone: '',
  email: '',
  budgetMin: '',
  budgetMax: '',
  districts: '',
  types: [],
  bedrooms: '0',
  note: '',
  agent: '',
};

function fromCustomer(c) {
  return {
    name: c.name,
    phone: c.phone,
    email: c.email || '',
    budgetMin: toBillions(c.budgetMin),
    budgetMax: toBillions(c.budgetMax),
    districts: (c.districts || []).join(', '),
    types: c.types || [],
    bedrooms: String(c.bedrooms || 0),
    note: c.note || '',
    agent: c.agent ? c.agent.id : '',
  };
}

function validate(v, isManager) {
  const errors = {};
  if (v.name.trim().length < 2) errors.name = 'Tên cần ít nhất 2 ký tự';

  const digits = v.phone.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 11) errors.phone = 'Số điện thoại cần đủ 10 số';

  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) {
    errors.email = 'Email chưa đúng';
  }

  const min = Number(v.budgetMin || 0);
  const max = Number(v.budgetMax || 0);
  if (min < 0 || max < 0) errors.budgetMin = 'Ngân sách không được âm';
  if (min > 0 && max > 0 && min > max) errors.budgetMax = 'Mức tối đa phải lớn hơn mức tối thiểu';

  const beds = Number(v.bedrooms || 0);
  if (!Number.isInteger(beds) || beds < 0 || beds > 20) errors.bedrooms = 'Số phòng ngủ từ 0 đến 20';

  if (isManager && !v.agent) errors.agent = 'Chọn môi giới phụ trách';
  return errors;
}

function Field({ id, label, error, hint, wide, children }) {
  return (
    <div className={`form-field${wide ? ' is-wide' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

export default function CustomerForm({
  initial,
  agents,
  isManager,
  submitting,
  formError,
  serverErrors,
  onSubmit,
}) {
  const [values, setValues] = useState(() => (initial ? fromCustomer(initial) : EMPTY));
  const [touched, setTouched] = useState({});
  const [attempted, setAttempted] = useState(false);

  const clientErrors = validate(values, isManager);
  const showError = (name) =>
    (attempted || touched[name] ? clientErrors[name] : '') || serverErrors[name] || '';

  const set = (name, value) => setValues((v) => ({ ...v, [name]: value }));

  const bind = (name) => ({
    id: name,
    name,
    value: values[name],
    onChange: (e) => set(name, e.target.value),
    onBlur: () => setTouched((t) => ({ ...t, [name]: true })),
    'aria-invalid': Boolean(showError(name)),
  });

  const toggleType = (type) =>
    set(
      'types',
      values.types.includes(type) ? values.types.filter((t) => t !== type) : [...values.types, type]
    );

  const handleSubmit = (e) => {
    e.preventDefault();
    setAttempted(true);
    if (Object.keys(clientErrors).length > 0) return;

    onSubmit({
      name: values.name.trim(),
      phone: values.phone.trim(),
      email: values.email.trim(),
      budgetMin: billionsToVnd(values.budgetMin),
      budgetMax: billionsToVnd(values.budgetMax),
      districts: values.districts.split(',').map((s) => s.trim()).filter(Boolean),
      types: values.types,
      bedrooms: Number(values.bedrooms || 0),
      note: values.note.trim(),
      ...(isManager ? { agent: values.agent } : {}),
    });
  };

  return (
    <form className="prop-form" onSubmit={handleSubmit} noValidate>
      {formError && <div className="form-error" role="alert">{formError}</div>}

      <div className="form-grid">
        <Field id="name" label="Họ tên" error={showError('name')}>
          <input className="form-input" {...bind('name')} />
        </Field>

        <Field id="phone" label="Số điện thoại" error={showError('phone')} hint="Dùng để tránh tạo trùng khách">
          <input className="form-input" inputMode="tel" {...bind('phone')} />
        </Field>

        <Field id="email" label="Email" error={showError('email')}>
          <input className="form-input" type="email" {...bind('email')} />
        </Field>

        <Field id="bedrooms" label="Ít nhất bao nhiêu phòng ngủ" error={showError('bedrooms')} hint="0 nghĩa là không yêu cầu">
          <input className="form-input" type="number" min="0" max="20" step="1" {...bind('bedrooms')} />
        </Field>

        <Field id="budgetMin" label="Ngân sách từ (tỷ đồng)" error={showError('budgetMin')}>
          <input className="form-input" type="number" min="0" step="0.1" {...bind('budgetMin')} />
        </Field>

        <Field id="budgetMax" label="Ngân sách đến (tỷ đồng)" error={showError('budgetMax')}>
          <input className="form-input" type="number" min="0" step="0.1" {...bind('budgetMax')} />
        </Field>

        <Field id="districts" label="Khu vực mong muốn" wide hint="Ngăn cách bằng dấu phẩy, ví dụ: Khu đông, Khu trung tâm">
          <input className="form-input" {...bind('districts')} />
        </Field>

        <fieldset className="form-field is-wide check-fieldset">
          <legend>Loại hình quan tâm</legend>
          <div className="check-row">
            {Object.entries(PROPERTY_TYPE_LABELS).map(([key, label]) => (
              <label key={key} className={`check-pill${values.types.includes(key) ? ' is-on' : ''}`}>
                <input type="checkbox" checked={values.types.includes(key)} onChange={() => toggleType(key)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        {isManager && (
          <Field id="agent" label="Môi giới phụ trách" error={showError('agent')}>
            <select className="form-input" {...bind('agent')}>
              <option value="">Chọn môi giới</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </Field>
        )}

        <Field id="note" label="Ghi chú" wide>
          <textarea className="form-input form-textarea" rows={3} {...bind('note')} />
        </Field>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Đang lưu...' : 'Lưu khách hàng'}
        </button>
      </div>
    </form>
  );
}