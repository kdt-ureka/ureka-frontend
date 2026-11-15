import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/atoms/Button';
import { Dialog } from '@/components/organisms/Dialog';
import { errorMessage } from '@/features/shared/errors';
import { chatHistoryQuery, conversationsQuery, deleteConversation } from './api';
import styles from './ChatPage.module.css';

export interface DeleteConversationDialogProps {
  personaId: string;
  open: boolean;
  onClose: () => void;
  onDeleted?: () => void;
}

/** 대화만 지운다. 페르소나는 남고 같은 페르소나로 새 대화를 시작할 수 있다 */
export function DeleteConversationDialog({ personaId, open, onClose, onDeleted }: DeleteConversationDialogProps) {
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => deleteConversation(personaId),
    onSuccess: async () => {
      onDeleted?.();
      onClose();
      await queryClient.invalidateQueries({ queryKey: chatHistoryQuery(personaId).queryKey });
      await queryClient.invalidateQueries({ queryKey: conversationsQuery.queryKey });
    },
  });
  return (
    // Figma REC-001 · 최근 대화 삭제 누른 후: 제목 Heading/H4, 안내 두 줄, 취소(Ghost)·채팅 삭제(Tertiary)
    <Dialog open={open} title="채팅을 삭제할까요?" onClose={onClose}>
      <p className={styles.dialogText}>
        이 작업은 해당 채팅방을 영구적으로 삭제합니다.
        <br />
        되돌릴 수 없습니다.
      </p>
      {remove.isError && (
        <p role="alert" className={styles.dialogError}>
          {errorMessage(remove.error)}
        </p>
      )}
      <div className={styles.dialogActions}>
        <Button variant="ghost" onClick={onClose}>
          취소
        </Button>
        <Button variant="tertiary" loading={remove.isPending} onClick={() => remove.mutate()}>
          채팅 삭제
        </Button>
      </div>
    </Dialog>
  );
}
