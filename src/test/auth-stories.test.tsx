import { composeStories } from '@storybook/react-vite';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as stories from '@/stories/pages/Auth.stories';
import { setupAppServer } from './app-helpers';

setupAppServer();

/** 로그인·계정 페이지 스토리가 깨지면 Storybook을 열기 전에 여기서 잡는다. play(입력 뒤 상태)까지 돌린다 */
describe('로그인·계정 페이지 스토리', () => {
  it.each(Object.entries(composeStories(stories)))(
    '%s',
    async (_name, Story) => {
      const { container } = render(<Story />);
      expect(await screen.findByRole('heading', { name: Story.args.heading, level: 1 }, { timeout: 4000 })).toBeInTheDocument();
      await Story.play?.({ canvasElement: container });
      expect(screen.queryByText('화면을 표시하지 못했어요')).not.toBeInTheDocument();
      expect(screen.queryByText('페이지를 찾을 수 없어요')).not.toBeInTheDocument();
    },
    15_000,
  );
});
