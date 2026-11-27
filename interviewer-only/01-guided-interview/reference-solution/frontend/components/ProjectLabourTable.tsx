import type { ProjectLabourSummary } from '../../src/types';

const currencyFormatter = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount);
}

interface ProjectLabourTableProps {
  summary: ProjectLabourSummary;
}

export function ProjectLabourTable({ summary }: ProjectLabourTableProps) {
  // FIX: the footer previously summed hours, not cost. The summary already carries the total.
  const total = summary.totalCost;
  const overBudgetBy = summary.totalCost - summary.budget;

  return (
    <section className="project-labour">
      <h2>
        {summary.projectCode} labour costs
      </h2>

      {overBudgetBy > 0 ? (
        <p role="alert" className="budget-warning">
          Over budget by {formatCurrency(overBudgetBy)}
        </p>
      ) : (
        <p className="budget-ok">{formatCurrency(summary.budget - summary.totalCost)} remaining</p>
      )}

      <table>
        <thead>
          <tr>
            <th>Employee</th>
            <th>Hours</th>
            <th>Cost</th>
          </tr>
        </thead>
        <tbody>
          {/* FIX: stable key instead of array index. */}
          {summary.lines.map((line) => (
            <tr key={line.employeeId}>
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
