import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    login: vi.fn().mockRejectedValue(new Error('Invalid credentials')),
    register: vi.fn().mockResolvedValue({ name: 'Test' }),
  }),
}));

vi.mock('../context/ToastContext.jsx', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

describe('Auth forms validation', () => {
  it('shows validation errors on empty login submit', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LoginPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/email address is required/i)).toBeInTheDocument();
    expect(await screen.findByText(/password is required/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toHaveAccessibleDescription(
      /email address is required/i
    );
    expect(screen.getByLabelText(/^password$/i)).toBeInvalid();
  });

  it('rejects weak password without numbers in RegisterPage', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <RegisterPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/full name/i), 'Ananya Rao');
    await user.type(screen.getByLabelText(/email address/i), 'ananya@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'onlyletters');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      await screen.findByText(/include at least one letter and one number/i)
    ).toBeInTheDocument();
  });
});

describe('Safe Markdown rendering', () => {
  it('strips dangerous script tags and javascript links via rehype-sanitize', () => {
    const unsafe = 'Hello <script>alert("xss")</script> [click](javascript:alert(1))';
    const { container } = render(
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
        {unsafe}
      </ReactMarkdown>
    );
    expect(container.querySelector('script')).toBeNull();
    const anchor = container.querySelector('a');
    if (anchor) {
      expect(anchor.getAttribute('href') || '').not.toMatch(/^javascript:/i);
    }
  });
});
