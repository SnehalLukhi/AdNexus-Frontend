import { useEffect, useState } from 'react';
import { isDarkTheme } from '../../utils/theme';

/** Re-renders when html[data-theme] flips, so SVG chart colours (which can't use CSS vars reliably) follow the theme. */
export default function useDashTheme() {
  const [dark, setDark] = useState(() => isDarkTheme());
  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return undefined;
    const sync = () => setDark(isDarkTheme());
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

/** Chart palette from the design tokens (hex because recharts writes SVG attributes). */
export function dashChartColors(dark) {
  return dark
    ? { revenue: '#818CF8', spend: '#64748B', grid: '#1F2530', axis: '#7C8596', cursor: '#323A48' }
    : { revenue: '#2563EB', spend: '#94A3B8', grid: '#EEF0F3', axis: '#64748B', cursor: '#D1D5DB' };
}
