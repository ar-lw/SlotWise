import { describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

function renderGuard(roles, path = '/admin') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>Login screen</p>} />
        <Route path="/" element={<p>Member home</p>} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={roles}>
              <p>Admin area</p>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProtectedRoute', () => {
  test('shows a loader while the session is restored', () => {
    mockUseAuth.mockReturnValue({ user: null, initializing: true });
    renderGuard(['admin']);
    expect(screen.getByText('Loading SlotWise')).toBeInTheDocument();
  });

  test('redirects visitors to the login page', () => {
    mockUseAuth.mockReturnValue({ user: null, initializing: false });
    renderGuard(undefined);
    expect(screen.getByText('Login screen')).toBeInTheDocument();
  });

  test('blocks a member from the admin area', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'u1', name: 'Member', role: 'member' },
      initializing: false,
    });
    renderGuard(['admin']);
    expect(screen.getByText('Member home')).toBeInTheDocument();
  });

  test('lets an admin through', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'u2', name: 'Admin', role: 'admin' },
      initializing: false,
    });
    renderGuard(['admin']);
    expect(screen.getByText('Admin area')).toBeInTheDocument();
  });
});
