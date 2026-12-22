import { it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import Modal from '../components/ui/Modal.jsx';

it('moves focus into a named dialog and restores the launcher after closing', async () => {
  const user = userEvent.setup();
  const close = vi.fn();
  const view = (open) => (
    <>
      <button>Launch</button>
      <Modal open={open} onClose={close} title="Review" description="Review changes">
        <input />
      </Modal>
    </>
  );
  const { rerender } = render(view(false));
  const trigger = screen.getByText('Launch');
  trigger.focus();
  rerender(view(true));
  const dialog = screen.getByRole('dialog', { name: 'Review' });
  expect(dialog).toHaveFocus();
  expect(dialog).toHaveAccessibleDescription('Review changes');
  await user.keyboard('{Escape}');
  expect(close).toHaveBeenCalledOnce();
  rerender(view(false));
  expect(trigger).toHaveFocus();
});

it('cycles keyboard focus within the modal in both directions', async () => {
  const user = userEvent.setup();
  render(
    <>
      <button>Outside</button>
      <Modal open title="Edit" onClose={vi.fn()}>
        <input />
        <button>Save</button>
      </Modal>
    </>
  );
  await user.tab({ shift: true });
  expect(screen.getByText('Save')).toHaveFocus();
  await user.tab();
  expect(screen.getByLabelText('Close modal')).toHaveFocus();
  await user.tab();
  expect(screen.getByRole('textbox')).toHaveFocus();
});

it('prevents a pending confirmation from being dismissed or submitted twice', async () => {
  const user = userEvent.setup();
  const close = vi.fn(),
    confirm = vi.fn();
  render(<ConfirmDialog open loading onClose={close} onConfirm={confirm} />);
  await user.keyboard('{Escape}');
  await user.click(screen.getByLabelText('Close modal'));
  await user.click(screen.getByText('Processing...'));
  expect(close).not.toHaveBeenCalled();
  expect(confirm).not.toHaveBeenCalled();
});

it('skips disabled close controls for dialogs awaiting a result', async () => {
  const user = userEvent.setup();
  render(
    <Modal open title="Pending">
      <input />
      <button>Retry</button>
    </Modal>
  );
  expect(screen.getByLabelText('Close modal')).toBeDisabled();
  await user.tab();
  expect(screen.getByRole('textbox')).toHaveFocus();
  await user.tab({ shift: true });
  expect(screen.getByText('Retry')).toHaveFocus();
});
