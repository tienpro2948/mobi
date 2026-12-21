import StatusIcon from '../common/StatusIcon';

export default function AuthField({
  id,
  label,
  state = 'idle',
  help,
  showToggle = false,
  visible = false,
  onToggle,
  ...inputProps
}) {
  return (
    <div className="auth-field">
      <div className="auth-label-row">
        <label htmlFor={id}>{label}</label>
        {showToggle && (
          <button type="button" className="link-btn small" onClick={onToggle}>
            {visible ? 'Ẩn' : 'Hiện'}
          </button>
        )}
      </div>
      <div className="auth-control">
        <input
          id={id}
          className={`auth-input is-${state}`}
          aria-invalid={state === 'bad'}
          {...inputProps}
        />
        {state !== 'idle' && <StatusIcon state={state} />}
      </div>
      {help && <p className={`auth-help is-${state}`}>{help}</p>}
    </div>
  );
}