import { Button } from '@heroui/react';
import { useNavigate } from 'react-router-dom';
import { useServer } from '../hooks/useServer';

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  const { disconnect } = useServer();
  const navigate = useNavigate();

  function handleEditConnection() {
    disconnect();
    navigate('/');
  }

  return (
    <div className="flex flex-col items-center gap-3 py-8">
      <p className="text-danger text-sm text-center">{message}</p>
      <div className="flex gap-2">
        {onRetry && (
          <Button variant="flat" color="primary" size="sm" onPress={onRetry}>
            Retry
          </Button>
        )}
        <Button variant="flat" size="sm" onPress={handleEditConnection}>
          Edit Connection Details
        </Button>
      </div>
    </div>
  );
}
