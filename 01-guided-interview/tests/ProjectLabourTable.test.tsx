import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProjectLabourTable, formatCurrency } from '../frontend/components/ProjectLabourTable';
import type { ProjectLabourSummary } from '../src/types';

const summary: ProjectLabourSummary = {
  projectId: 'P-100',
  projectCode: 'HWY7-BRIDGE',
  budget: 2000,
  totalHours: 23,
  totalCost: 1060,
  lines: [
    { employeeId: 'EMP-1001', employeeName: 'Amara Okafor', hours: 18, cost: 760 },
    { employeeId: 'EMP-1004', employeeName: 'Daniel Kowalski', hours: 5, cost: 300 },
  ],
};

describe('ProjectLabourTable', () => {
  it('renders one row per employee', () => {
    const html = renderToStaticMarkup(<ProjectLabourTable summary={summary} />);

    expect(html).toContain('Amara Okafor');
    expect(html).toContain('Daniel Kowalski');
    expect(html.match(/<tbody>.*<\/tbody>/s)?.[0].match(/<tr>/g)).toHaveLength(2);
  });

  it('shows the total labour cost in the footer', () => {
    const html = renderToStaticMarkup(<ProjectLabourTable summary={summary} />);

    expect(html).toContain(`<td data-testid="total-cost">${formatCurrency(1060)}</td>`);
  });

  it('warns when the project is over its labour budget', () => {
    const html = renderToStaticMarkup(
      <ProjectLabourTable summary={{ ...summary, budget: 1000 }} />,
    );

    expect(html).toMatch(/over budget/i);
  });

  it('does not warn when the project is within budget', () => {
    const html = renderToStaticMarkup(<ProjectLabourTable summary={summary} />);

    expect(html).not.toMatch(/over budget/i);
  });
});
