import React from 'react';
import { ROI_CURRENCIES, useRoiDisplayCurrency } from '../../utils/report/roiCurrency';

/** Shows every ROI amount in the chosen currency (converted with the latest FX rate); default = the account currency. */
export default function RoiCurrencySelect() {
  const { code, setCode, ready } = useRoiDisplayCurrency();
  return (
    <label className="ax-select-wrap" title="Show amounts in another currency (latest exchange rate)">
      <span className="ax-sr">Currency</span>
      <select className="ax-select" value={code} onChange={(e) => setCode(e.target.value)} aria-busy={Boolean(code && !ready)}>
        {ROI_CURRENCIES.map(([c, name]) => (
          <option key={c || 'default'} value={c}>{c ? `${c} · ${name}` : 'Account currency'}</option>
        ))}
      </select>
    </label>
  );
}
