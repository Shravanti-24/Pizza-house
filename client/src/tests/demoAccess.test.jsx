import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../context/authContext';

vi.mock('../services/demo.service', () => ({ fetchDemoStatus: vi.fn() }));

import { fetchDemoStatus } from '../services/demo.service';
import DemoAccess from '../components/DemoAccess';

function renderDemoAccess(props = {}, demoLogin = vi.fn().mockResolvedValue({})) {
  render(
    <AuthContext.Provider value={{ isLoading: false, user: null, demoLogin }}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<DemoAccess {...props} />} />
          <Route path="/dashboard" element={<p>customer dashboard</p>} />
          <Route path="/admin" element={<p>admin dashboard</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return demoLogin;
}

const statusResponse = (enabled) => ({ data: { data: { enabled } } });

describe('DemoAccess', () => {
  beforeEach(() => {
    fetchDemoStatus.mockReset();
  });

  it('renders nothing when the server is not in demo mode', async () => {
    fetchDemoStatus.mockResolvedValue(statusResponse(false));
    renderDemoAccess();
    await waitFor(() => expect(fetchDemoStatus).toHaveBeenCalled());
    expect(screen.queryByRole('region', { name: 'Live demo' })).not.toBeInTheDocument();
  });

  it('renders nothing when the status check fails', async () => {
    fetchDemoStatus.mockRejectedValue(new Error('offline'));
    renderDemoAccess();
    await waitFor(() => expect(fetchDemoStatus).toHaveBeenCalled());
    expect(screen.queryByRole('region', { name: 'Live demo' })).not.toBeInTheDocument();
  });

  it('signs in to the demo customer and opens the dashboard', async () => {
    fetchDemoStatus.mockResolvedValue(statusResponse(true));
    const demoLogin = renderDemoAccess();

    await userEvent.click(await screen.findByRole('button', { name: 'Try it as a customer' }));

    expect(demoLogin).toHaveBeenCalledWith('customer');
    expect(await screen.findByText('customer dashboard')).toBeInTheDocument();
  });

  it('shows only the roles it is given', async () => {
    fetchDemoStatus.mockResolvedValue(statusResponse(true));
    renderDemoAccess({ roles: ['admin'] });

    expect(
      await screen.findByRole('button', { name: 'Try the kitchen admin' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try it as a customer' })).not.toBeInTheDocument();
  });

  it('keeps the visitor on the page with an error if the demo sign-in fails', async () => {
    fetchDemoStatus.mockResolvedValue(statusResponse(true));
    renderDemoAccess({}, vi.fn().mockRejectedValue(new Error('nope')));

    await userEvent.click(await screen.findByRole('button', { name: 'Try the kitchen admin' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not open the demo account.');
    expect(screen.queryByText('admin dashboard')).not.toBeInTheDocument();
  });
});
