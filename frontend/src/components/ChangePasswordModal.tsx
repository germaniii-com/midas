import { useState } from 'react';
import { Button, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter } from '@heroui/react';
import { changeBinderPassword, type Binder, type BinderCredential } from '../api/binders';
import BinderPasswordField, { type PasswordMode } from './BinderPasswordField';
import PasswordInput from './PasswordInput';
import { toastSuccess, toastError, getErrorMessage } from '../utils/toast';

interface ChangePasswordModalProps {
  binder: Pick<Binder, 'id' | 'name'> | null;
  onClose: () => void;
}

const CREDENTIAL_ERROR_PATTERN = /Invalid|not configured|Password is required/;

export default function ChangePasswordModal({ binder, onClose }: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [mode, setMode] = useState<PasswordMode>('binder');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currentError, setCurrentError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function resetState() {
    setCurrentPassword('');
    setMode('binder');
    setNewPassword('');
    setConfirmPassword('');
    setCurrentError('');
    setFormError('');
    setSubmitting(false);
  }

  async function handleSubmit() {
    if (!binder) return;

    if (!currentPassword) {
      setCurrentError(
        mode === 'server' ? 'Server password is required' : 'Current password is required',
      );
      return;
    }
    if (!newPassword || !newPassword.trim()) {
      setFormError('New password is required');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError('Passwords do not match');
      return;
    }
    if (mode === 'binder' && newPassword === currentPassword) {
      setFormError('New password must be different from current password');
      return;
    }

    setSubmitting(true);
    setCurrentError('');
    setFormError('');
    try {
      const credential: BinderCredential =
        mode === 'server' ? { serverPassword: currentPassword } : { password: currentPassword };
      await changeBinderPassword(binder.id, { ...credential, newPassword });
      toastSuccess('Password changed successfully');
      resetState();
      onClose();
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to change password');
      toastError(message);
      if (CREDENTIAL_ERROR_PATTERN.test(message)) {
        setCurrentError(message);
      } else {
        setFormError(message);
      }
      setSubmitting(false);
    }
  }

  function handleClose() {
    resetState();
    onClose();
  }

  return (
    <Modal isOpen={!!binder} onClose={handleClose} placement="center" backdrop="blur">
      <ModalContent>
        <ModalHeader className="justify-center text-lg">
          Change Password{binder ? `: ${binder.name}` : ''}
        </ModalHeader>
        <ModalBody className="flex flex-col gap-4">
          <BinderPasswordField
            label="Current password"
            value={currentPassword}
            onValueChange={(v) => {
              setCurrentPassword(v);
              setCurrentError('');
            }}
            mode={mode}
            onModeChange={(next) => {
              setMode(next);
              setCurrentError('');
            }}
            isInvalid={!!currentError}
            errorMessage={currentError}
            autoFocus
          />
          <PasswordInput
            label="New password"
            value={newPassword}
            onValueChange={(v) => {
              setNewPassword(v);
              setFormError('');
            }}
            isInvalid={!!formError}
          />
          <PasswordInput
            label="Confirm new password"
            value={confirmPassword}
            onValueChange={(v) => {
              setConfirmPassword(v);
              setFormError('');
            }}
            isInvalid={!!formError}
            errorMessage={formError}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSubmit();
            }}
          />
          {formError && <p className="text-danger text-sm">{formError}</p>}
        </ModalBody>
        <ModalFooter>
          <Button variant="light" onPress={handleClose}>
            Cancel
          </Button>
          <Button color="primary" onPress={handleSubmit} isLoading={submitting}>
            Change Password
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
