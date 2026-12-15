// pnpm build 다음에 실행한다. 관리자 화면과 시연 화면은 각각의 빌드 값으로 검사한다.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadEnv } from 'vite';

const env = loadEnv('production', process.cwd(), 'VITE_');
const previewEnabled = env.VITE_ENABLE_PREVIEW_FEATURES === 'true';
const adminEnabled = env.VITE_ENABLE_ADMIN === 'true';
const PREVIEW_TEXT = ['카카오로 계속하기', '오늘도 재미있는 이야기', '퇴근길에 한 화씩 끊어 보기 딱 좋았어요.'];
const PREVIEW_CHUNK = /^ContentPreviewSections-/;
const ADMIN_CHUNK = /^(AdminLayout|AlertsPage|IncidentsPage|IncidentDetailPage)-/;
const PREVIEW_FILES = ['assets/figma/content/thumb-1.webp'];

const assets = join('dist', 'assets');
const files = readdirSync(assets).filter((name) => name.endsWith('.js'));
const forbiddenText = [...(!previewEnabled ? PREVIEW_TEXT : []), ...(!adminEnabled ? ['복구 확인 후 종료'] : [])];
const problems = [
  ...files.filter((name) => (!previewEnabled && PREVIEW_CHUNK.test(name)) || (!adminEnabled && ADMIN_CHUNK.test(name))),
  ...files.flatMap((name) => {
    const code = readFileSync(join(assets, name), 'utf8');
    return forbiddenText.filter((text) => code.includes(text)).map((text) => `${name}: ${text}`);
  }),
  ...['mockServiceWorker.js', ...(!previewEnabled ? PREVIEW_FILES : [])].filter((path) => existsSync(join('dist', path))),
];

if (!files.some((name) => /^DiscoveryPage-/.test(name))) problems.push('발견 번들이 없습니다.');
if (!files.some((name) => /^EditorialArticlePage-/.test(name))) problems.push('아티클 상세 번들이 없습니다.');
if (!files.some((name) => /^EvaluationPage-/.test(name))) problems.push('평가 번들이 없습니다.');
for (const path of ['assets/figma/discover/trailer-pride.webp', 'assets/figma/discover/lasting-banner.webp']) {
  if (!existsSync(join('dist', path))) problems.push(`발견 이미지가 없습니다. ${path}`);
}
if (adminEnabled && !files.some((name) => /^AdminLayout-/.test(name))) problems.push('관리자 화면을 켰지만 관리자 번들이 없습니다.');
if (files.length === 0) problems.push('dist/assets에 JS가 없습니다. pnpm build를 먼저 실행하세요.');
if (problems.length > 0) {
  console.error('운영 빌드의 화면 포함 범위가 설정과 다릅니다.');
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}
console.log(`운영 빌드 확인 통과: 관리자=${adminEnabled}, 시연=${previewEnabled}`);
