import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { createIdempotencyKey } from '@/app/api/chat';
import { getSessionGeneration, useSession } from '@/app/api/session';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Button } from '@/components/atoms/Button';
import { StateView } from '@/components/molecules/StateView';
import { genreQuotaQuery, recommendByGenre, type GenreRecommendationRequest } from '@/features/chat/api';
import { RecommendationList } from '@/features/chat/RecommendationList';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import { errorMessage } from '@/features/shared/errors';
import forms from '@/features/shared/forms.module.css';
import { systemGenreIdsSchema } from '@/features/validation';
import { catalogsQuery, personasQuery } from './api';
import { GenrePicker } from './PreferencePickers';

const LIMIT = '오늘 장르 추천 횟수를 모두 사용했어요. 내일 다시 이용할 수 있어요.';

/** 시스템 페르소나의 장르 추천. 채팅과 별도로 하루 횟수를 센다 */
export function GenreRecommendPage() {
  const { personaId = '' } = useParams();
  const status = useSessionStatus();
  const generation = useSession(getSessionGeneration);
  // 추천 ID는 발급받은 주체의 것이다. 같은 주소에 머물러도 주체가 바뀌면 결과를 비운다.
  return <GenreRecommendRoom key={`${personaId}:${status}:${generation}`} personaId={personaId} />;
}

function GenreRecommendRoom({ personaId }: { personaId: string }) {
  const queryClient = useQueryClient();
  const catalogs = useQuery(catalogsQuery);
  const personas = useQuery(personasQuery);
  const quota = useQuery(genreQuotaQuery);
  const [genreIds, setGenreIds] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  // 실패한 요청을 같은 내용으로 다시 보낼 때는 한도가 두 번 차감되지 않게 같은 키를 쓴다
  const attempt = useRef<{ body: string; key: string } | null>(null);
  const keyFor = (body: GenreRecommendationRequest) => {
    const text = JSON.stringify(body);
    if (attempt.current?.body !== text) attempt.current = { body: text, key: createIdempotencyKey() };
    return attempt.current.key;
  };
  const recommend = useMutation({
    mutationFn: (body: GenreRecommendationRequest) => recommendByGenre(body, keyFor(body)),
    onSuccess: () => {
      attempt.current = null;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: genreQuotaQuery.queryKey }),
  });
  const result = recommend.data;
  const exhausted = quota.data?.remaining === 0;
  const validGenreSelection = systemGenreIdsSchema.safeParse(genreIds).success;
  const persona = personas.data?.systemPersonas.find((item) => item.personaId === personaId);

  const submit = (previousRecommendationId?: string) => {
    const parsed = systemGenreIdsSchema.safeParse(genreIds);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setError(undefined);
    recommend.mutate({ personaId, genreIds, ...(previousRecommendationId && { previousRecommendationId }) });
  };

  if (catalogs.isPending) return <StateView kind="loading" />;
  if (!catalogs.data) return <LoadError error={catalogs.error} onRetry={() => void catalogs.refetch()} />;

  return (
    <Page title={`${persona?.name ?? 'AI 페르소나'}에게 추천받기`} description="보고 싶은 장르를 고르면 작품을 추천해요.">
      {quota.data && (
        <p className={forms.hint}>
          남은 추천 <span>{`${quota.data.remaining}/${quota.data.limit}`}</span>
        </p>
      )}
      <GenrePicker catalogs={catalogs.data} value={genreIds} onChange={setGenreIds} rule="보고 싶은 장르를 3개 이상 골라주세요." />
      {error && (
        <p role="alert" className={forms.formError}>
          {error}
        </p>
      )}
      {exhausted && <p className={forms.formError}>{LIMIT}</p>}
      {recommend.isError && (
        <p role="alert" className={forms.formError}>
          {errorMessage(recommend.error)}
        </p>
      )}
      <div className={forms.actions}>
        <Button disabled={!validGenreSelection || exhausted || recommend.isPending} onClick={() => submit()}>
          추천받기
        </Button>
        {result && (
          <Button
            variant="tertiary"
            disabled={!validGenreSelection || exhausted || recommend.isPending}
            onClick={() => submit(result.recommendationId)}
          >
            다시 추천받기
          </Button>
        )}
      </div>
      {result && <RecommendationList key={result.recommendationId} recommendation={result} />}
    </Page>
  );
}
