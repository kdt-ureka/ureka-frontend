import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { TextField } from '@/components/molecules/TextField';
import { Dialog } from '@/components/organisms/Dialog';
import { errorMessage } from '@/features/shared/errors';
import { countChars } from '@/features/validation';
import { conversationQuery, memberConversationsQuery, renameMemberConversation, type MemberConversation } from './api';
import { DeleteConversationDialog } from './DeleteConversationDialog';
import styles from './ChatPage.module.css';

export function ConversationActions({
  item,
  onClose,
  onDeleted,
}: {
  item: MemberConversation;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [mode, setMode] = useState<'menu' | 'rename' | 'delete'>('menu');
  const [value, setValue] = useState(item.title);
  const title = value.normalize('NFC').trim();
  const valid = countChars(title) >= 1 && countChars(title) <= 60 && !/[\p{Cc}\u2028\u2029\uD800-\uDFFF]/u.test(value);
  const queryClient = useQueryClient();
  const rename = useMutation({
    mutationFn: () => renameMemberConversation(item.conversationId, title),
    onSuccess: ({ conversation }) => {
      queryClient.setQueryData(conversationQuery(item.conversationId).queryKey, conversation);
      void queryClient.invalidateQueries({ queryKey: memberConversationsQuery().queryKey });
      onClose();
    },
  });

  if (mode === 'delete') {
    return <DeleteConversationDialog conversationId={item.conversationId} open onClose={onClose} onDeleted={onDeleted} />;
  }
  if (mode === 'rename') {
    return (
      <Dialog open title="대화 이름 변경" onClose={onClose}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (valid && !rename.isPending) rename.mutate();
          }}
        >
          <TextField
            label="대화 이름"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            helper="1~60자까지 입력할 수 있어요."
          />
          {rename.isError && (
            <p role="alert" className={styles.dialogError}>
              {errorMessage(rename.error)}
            </p>
          )}
          <div className={styles.dialogActions}>
            <Button type="button" variant="ghost" onClick={onClose}>
              취소
            </Button>
            <Button type="submit" disabled={!valid} loading={rename.isPending}>
              저장
            </Button>
          </div>
        </form>
      </Dialog>
    );
  }
  return (
    <Dialog open title={item.title} onClose={onClose}>
      <div className={styles.dialogActions}>
        <Button variant="ghost" onClick={() => setMode('rename')}>
          이름 변경
        </Button>
        <Button variant="tertiary" onClick={() => setMode('delete')}>
          대화 삭제
        </Button>
      </div>
    </Dialog>
  );
}
