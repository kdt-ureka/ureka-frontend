import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { RecoveryContext, type RecoveryProof } from './recoveryContext';

/** 두 복구 화면 사이에서만 인증을 메모리에 유지한다. URL·history state·브라우저 저장소에는 넣지 않는다. */
export function RecoverySession() {
  const [proof, setProof] = useState<RecoveryProof | null>(null);
  return (
    <RecoveryContext.Provider value={{ proof, setProof }}>
      <Outlet />
    </RecoveryContext.Provider>
  );
}
