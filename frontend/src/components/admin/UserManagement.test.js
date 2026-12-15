/* Admin user list: Delete asks first, and only deletes on "Delete". */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';

jest.mock('../../hooks/useConfirmDialog', () => ({ confirmDialog: jest.fn() }));
jest.mock('../../hooks/useToast', () => ({ showToast: jest.fn() }));
jest.mock('../../store/useAuth', () => ({
  useAuth: () => ({ user: { id: 'admin-1', role: 'admin' }, isAdmin: true }),
}));

import { confirmDialog } from '../../hooks/useConfirmDialog';
import UserManagement from './UserManagement';

global.IS_REACT_ACT_ENVIRONMENT = true;

const USERS = [
  { id: 'admin-1', username: 'boss', email: 'b@x.com', role: 'admin', permissions: null },
  { id: 'u2', username: 'child_one', email: 'c@x.com', role: 'child', permissions: { allowedClientIds: [] } },
];

let container;
let root;
beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  jest.clearAllMocks();
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

async function clickDelete(answer) {
  confirmDialog.mockResolvedValue(answer);
  const onDelete = jest.fn().mockResolvedValue();
  root = createRoot(container);
  await act(async () => {
    root.render(<UserManagement users={USERS} onDelete={onDelete} currentUserId="admin-1" />);
  });
  const btn = [...container.querySelectorAll('button[aria-label="Delete user"]')].find((b) => !b.disabled);
  await act(async () => { btn.click(); });
  return onDelete;
}

test('Delete asks for confirmation, in red, naming the user', async () => {
  await clickDelete(false);
  expect(confirmDialog).toHaveBeenCalledTimes(1);
  const opts = confirmDialog.mock.calls[0][0];
  expect(opts).toMatchObject({ title: 'Delete user?', yesLabel: 'Delete', noLabel: 'Cancel', danger: true });
  expect(opts.message).toContain('child_one');
});

test('Cancel keeps the user', async () => {
  const onDelete = await clickDelete(false);
  expect(onDelete).not.toHaveBeenCalled();
});

test('Delete removes the user', async () => {
  const onDelete = await clickDelete(true);
  expect(onDelete).toHaveBeenCalledWith('u2');
});
