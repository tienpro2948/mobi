import useCountUp from '../../hooks/useCountUp';

export default function Count({ value = 0, suffix = '' }) {
  const shown = useCountUp(Number(value) || 0);
  return (
    <>
      {shown}
      {suffix}
    </>
  );
}