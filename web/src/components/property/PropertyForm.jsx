import { useState } from 'react';
import { DIRECTIONS, LOT_OPTIONS, PROPERTY_TYPE_LABELS } from '../../utils/constants';
import { toBillions } from '../../utils/format';

const EMPTY = {
  code: '',
  title: '',
  type: 'nha_pho',
  district: '',
  address: '',
  area: '',
  bedrooms: '0',
  direction: '',
  price: '',
  lot: '',
  ridge: 'x',
  agent: '',
  legalNote: '',
  description: '',
};

function fromProperty(p) {
  return {
    code: p.code,
    title: p.title,
    type: p.type,
    district: p.district,
    address: p.address,
    area: String(p.area),
    bedrooms: String(p.bedrooms ?? 0),
    direction: p.direction || '',
    price: toBillions(p.price),
    lot: p.lot ? `${p.lot.col},${p.lot.row}` : '',
    ridge: p.ridge || 'x',
    agent: p.agent ? p.agent.id : '',
    legalNote: p.legalNote || '',
    description: p.description || '',
  };
}

function validate(v) {
  const errors = {};
  if (!/^[A-Za-z0-9-]{2,20}$/.test(v.code.trim())) {
    errors.code = 'Mã căn từ 2 đến 20 ký tự, gồm chữ, số hoặc dấu gạch ngang';
  }
  if (v.title.trim().length < 3) errors.title = 'Tên cần ít nhất 3 ký tự';
  if (!v.district.trim()) errors.district = 'Nhập khu vực';
  if (!v.address.trim()) errors.address = 'Nhập địa chỉ';
  if (!(Number(v.area) > 0)) errors.area = 'Diện tích phải lớn hơn 0';
  const beds = Number(v.bedrooms || 0);
  if (!Number.isInteger(beds) || beds < 0 || beds > 20) errors.bedrooms = 'Số phòng ngủ từ 0 đến 20';
  if (!(Number(v.price) > 0)) errors.price = 'Nhập giá lớn hơn 0';
  return errors;
}

function toPayload(v) {
  const lot = v.lot ? v.lot.split(',').map(Number) : null;
  return {
    code: v.code.trim().toUpperCase(),
    title: v.title.trim(),
    type: v.type,
    district: v.district.trim(),
    address: v.address.trim(),
    area: Number(v.area),
    bedrooms: Number(v.bedrooms || 0),
    direction: v.direction,
    price: Math.round(Number(v.price) * 1e9),
    lot: lot ? { col: lot[0], row: lot[1] } : null,
    ridge: v.ridge,
    agent: v.agent || null,
    legalNote: v.legalNote.trim(),
    description: v.description.trim(),
  };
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

export default function PropertyForm({
  initial,
  agents,
  takenLots,
  currentId,
  submitting,
  formError,
  serverErrors,
  onSubmit,
}) {
  const [values, setValues] = useState(() => (initial ? fromProperty(initial) : EMPTY));
  const [touched, setTouched] = useState({});
  const [attempted, setAttempted] = useState(false);

  const clientErrors = validate(values);

  const showError = (name) => {
    const clientMsg = attempted || touched[name] ? clientErrors[name] : '';
    return clientMsg || serverErrors[name] || '';
  };

  const bind = (name) => ({
    id: name,
    name,
    value: values[name],
    onChange: (e) => setValues((v) => ({ ...v, [name]: e.target.value })),
    onBlur: () => setTouched((t) => ({ ...t, [name]: true })),
    'aria-invalid': Boolean(showError(name)),
  });

  // Vị trí đã có căn khác thì khóa, riêng căn đang sửa vẫn chọn được
  const takenKeys = new Set(takenLots.filter((t) => t.propertyId !== currentId).map((t) => t.key));

  const handleSubmit = (e) => {
    e.preventDefault();
    setAttempted(true);
    if (Object.keys(clientErrors).length > 0) return;
    onSubmit(toPayload(values));
  };

  return (
    <form className="prop-form" onSubmit={handleSubmit} noValidate>
      {formError && <div className="form-error" role="alert">{formError}</div>}

      <div className="form-grid">
        <Field id="code" label="Mã căn" error={showError('code')} hint="Ví dụ BDS-009">
          <input className="form-input" {...bind('code')} />
        </Field>

        <Field id="title" label="Tên bất động sản" error={showError('title')} wide>
          <input className="form-input" {...bind('title')} />
        </Field>

        <Field id="type" label="Loại hình">
          <select className="form-input" {...bind('type')}>
            {Object.entries(PROPERTY_TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </Field>

        <Field id="district" label="Khu vực" error={showError('district')}>
          <input className="form-input" {...bind('district')} />
        </Field>

        <Field id="address" label="Địa chỉ" error={showError('address')} wide>
          <input className="form-input" {...bind('address')} />
        </Field>

        <Field id="area" label="Diện tích (m²)" error={showError('area')}>
          <input className="form-input" type="number" step="0.1" min="0" {...bind('area')} />
        </Field>

        <Field id="bedrooms" label="Số phòng ngủ" error={showError('bedrooms')}>
          <input className="form-input" type="number" step="1" min="0" max="20" {...bind('bedrooms')} />
        </Field>

        <Field id="direction" label="Hướng">
          <select className="form-input" {...bind('direction')}>
            <option value="">Chưa chọn</option>
            {DIRECTIONS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </Field>

        <Field id="price" label="Giá (tỷ đồng)" error={showError('price')} hint="Nhập 3,5 nghĩa là 3,5 tỷ">
          <input className="form-input" type="number" step="0.01" min="0" {...bind('price')} />
        </Field>

        <Field id="lot" label="Vị trí trên mặt bằng" error={showError('lot')} hint="Để trống nếu chưa đặt trên mặt bằng">
          <select className="form-input" {...bind('lot')}>
            <option value="">Chưa đặt</option>
            {LOT_OPTIONS.map((o) => {
              const key = `${o.col},${o.row}`;
              const taken = takenKeys.has(key);
              return (
                <option key={key} value={key} disabled={taken}>
                  {o.label}{taken ? ' (đã có căn)' : ''}
                </option>
              );
            })}
          </select>
        </Field>

        <Field id="ridge" label="Hướng nóc nhà trên mặt bằng" hint="Chỉ ảnh hưởng hình dáng nhà phố trên mặt bằng">
          <select className="form-input" {...bind('ridge')}>
            <option value="x">Chạy ngang</option>
            <option value="y">Chạy dọc</option>
          </select>
        </Field>

        <Field id="agent" label="Môi giới phụ trách">
          <select className="form-input" {...bind('agent')}>
            <option value="">Chưa giao</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </Field>

        <Field id="legalNote" label="Ghi chú pháp lý" wide>
          <textarea className="form-input form-textarea" rows={2} {...bind('legalNote')} />
        </Field>

        <Field id="description" label="Mô tả" wide>
          <textarea className="form-input form-textarea" rows={4} {...bind('description')} />
        </Field>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Đang lưu...' : 'Lưu bất động sản'}
        </button>
      </div>
    </form>
  );
}