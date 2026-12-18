import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter } from '@heroui/react';
import { loginToBinder, type Binder, type BinderCredential } from '../../../api/binders';
import BinderPasswordField, { type PasswordMode } from '../../../components/BinderPasswordField';
import { getErrorMessage } from '../../../utils/toast';

interface BinderLoginModalProps {
  binder: Binder | null;
  onClose: () => void;
}

export default function BinderLoginModal({ binder, onClose }: BinderLoginModalProps) {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<PasswordMode>('binder');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  function resetState() {
    setPassword('');
    setMode('binder');
    setLoginError('');
    setLoggingIn(false);
  }

  async function handleLogin() {
    if (!binder) return;
    if (!password) {
      setLoginError(mode === 'server' ? 'Server password is required' : 'Password is required');
      return;
    }
    setLoggingIn(true);
    setLoginError('');
    try {
      const credential: BinderCredential =
        mode === 'server' ? { serverPassword: password } : { password };
      const result = await loginToBinder(binder.name, credential);
      resetState();
      onClose();
      navigate(`/binders/${result.id}/accounts`);
    } catch (err) {
      setLoginError(getErrorMessage(err, 'Login failed'));
    } finally {
      setLoggingIn(false);
    }
  }

  function handleClose() {
    resetState();
    onClose();
  }

  return (
    <Modal isOpen={!!binder} onClose={handleClose} placement="center" backdrop="blur">
      <ModalContent>
        <ModalHeader className="justify-center text-lg">Unlock: {binder?.name}</ModalHeader>
        <ModalBody>
          <BinderPasswordField
            label="Password"
            value={password}
            onValueChange={(v) => {
              setPassword(v);
              setLoginError('');
            }}
            mode={mode}
            onModeChange={(next) => {
              setMode(next);
              setLoginError('');
            }}
            isInvalid={!!loginError}
            errorMessage={loginError}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleLogin();
            }}
          />
        </ModalBody>
        <ModalFooter>
          <Button variant="flat" onPress={handleClose}>
            Cancel
          </Button>
          <Button color="primary" onPress={handleLogin} isLoading={loggingIn}>
            Unlock
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
