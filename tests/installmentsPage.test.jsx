import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FinanceProvider } from '../src/context/FinanceContext';
import { ToastProvider } from '../src/components/ui/Toast';
import InstallmentsPage from '../src/pages/InstallmentsPage';

const h = React.createElement;

function renderInstallments() {
  return render(
    h(
      FinanceProvider,
      null,
      h(ToastProvider, null, h(InstallmentsPage))
    )
  );
}

describe('InstallmentsPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('allows selecting multiple alerts when adding an installment', () => {
    renderInstallments();

    fireEvent.change(screen.getByPlaceholderText(/e\.g\. car loan/i), {
      target: { value: 'Car Loan' },
    });
    fireEvent.change(screen.getByPlaceholderText('0.00'), {
      target: { value: '2500' },
    });
    const dateInput = document.querySelector('input[type="date"]');
    fireEvent.change(dateInput, { target: { value: '2026-12-25' } });

    // Default has "1 week" selected; also select "1 day"
    fireEvent.click(screen.getByRole('button', { name: '1 day' }));
    expect(screen.getByText('2 selected')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add installment/i }));

    expect(screen.getByRole('heading', { name: 'Car Loan' })).toBeInTheDocument();
    expect(screen.getByText(/alert: 1 week, 1 day before/i)).toBeInTheDocument();
  });

  it('shows a notification with Mark Unpaid after marking an installment paid', () => {
    renderInstallments();

    fireEvent.change(screen.getByPlaceholderText(/e\.g\. car loan/i), {
      target: { value: 'Phone Plan' },
    });
    fireEvent.change(screen.getByPlaceholderText('0.00'), {
      target: { value: '800' },
    });
    const dateInput = document.querySelector('input[type="date"]');
    fireEvent.change(dateInput, { target: { value: '2026-12-28' } });
    fireEvent.click(screen.getByRole('button', { name: /add installment/i }));

    fireEvent.click(screen.getByRole('button', { name: /^mark as paid$/i }));

    expect(screen.getByText(/marked "phone plan" as paid/i)).toBeInTheDocument();
    expect(screen.getByText(/paid \(1\)/i)).toBeInTheDocument();

    // Verify expense transaction was logged to decrement from salary/balance
    const storedAfterPaid = JSON.parse(window.localStorage.getItem('smartspend:v2'));
    expect(storedAfterPaid.transactions).toHaveLength(1);
    expect(storedAfterPaid.transactions[0]).toMatchObject({
      type: 'expense',
      amount: 800,
      category: 'Bills',
      note: 'Installment: Phone Plan',
    });

    // Click Mark Unpaid in the toast notification
    fireEvent.click(screen.getAllByRole('button', { name: /^mark unpaid$/i })[0]);

    expect(screen.getByText(/upcoming \(1\)/i)).toBeInTheDocument();
    const storedAfterUnpaid = JSON.parse(window.localStorage.getItem('smartspend:v2'));
    expect(storedAfterUnpaid.transactions).toHaveLength(0);
  });

  it('switches calendar between Week, Month, and Year views', () => {
    renderInstallments();

    const weekBtn = screen.getByRole('button', { name: /^week$/i });
    const monthBtn = screen.getByRole('button', { name: /^month$/i });
    const yearBtn = screen.getByRole('button', { name: /^year$/i });

    expect(monthBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(weekBtn);
    expect(weekBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(yearBtn);
    expect(yearBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /january/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /december/i })).toBeInTheDocument();
  });
});
