import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FinanceProvider } from '../src/context/FinanceContext';
import { ToastProvider } from '../src/components/ui/Toast';
import RoutineExpensePlanner from '../src/components/RoutineExpensePlanner';

const h = React.createElement;

function renderPlanner() {
  return render(
    h(
      FinanceProvider,
      null,
      h(ToastProvider, null, h(RoutineExpensePlanner))
    )
  );
}

describe('RoutineExpensePlanner', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders Times per Day and Times Per Month counters side by side without Per Month tab', () => {
    renderPlanner();

    expect(screen.queryByRole('button', { name: /^per month$/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /increase times per month/i })).toBeInTheDocument();

    // Add weekly expense with 2 times per day and 0 times per month
    fireEvent.change(screen.getByLabelText(/expense title/i), {
      target: { value: 'Morning Coffee' },
    });
    fireEvent.change(screen.getByLabelText(/cost per time/i), {
      target: { value: '50' },
    });
    fireEvent.change(screen.getByLabelText(/^times per day$/i), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }));

    expect(screen.getByText('Morning Coffee')).toBeInTheDocument();
    expect(screen.getByText('2× / Day')).toBeInTheDocument();

    // Add routine using Times Per Month multiple times (0 per day, 3 per month)
    fireEvent.change(screen.getByLabelText(/expense title/i), {
      target: { value: 'Car Wash' },
    });
    fireEvent.change(screen.getByLabelText(/cost per time/i), {
      target: { value: '150' },
    });
    fireEvent.change(screen.getByLabelText(/^times per day$/i), {
      target: { value: '0' },
    });
    fireEvent.change(screen.getByLabelText(/^times per month$/i), {
      target: { value: '3' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }));

    expect(screen.getByText('Car Wash')).toBeInTheDocument();
    expect(screen.getByText('3× / Month')).toBeInTheDocument();
    expect(screen.getByText('Saved Routine Expenses (2)')).toBeInTheDocument();
  });

  it('scopes expenses per month in the month dropdown', () => {
    renderPlanner();

    const monthSelect = screen.getByLabelText(/select month/i);
    fireEvent.change(monthSelect, { target: { value: '3' } }); // March

    fireEvent.change(screen.getByLabelText(/expense title/i), {
      target: { value: 'March Lunch' },
    });
    fireEvent.change(screen.getByLabelText(/cost per time/i), {
      target: { value: '120' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }));

    expect(screen.getByText('March Lunch')).toBeInTheDocument();
    expect(screen.getByText('Saved Routine Expenses (1)')).toBeInTheDocument();

    // Switch to April -> March expense is not listed
    fireEvent.change(monthSelect, { target: { value: '4' } });
    expect(screen.queryByText('March Lunch')).not.toBeInTheDocument();
    expect(screen.getByText('Saved Routine Expenses (0)')).toBeInTheDocument();

    // Switch back to March -> March expense is still there
    fireEvent.change(monthSelect, { target: { value: '3' } });
    expect(screen.getByText('March Lunch')).toBeInTheDocument();
  });

  it('loads a saved routine with both counters back into the form for editing', () => {
    renderPlanner();

    fireEvent.change(screen.getByLabelText(/expense title/i), {
      target: { value: 'Work Commute' },
    });
    fireEvent.change(screen.getByLabelText(/cost per time/i), {
      target: { value: '30' },
    });
    fireEvent.change(screen.getByLabelText(/^times per day$/i), {
      target: { value: '2' },
    });
    fireEvent.change(screen.getByLabelText(/^times per month$/i), {
      target: { value: '4' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }));

    // Click edit icon beside delete
    fireEvent.click(screen.getByRole('button', { name: /edit work commute/i }));

    expect(screen.getByText('Edit Routine Expense')).toBeInTheDocument();
    expect(screen.getByLabelText(/expense title/i)).toHaveValue('Work Commute');
    expect(screen.getByLabelText(/^times per day$/i)).toHaveValue(2);
    expect(screen.getByLabelText(/^times per month$/i)).toHaveValue(4);

    fireEvent.change(screen.getByLabelText(/expense title/i), {
      target: { value: 'Metro Ride' },
    });
    fireEvent.change(screen.getByLabelText(/^times per month$/i), {
      target: { value: '0' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(screen.queryByText('Work Commute')).not.toBeInTheDocument();
    expect(screen.getByText('Metro Ride')).toBeInTheDocument();
    expect(screen.queryByText('4× / Month')).not.toBeInTheDocument();
    expect(screen.getByText('Add Routine Expense')).toBeInTheDocument();
  });

  it('supports undoing a deleted routine expense', () => {
    renderPlanner();

    fireEvent.change(screen.getByLabelText(/expense title/i), {
      target: { value: 'Daily Snack' },
    });
    fireEvent.change(screen.getByLabelText(/cost per time/i), {
      target: { value: '25' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }));

    expect(screen.getByText('Daily Snack')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /delete daily snack/i }));
    expect(screen.queryByRole('heading', { name: 'Daily Snack' })).not.toBeInTheDocument();
    expect(screen.getByText('Saved Routine Expenses (0)')).toBeInTheDocument();

    // Verify notification toast appears with Undo button (same notification system as Add)
    expect(screen.getByText(/deleted routine expense: daily snack/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }));

    expect(screen.getByRole('heading', { name: 'Daily Snack' })).toBeInTheDocument();
    expect(screen.getByText('Saved Routine Expenses (1)')).toBeInTheDocument();
  });

  it('allows adding a routine expense across multiple selected months at once', () => {
    renderPlanner();

    const monthSelect = screen.getByLabelText(/select month/i);
    fireEvent.change(monthSelect, { target: { value: '1' } }); // Start on January

    // Toggle February and March in addition to January
    fireEvent.click(screen.getByRole('button', { name: 'Feb' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mar' }));
    expect(screen.getByText('3 months selected')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/expense title/i), {
      target: { value: 'Bus Pass' },
    });
    fireEvent.change(screen.getByLabelText(/cost per time/i), {
      target: { value: '15' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }));

    expect(screen.getByText(/added routine expense to 3 months/i)).toBeInTheDocument();
    expect(screen.getByText('Bus Pass')).toBeInTheDocument();

    // February & March also contain Bus Pass, while April remains empty
    fireEvent.change(monthSelect, { target: { value: '2' } });
    expect(screen.getByText('Bus Pass')).toBeInTheDocument();

    fireEvent.change(monthSelect, { target: { value: '3' } });
    expect(screen.getByText('Bus Pass')).toBeInTheDocument();

    fireEvent.change(monthSelect, { target: { value: '4' } });
    expect(screen.queryByText('Bus Pass')).not.toBeInTheDocument();
  });

  it('edits Every Upcoming Month when selected without altering earlier months', () => {
    renderPlanner();

    const monthSelect = screen.getByLabelText(/select month/i);
    fireEvent.change(monthSelect, { target: { value: '1' } }); // Start on January

    // Add across Jan, Feb, Mar
    fireEvent.click(screen.getByRole('button', { name: 'Feb' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mar' }));
    fireEvent.change(screen.getByLabelText(/expense title/i), {
      target: { value: 'Internet' },
    });
    fireEvent.change(screen.getByLabelText(/cost per time/i), {
      target: { value: '300' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }));

    // Go to February and edit for Every Upcoming Month
    fireEvent.change(monthSelect, { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: /edit internet/i }));
    fireEvent.click(screen.getByRole('button', { name: /every upcoming month/i }));
    fireEvent.change(screen.getByLabelText(/expense title/i), {
      target: { value: 'Fiber Internet' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    // Feb and Mar are updated, Jan remains "Internet"
    expect(screen.getByText('Fiber Internet')).toBeInTheDocument();

    fireEvent.change(monthSelect, { target: { value: '3' } });
    expect(screen.getByText('Fiber Internet')).toBeInTheDocument();

    fireEvent.change(monthSelect, { target: { value: '1' } });
    expect(screen.getByText('Internet')).toBeInTheDocument();
    expect(screen.queryByText('Fiber Internet')).not.toBeInTheDocument();
  });

  it('shows status badges and allows marking a routine as paid', () => {
    renderPlanner();

    fireEvent.change(screen.getByLabelText(/expense title/i), {
      target: { value: 'Gym' },
    });
    fireEvent.change(screen.getByLabelText(/cost per time/i), {
      target: { value: '200' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }));

    fireEvent.click(screen.getByRole('button', { name: /mark gym as paid/i }));
    expect(screen.getByRole('button', { name: /mark gym as unpaid/i })).toBeInTheDocument();
  });
});
