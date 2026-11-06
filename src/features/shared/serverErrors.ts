import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/app/api/ApiError';

const DUPLICATED: Record<string, string> = {
  username: '이미 존재하는 아이디예요.',
  nickname: '이미 사용 중인 닉네임이에요.',
  email: '이미 가입한 이메일이에요.',
};

const INVALID: Record<string, string> = {
  email: '이메일을 확인해 주세요.',
  code: '인증 코드를 확인해 주세요.',
  password: '비밀번호를 확인해 주세요.',
  username: '아이디를 확인해 주세요.',
  nickname: '닉네임을 확인해 주세요.',
  loginId: '아이디 또는 이메일을 확인해 주세요.',
  name: '이름을 확인해 주세요.',
};

function fieldMessage(code: string, field: string) {
  if (code === 'AUTH_DUPLICATED_VALUE') return DUPLICATED[field] ?? '이미 사용 중인 값이에요.';
  return INVALID[field] ?? '입력한 내용을 확인해 주세요.';
}

/**
 * 서버의 details[].field를 같은 입력칸 아래에 표시한다. reason은 표시하지 않는다.
 * 폼에 없는 필드가 섞이면 false를 돌려 호출자가 폼 오류로 보여주게 한다.
 */
export function applyFieldErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>, fields: ReadonlyArray<Path<T>>) {
  if (!(error instanceof ApiError) || error.details.length === 0) return false;
  let allMapped = true;
  for (const { field } of error.details) {
    if ((fields as readonly string[]).includes(field))
      setError(field as Path<T>, { type: 'server', message: fieldMessage(error.code, field) });
    else allMapped = false;
  }
  return allMapped;
}
