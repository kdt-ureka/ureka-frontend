import { composeStories } from '@storybook/react-vite';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import * as stories from '@/stories/pages/EvalMyPage.stories';
import { setupAppServer } from './app-helpers';

setupAppServer();

afterEach(() => {
  document.body.innerHTML = '';
});

/** 평가·마이페이지 스토리가 깨지면(play 포함) Storybook을 열기 전에 여기서 잡는다 */
describe('평가·마이페이지 스토리', () => {
  it.each(Object.entries(composeStories(stories)))('%s', async (_name, Story) => {
    await Story.run();
    if (_name !== 'MYPAGE_001_회원탈퇴_완료') {
      expect(await screen.findByRole('heading', { name: Story.args.heading, level: 1 }, { timeout: 4000 })).toBeInTheDocument();
    }
    expect(screen.queryByText('화면을 표시하지 못했어요')).not.toBeInTheDocument();
    expect(screen.queryByText('페이지를 찾을 수 없어요')).not.toBeInTheDocument();
  });
});
