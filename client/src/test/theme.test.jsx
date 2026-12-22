import { afterEach, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from '../context/ThemeProvider.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

function ThemeSwitch() {
  const { toggleTheme, resolvedTheme } = useTheme();
  return <button onClick={toggleTheme}>{resolvedTheme}</button>;
}
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});
it('still switches themes with storage disabled', () => {
  const deny = () => {
    throw new Error('blocked');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(deny);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(deny);
  render(
    <ThemeProvider>
      <ThemeSwitch />
    </ThemeProvider>
  );
  fireEvent.click(screen.getByText('light'));
  expect(screen.getByText('dark')).toBeInTheDocument();
});
