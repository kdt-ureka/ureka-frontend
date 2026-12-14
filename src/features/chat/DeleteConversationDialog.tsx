import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { Dialog } from '@/components/organisms/Dialog';
import { errorMessage } from '@/features/shared/errors';
import {
  chatHistoryQuery,
  conversationQuery,
  conversationsQuery,
  deleteConversation,
  deleteMemberConversation,
  memberChatHistoryQuery,
  memberConversationsQuery,
} from './api';
import styles from './ChatPage.module.css';

export interface DeleteConversationDialogProps {
  personaId?: string;
  conversationId?: string;
  open: boolean;
  onClose: () => void;
  onDeleted?: () => void;
}

/** 대화만 지운다. 페르소나는 남고 같은 페르소나로 새 대화를 시작할 수 있다 */
export function DeleteConversationDialog({ personaId, conversationId, open, onClose, onDeleted }: DeleteConversationDialogProps) {
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => (conversationId ? deleteMemberConversation(conversationId) : deleteConversation(personaId!)),
    onSuccess: async () => {
      if (conversationId) {
        queryClient.setQueryData(
          memberConversationsQuery().queryKey,
          (current) =>
            current && {
              ...current,
              conversationCount: Math.max(0, current.conversationCount - 1),
              items: current.items.filter((item) => item.conversationId !== conversationId),
            },
        );
        onDeleted?.();
        onClose();
        queryClient.removeQueries({ queryKey: memberChatHistoryQuery(conversationId).queryKey });
        queryClient.removeQueries({ queryKey: conversationQuery(conversationId).queryKey });
        await queryClient.invalidateQueries({ queryKey: memberConversationsQuery().queryKey });
        return;
      }
      onDeleted?.();
      onClose();
      await queryClient.invalidateQueries({ queryKey: chatHistoryQuery(personaId!).queryKey });
      await queryClient.invalidateQueries({ queryKey: conversationsQuery.queryKey });
    },
  });
  return (
    // Figma REC-001 · 채팅삭제(5358:53321, PD 리뷰 #126 12/14): 사이드바를 뺀 본문 영역 가운데(Dialog 공통)에 488 창.
    // 제목 Title/Large(굵기만 Medium, PD 리뷰 12/14) → 6 → 안내 Label/Large(text/tertiary) 두 줄 → 30 → 취소(Ghost)·채팅 삭제(Tertiary, Medium) 사이 17, 닫기 16(위 12 · 오른쪽 12)
    <Dialog
      open={open}
      title="채팅을 삭제할까요?"
      onClose={onClose}
      className={styles.deletePanel}
    >
      <button type="button" className={styles.deleteClose} aria-label="닫기" onClick={onClose}>
        <Icon name="close" size="s" />
      </button>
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
        <Button variant="tertiary" className={styles.deleteConfirm} loading={remove.isPending} onClick={() => remove.mutate()}>
          채팅 삭제
        </Button>
      </div>
    </Dialog>
  );
}
