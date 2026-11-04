import { StateView } from '@/components/molecules/StateView';
import { errorMessage } from './errors';

export interface LoadErrorProps {
  error: unknown;
  onRetry: () => void;
}

export function LoadError({ error, onRetry }: LoadErrorProps) {
  return <StateView kind="error" title={errorMessage(error)} actionLabel="다시 시도" onAction={onRetry} />;
}
