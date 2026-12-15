import { describe, expect, test, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import { AuthProvider } from '../context/AuthContext';
import { authService } from '../services/authService';
import { TOKEN_KEY } from '../services/api';

vi.mock('../services/authService', () => ({
  authService: {
    login: vi.fn(),
    register: vi.fn(),
    me: vi.fn(),
  },
}));

function renderAuthPage(page) {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={page === 'login' ? <LoginPage /> : <div />} />
          <Route path="/register" element={page === 'register' ? <RegisterPage /> : <div />} />
          <Route path="/" element={<p>Member dashboard</p>} />
          <Route path="/admin" element={<p>Admin dashboard</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('LoginPage', () => {
  test('shows validation messages when submitted empty', async () => {
    const user = userEvent.setup();
    renderAuthPage('login');

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Enter your email')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(authService.login).not.toHaveBeenCalled();
  });

  test('signs in, stores the token and leaves the page', async () => {
    authService.login.mockResolvedValue({
      token: 'fake-token',
      user: { id: 'u1', name: 'Test Member', email: 'member@example.com', role: 'member' },
    });
    const user = userEvent.setup();
    renderAuthPage('login');

    await user.type(screen.getByLabelText(/email/i), 'member@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith({
        email: 'member@example.com',
        password: 'Password@123',
      });
    });
    expect(localStorage.getItem(TOKEN_KEY)).toBe('fake-token');
    expect(await screen.findByText('Member dashboard')).toBeInTheDocument();
  });

  test('shows the API error when credentials are wrong', async () => {
    authService.login.mockRejectedValue({
      response: { status: 401, data: { success: false, message: 'Email or password is incorrect' } },
    });
    const user = userEvent.setup();
    renderAuthPage('login');

    await user.type(screen.getByLabelText(/email/i), 'member@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Wrong@12345');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Email or password is incorrect')).toBeInTheDocument();
  });
});

describe('RegisterPage', () => {
  test('requires matching passwords and a strong password', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/full name/i), 'New Member');
    await user.type(screen.getByLabelText(/^email/i), 'new@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'short');
    await user.type(screen.getByLabelText(/confirm password/i), 'different');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Use at least 8 characters')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    expect(authService.register).not.toHaveBeenCalled();
  });

  test('submits a valid registration without a role field', async () => {
    authService.register.mockResolvedValue({
      token: 'new-token',
      user: { id: 'u2', name: 'New Member', email: 'new@example.com', role: 'member' },
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/" element={<p>Member dashboard</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/full name/i), 'New Member');
    await user.type(screen.getByLabelText(/^email/i), 'new@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Password@123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Password@123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(authService.register).toHaveBeenCalledWith({
        name: 'New Member',
        email: 'new@example.com',
        password: 'Password@123',
      });
    });
    expect(localStorage.getItem(TOKEN_KEY)).toBe('new-token');
  });
});
