import { useEffect, useState } from 'react';

// Biểu đồ không đọc được biến CSS trực tiếp, nên đọc giá trị thật từ giao diện
function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name) => cs.getPropertyValue(name).trim();
  return {
    accent: v('--accent'),
    done: v('--st-available'),
    reserved: v('--st-reserved'),
    deposit: v('--st-deposit'),
    off: v('--st-sold'),
    danger: v('--danger'),
    grid: v('--border'),
    axis: v('--text-soft'),
  };
}

export default function useChartColors() {
  const [palette, setPalette] = useState(readPalette);

  useEffect(() => {
    const update = () => setPalette(readPalette());
    window.addEventListener('themechange', update);
    return () => window.removeEventListener('themechange', update);
  }, []);

  return palette;
}