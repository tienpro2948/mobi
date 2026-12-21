import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { customerApi } from '../../api/crm.api';
import { getErrorMessage } from '../../api/client';
import EmptyState from '../common/EmptyState';
import { PROPERTY_TYPE_LABELS } from '../../utils/constants';
import { formatPrice } from '../../utils/format';

export default function CustomerMatches({ customerId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    customerApi
      .matches(customerId)
      .then((res) => {
        if (active) setData(res.data.data);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [customerId]);

  if (error) return <div className="form-error">{error}</div>;
  if (!data) return <p className="muted">Đang tìm căn phù hợp...</p>;
  if (data.criteriaCount === 0) {
    return (
      <EmptyState>
        Khách chưa có tiêu chí tìm nhà. Thêm ngân sách, khu vực hoặc loại hình để có gợi ý.
      </EmptyState>
    );
  }
  if (data.matches.length === 0) {
    return <EmptyState>Chưa có căn đang bán nào khớp với nhu cầu của khách.</EmptyState>;
  }

  return (
    <ul className="match-list">
      {data.matches.map((m) => (
        <li key={m.property.id} className="match-item">
          <div className="match-head">
            <span className="code">{m.property.code}</span>
            <span className="match-score">{m.score}/{data.criteriaCount} tiêu chí</span>
          </div>
          <div className="prop-title">{m.property.title}</div>
          <div className="muted">
            {PROPERTY_TYPE_LABELS[m.property.type]}, {m.property.district}, {formatPrice(m.property.price)}
          </div>
          <div className="reasons">{m.reasons.join(', ')}</div>
          <Link className="link-btn" to={`/viewings?customer=${customerId}&property=${m.property.id}`}>
            Đặt lịch xem
          </Link>
        </li>
      ))}
    </ul>
  );
}