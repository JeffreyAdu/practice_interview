import type { ProjectLabourSummary } from '../../src/types';

const currencyFormatter = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount);
}

interface ProjectLabourTableProps {
  summary: ProjectLabourSummary;
}

export function ProjectLabourTable({ summary }: ProjectLabourTableProps) {
  const total = summary.lines.reduce((sum, line) => sum + line.hours, 0);

  return (
    <section className="project-labour">
      <h2>
        {summary.projectCode} labour costs
      </h2>

      {/* TODO: budget status */}

      <table>
        <thead>
          <tr>
            <th>Employee</th>
            <th>Hours</th>
            <th>Cost</th>
          </tr>
        </thead>
        <tbody>
          {summary.lines.map((line, index) => (
            <tr key={index}>
              <td>{line.employeeName}</td>
              <td>{line.hours.toFixed(1)}</td>
              <td>{formatCurrency(line.cost)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Total</td>
            <td>{summary.totalHours.toFixed(1)}</td>
            <td data-testid="total-cost">{formatCurrency(total)}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}
