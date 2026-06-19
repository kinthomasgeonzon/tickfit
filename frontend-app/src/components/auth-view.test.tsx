// RTL test for the auth form's inline client validation (no network — validation
// blocks the request, so these assert the spec's per-field messages render).
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthView } from './auth-view';

describe('AuthView (sign up)', () => {
  it('shows an email error for an invalid email', async () => {
    render(<AuthView onAuthenticated={vi.fn()} />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Email'), 'not-an-email');
    await user.type(screen.getByLabelText('Password'), 'Move1234');
    await user.type(screen.getByLabelText('Confirm password'), 'Move1234');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
  });

  it('shows the password policy message for a weak password', async () => {
    render(<AuthView onAuthenticated={vi.fn()} />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Email'), 'kin@example.com');
    await user.type(screen.getByLabelText('Password'), 'move');
    await user.type(screen.getByLabelText('Confirm password'), 'move');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText('Use at least 8 characters, including a letter and a number.'),
    ).toBeInTheDocument();
  });
});
