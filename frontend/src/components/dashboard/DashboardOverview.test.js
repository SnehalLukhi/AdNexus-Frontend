import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import DashboardFinanceKpis from './DashboardFinanceKpis';
import DashboardAlerts from './DashboardAlerts';

global.IS_REACT_ACT_ENVIRONMENT = true;
let root; let container;
beforeEach(() => { container = document.createElement('div'); document.body.appendChild(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });

const mount = async (el) => {
  root = createRoot(container);
  await act(async () => { root.render(el); });
};

describe('Dashboard overview', () => {
  test('shows exactly the four primary KPIs from existing data', async () => {
    await mount(
      <DashboardFinanceKpis
        summary={{ revenue: 1000, revenueChange: -12 }}
        currency="USD"
        roiSummary={{ totalCost: 400, profit: 600, roiPercent: 150 }}
        roiPrevSummary={{ totalCost: 400, profit: 500, roiPercent: 125 }}
      />
    );
    expect(container.querySelectorAll('.ax-kpi')).toHaveLength(4);
    const text = container.textContent;
    ['Total revenue', 'Ad spend', 'Net profit', 'ROI'].forEach((l) => expect(text).toContain(l));
    expect(text).not.toMatch(/impressions|ecpm|clicks|ctr/i);
  });

  test('spend/profit/roi show an em dash when ROI data is unavailable', async () => {
    await mount(<DashboardFinanceKpis summary={{ revenue: 5 }} roiUnavailable roiUnavailableReason="n/a" />);
    expect((container.textContent.match(/—/g) || []).length).toBeGreaterThanOrEqual(3);
  });

  test('alerts list renders items or an empty message', async () => {
    await mount(<DashboardAlerts items={[{ id: 'a', tone: 'down', text: 'Revenue -25% vs prior' }]} hasComparison />);
    expect(container.textContent).toContain('Revenue -25% vs prior');
    await act(async () => root.render(<DashboardAlerts items={[]} hasComparison />));
    expect(container.textContent).toContain('No significant changes');
  });
});
