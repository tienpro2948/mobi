import { STATUS_LABELS } from '../../utils/constants';

// Dấu trạng thái dùng cùng màu với lô trên mặt bằng
export default function StatusStamp({ status }) {
  return <span className={`stamp st-${status}`}>{STATUS_LABELS[status]}</span>;
}