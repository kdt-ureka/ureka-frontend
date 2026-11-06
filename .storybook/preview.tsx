import type { Preview } from '@storybook/react-vite';
import '../src/styles/index.css';

/** 페이지 스토리의 API 요청을 가짜 데이터로 받는다. 컴포넌트 스토리에는 영향이 없다 */
let mocking: Promise<unknown> | null = null;

function startMocking() {
  mocking ??= import('../src/mocks/browser').then(({ worker }) => worker.start({ onUnhandledFrame: 'bypass', quiet: true }));
  return mocking;
}

const preview: Preview = {
  loaders: [
    async () => {
      await startMocking();
      return {};
    },
  ],
  globalTypes: {
    theme: {
      description: 'Figma Color 컬렉션 모드',
      toolbar: {
        title: 'Theme',
        items: [
          { value: 'dark', title: 'Dark' },
          { value: 'light', title: 'Light' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'dark' },
  decorators: [
    (Story, context) => {
      document.documentElement.dataset.theme = context.globals.theme as string;
      return <Story />;
    },
  ],
};

export default preview;
