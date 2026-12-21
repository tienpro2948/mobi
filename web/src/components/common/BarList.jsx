// Biểu đồ thanh ngang đơn giản, không cần thư viện
export default function BarList({ items }) {
  const top = Math.max(1, ...items.map((i) => i.value));

  return (
    <ul className="bar-list">
      {items.map((item) => (
        <li key={item.key}>
          <span className="bar-label">{item.label}</span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${(item.value / top) * 100}%` }} />
          </span>
          <span className="bar-value num">{item.value}</span>
        </li>
      ))}
    </ul>
  );
}