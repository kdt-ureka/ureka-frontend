import { createContext, useContext, type Dispatch, type SetStateAction } from 'react';

export interface RecoveryProof {
  email: string;
  token: string;
  /** 서버가 준 만료 시각. 코드 확인 때부터 5분을 새로 세지 않는다. */
  expiresAt: number;
}

export const RecoveryContext = createContext<{
  proof: RecoveryProof | null;
  setProof: Dispatch<SetStateAction<RecoveryProof | null>>;
} | null>(null);

export function useRecoveryProof() {
  const context = useContext(RecoveryContext);
  if (!context) throw new Error('Account recovery route context is missing');
  return context;
}
