import { STATUS_LABELS } from '../../utils/constants';
import { PLAN_COLORS } from '../../utils/planPalette';

export default function StatusLegend() {
  return (
    <ul className="legend">
      {Object.entries(STATUS_LABELS).map(([key, label]) => (
        <li key={key}>
          <span
            className="legend-swatch"
            style={{ background: PLAN_COLORS[key].top, borderColor: PLAN_COLORS[key].stroke }}
            aria-hidden="true"
          />
          {label}
        </li>
      ))}
    </ul>
  );
}