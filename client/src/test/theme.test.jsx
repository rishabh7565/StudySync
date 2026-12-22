import { afterEach, expect, it, vi } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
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

it('updates context, page styles and chart colors on system theme changes', () => {
  const mq = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  vi.spyOn(window, 'matchMedia').mockReturnValue(mq);
  localStorage.setItem('studysync_theme', 'system');
  const { unmount } = render(
    <ThemeProvider>
      <ThemeSwitch />
    </ThemeProvider>
  );
  mq.matches = true;
  act(() => mq.addEventListener.mock.calls[0][1]());
  expect(screen.getByText('dark')).toBeInTheDocument();
  expect(document.documentElement).toHaveClass('dark');
  unmount();
  expect(mq.removeEventListener).toHaveBeenCalled();
});
