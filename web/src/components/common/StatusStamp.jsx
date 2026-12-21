import { STATUS_LABELS } from '../../utils/constants';
import { PLAN_COLORS } from '../../utils/planPalette';

export default function StatusStamp({ status }) {
  const c = PLAN_COLORS[status];
  return (
    <span
      className="stamp"
      style={{ color: c.text, background: c.top, borderColor: c.stroke }}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}