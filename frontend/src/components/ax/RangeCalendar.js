import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/* Dates are plain 'YYYY-MM-DD' strings throughout; month maths uses UTC so no timezone shifts creep in. */
const pad = (n) => String(n).padStart(2, '0');
const ymd = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const parse = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null;
};
const daysIn = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const firstDow = (y, m) => (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; // Monday first
const addMonths = ({ y, m }, n) => {
  const t = y * 12 + m + n;
  return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 };
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export function formatShort(s) {
  const p = parse(s);
  if (!p) return '';
  return `${p.d} ${MONTHS[p.m].slice(0, 3)}${p.y !== new Date().getFullYear() ? ` ${p.y}` : ''}`;
}

/**
 * Range calendar: first click sets the start, second click the end (swapped if earlier).
 * Shows `months` months side by side. Days outside [min, max] are disabled.
 */
export default function RangeCalendar({
  start, end, min, max, onChange, months = 2,
}) {
  const anchor = parse(end) || parse(max) || (() => {
    const t = new Date();
    return { y: t.getFullYear(), m: t.getMonth(), d: t.getDate() };
  })();
  const [view, setView] = useState(() => addMonths({ y: anchor.y, m: anchor.m }, -(months - 1)));
  const [hover, setHover] = useState(null);
  const picking = start && !end;

  const lo = picking && hover ? (hover < start ? hover : start) : start;
  const hi = picking && hover ? (hover < start ? start : hover) : end;

  const pick = (day) => {
    if (!start || end) {
      onChange(day, '');
      return;
    }
    if (day < start) onChange(day, start);
    else onChange(start, day);
  };

  const grids = useMemo(() => Array.from({ length: months }, (_, i) => {
    const mm = addMonths(view, i);
    const cells = [];
    for (let k = 0; k < firstDow(mm.y, mm.m); k += 1) cells.push(null);
    for (let d = 1; d <= daysIn(mm.y, mm.m); d += 1) cells.push(ymd(mm.y, mm.m, d));
    return { ...mm, cells };
  }), [view, months]);

  const maxView = parse(max);
  const minView = parse(min);
  const lastShown = addMonths(view, months - 1);
  const canNext = !maxView || lastShown.y * 12 + lastShown.m < maxView.y * 12 + maxView.m;
  const canPrev = !minView || view.y * 12 + view.m > minView.y * 12 + minView.m;

  return (
    <div className="ax-cal" onMouseLeave={() => setHover(null)}>
      <div className="ax-cal-nav">
        <button type="button" className="ax-iconbtn" onClick={() => setView((v) => addMonths(v, -1))} disabled={!canPrev} aria-label="Previous month">
          <ChevronLeft size={16} />
        </button>
        <button type="button" className="ax-iconbtn" onClick={() => setView((v) => addMonths(v, 1))} disabled={!canNext} aria-label="Next month">
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="ax-cal-months">
        {grids.map((g) => (
          <div className="ax-cal-month" key={`${g.y}-${g.m}`}>
            <div className="ax-cal-title">{MONTHS[g.m]} {g.y}</div>
            <div className="ax-cal-grid" role="grid" aria-label={`${MONTHS[g.m]} ${g.y}`}>
              {DOW.map((d) => <span key={d} className="ax-cal-dow">{d}</span>)}
              {g.cells.map((day, i) => {
                if (!day) return <span key={`e${i}`} />;
                const off = (min && day < min) || (max && day > max);
                const edge = day === lo || day === hi;
                const inside = lo && hi && day > lo && day < hi;
                const cls = ['ax-cal-day', edge && 'is-edge', inside && 'is-in', day === lo && 'is-lo', day === hi && 'is-hi'].filter(Boolean).join(' ');
                return (
                  <button
                    type="button"
                    key={day}
                    className={cls}
                    disabled={off}
                    aria-pressed={edge}
                    aria-label={day}
                    onClick={() => pick(day)}
                    onMouseEnter={() => setHover(day)}
                  >
                    {Number(day.slice(8))}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
