import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/atoms/Button';
import { Dialog } from '@/components/organisms/Dialog';
import { errorMessage } from '@/features/shared/errors';
import forms from '@/features/shared/forms.module.css';
import { chatHistoryQuery, conversationsQuery, deleteConversation } from './api';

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
    <Dialog open={open} title="대화를 삭제할까요?" onClose={onClose}>
      <p className={forms.hint}>이 페르소나와 나눈 대화가 모두 지워지고 되돌릴 수 없어요. 페르소나는 그대로 남아요.</p>
      {remove.isError && (
        <p role="alert" className={forms.formError}>
          {errorMessage(remove.error)}
        </p>
      )}
      <div className={forms.actions}>
        <Button variant="secondary" onClick={onClose}>
          취소
        </Button>
        <Button disabled={remove.isPending} onClick={() => remove.mutate()}>
          삭제
        </Button>
      </div>
    </Dialog>
  );
}
