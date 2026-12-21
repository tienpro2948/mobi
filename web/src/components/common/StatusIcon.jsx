export default function StatusIcon({ state = 'idle', size = 18 }) {
  return (
    <span
      className={`status-icon is-${state}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {state === 'ok' && (
        <svg viewBox="0 0 24 24">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
      {state === 'bad' && (
        <svg viewBox="0 0 24 24">
          <path d="M7 7l10 10M17 7L7 17" />
        </svg>
      )}
    </span>
  );
}