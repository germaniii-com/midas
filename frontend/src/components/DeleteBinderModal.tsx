import { useState } from 'react';
import { Button, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter } from '@heroui/react';
import { deleteBinder, type Binder, type BinderCredential } from '../api/binders';
import BinderPasswordField, { type PasswordMode } from './BinderPasswordField';
import { toastSuccess, toastError, getErrorMessage } from '../utils/toast';

interface DeleteBinderModalProps {
  binder: Pick<Binder, 'id' | 'name'> | null;
  onClose: () => void;
  onDeleted: (id: string) => void;
}

export default function DeleteBinderModal({ binder, onClose, onDeleted }: DeleteBinderModalProps) {
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<PasswordMode>('binder');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  function resetState() {
    setPassword('');
    setMode('binder');
    setError('');
    setDeleting(false);
  }

  async function handleDelete() {
    if (!binder) return;

    if (!password) {
      setError(mode === 'server' ? 'Server password is required' : 'Password is required');
      return;
    }

    setDeleting(true);
    setError('');
    try {
      const credential: BinderCredential =
        mode === 'server' ? { serverPassword: password } : { password };
      await deleteBinder(binder.id, credential);
      toastSuccess('Binder deleted successfully');
      resetState();
      onClose();
      onDeleted(binder.id);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to delete binder');
      toastError(message);
      setError(message);
      setDeleting(false);
    }
  }

  function handleClose() {
    resetState();
    onClose();
  }

  return (
    <Modal isOpen={!!binder} onClose={handleClose} placement="center" backdrop="blur">
      <ModalContent>
        <ModalHeader className="justify-center text-lg">Delete Binder</ModalHeader>
        <ModalBody className="flex flex-col gap-4">
          <p className="text-sm">
            This will permanently delete <strong>{binder?.name}</strong> and all of its accounts,
            transactions, attachments, and settings. This action cannot be undone.
          </p>
          <BinderPasswordField
            label="Binder password"
            value={password}
            onValueChange={(v) => {
              setPassword(v);
              setError('');
            }}
            mode={mode}
            onModeChange={(next) => {
              setMode(next);
              setError('');
            }}
            isInvalid={!!error}
            errorMessage={error}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleDelete();
            }}
          />
        </ModalBody>
        <ModalFooter>
          <Button variant="light" onPress={handleClose}>
            Cancel
          </Button>
          <Button color="danger" onPress={handleDelete} isLoading={deleting}>
            Delete Binder
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
