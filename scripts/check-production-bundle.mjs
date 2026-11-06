// 기본 운영 빌드에 시연 화면과 개발용 파일이 들어가지 않았는지 확인한다. pnpm build 다음에 실행한다.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

if (process.env.VITE_ENABLE_PREVIEW_FEATURES === 'true') {
  console.log('시연 화면을 켠 빌드라 확인하지 않습니다.');
  process.exit(0);
}

const FORBIDDEN_TEXT = ['에디터의 모먼트', '내가 발견한 작품들', '카카오로 계속하기', '오늘도 재미있는 이야기', '복구 확인 후 종료'];
const FORBIDDEN_CHUNK =
  /^(ShortsPage|EvaluationPage|HomePreviewSections|MyPageDiscovered|ContentPreviewSections|AdminLayout|AlertsPage|IncidentsPage|IncidentDetailPage)-/;
const FORBIDDEN_FILES = ['mockServiceWorker.js', 'assets/figma/shorts/short-1.png', 'assets/figma/home/poster-1.webp'];

const assets = join('dist', 'assets');
const files = readdirSync(assets).filter((name) => name.endsWith('.js'));
const problems = [
  ...files.filter((name) => FORBIDDEN_CHUNK.test(name)),
  ...files.flatMap((name) => {
    const code = readFileSync(join(assets, name), 'utf8');
    return FORBIDDEN_TEXT.filter((text) => code.includes(text)).map((text) => `${name}: ${text}`);
  }),
  ...FORBIDDEN_FILES.filter((path) => existsSync(join('dist', path))),
];

if (files.length === 0) problems.push('dist/assets에 JS가 없습니다. npm run build를 먼저 실행하세요.');
if (problems.length > 0) {
  console.error('운영 빌드에 들어가면 안 되는 내용이 있습니다.');
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}
console.log('운영 빌드 확인을 통과했습니다.');
