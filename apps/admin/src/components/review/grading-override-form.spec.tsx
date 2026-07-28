import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { GradingOverrideForm } from './grading-override-form';

describe('GradingOverrideForm', () => {
  it('shows the AI-suggested grade and confidence', () => {
    render(
      <GradingOverrideForm
        aiSuggestedGrade="GRADE_B"
        aiConfidence={0.82}
        onApprove={jest.fn()}
        onOverride={jest.fn()}
      />,
    );

    expect(screen.getByText('GRADE_B', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText('(82% confidence)')).toBeInTheDocument();
  });

  it('calls onApprove when no override grade has been selected', async () => {
    const user = userEvent.setup();
    const onApprove = jest.fn();

    render(
      <GradingOverrideForm
        aiSuggestedGrade="GRADE_A"
        aiConfidence={0.95}
        onApprove={onApprove}
        onOverride={jest.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /approve ai grade/i }));

    expect(onApprove).toHaveBeenCalledTimes(1);
  });

  it('requires a reason before enabling the override submit button', async () => {
    const user = userEvent.setup();

    render(
      <GradingOverrideForm
        aiSuggestedGrade="GRADE_A"
        aiConfidence={0.9}
        onApprove={jest.fn()}
        onOverride={jest.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'GRADE_D' }));

    const submitButton = screen.getByRole('button', { name: /submit override/i });
    expect(submitButton).toBeDisabled();

    await user.type(screen.getByPlaceholderText('Reason for override'), 'Visible crack on screen');
    expect(submitButton).toBeEnabled();
  });

  it('calls onOverride with the selected grade and typed reason', async () => {
    const user = userEvent.setup();
    const onOverride = jest.fn();

    render(
      <GradingOverrideForm
        aiSuggestedGrade="GRADE_A"
        aiConfidence={0.9}
        onApprove={jest.fn()}
        onOverride={onOverride}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'GRADE_C' }));
    await user.type(screen.getByPlaceholderText('Reason for override'), 'Paint wear on housing');
    await user.click(screen.getByRole('button', { name: /submit override/i }));

    expect(onOverride).toHaveBeenCalledWith('GRADE_C', 'Paint wear on housing');
  });

  it('deselecting the chosen grade reverts back to the approve action', async () => {
    const user = userEvent.setup();

    render(
      <GradingOverrideForm
        aiSuggestedGrade="GRADE_A"
        aiConfidence={0.9}
        onApprove={jest.fn()}
        onOverride={jest.fn()}
      />,
    );

    const gradeChip = screen.getByRole('button', { name: 'GRADE_B' });
    await user.click(gradeChip);
    expect(screen.getByRole('button', { name: /submit override/i })).toBeInTheDocument();

    await user.click(gradeChip);
    expect(screen.getByRole('button', { name: /approve ai grade/i })).toBeInTheDocument();
  });
});
