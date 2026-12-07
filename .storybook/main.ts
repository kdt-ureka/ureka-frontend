import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.tsx'],
  staticDirs: ['../public'],
  // 앱의 index.html과 같은 글꼴을 Storybook 미리보기에도 불러온다
  previewHead: (head) => `${head}
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Outfit:wght@400;500;700&family=Quattrocento&display=swap" />`,
  viteFinal(viteConfig) {
    return {
      ...viteConfig,
      // 페이지 스토리는 시연 화면과 관리자 콘솔까지 보여 주고, 가짜 API용 워커가 필요하다
      define: { ...viteConfig.define, __PREVIEW_FEATURES__: true },
      plugins: viteConfig.plugins?.flat().filter((plugin) => !(plugin && 'name' in plugin && plugin.name === 'drop-dev-assets')),
    };
  },
};

export default config;
