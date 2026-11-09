/**
 * 개발 서버(pnpm dev)가 받은 API 요청을 로컬에서 실행 중인 서비스로 나눠 보낸다.
 * 명세의 CORS 규칙대로 브라우저에는 하나의 주소로 보여야 한다. 운영에서는 인그레스가, 도커에서는 nginx가 같은 규칙을 맡는다.
 * 포트는 각 레포 README의 로컬 포트와 같다. 다른 포트로 띄웠으면 VITE_PROXY_<SERVICE>_PORT로 바꾼다.
 */
const DEFAULT_PORTS: Record<string, number> = { auth: 8081, chat: 8082, content: 8083, admin: 8084 };

function port(service: string, fallback: number, env: Record<string, string | undefined>): number {
  const value = env[`VITE_PROXY_${service.toUpperCase()}_PORT`];
  const parsed = value ? Number(value) : NaN;
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65535 ? parsed : fallback;
}

/** admin(ureka-ops)은 아직 API가 없다. 주소만 잡아 두어 index.html 대신 연결 실패가 돌아오게 한다 */
function routes(env: Record<string, string | undefined>) {
  return Object.entries(DEFAULT_PORTS).map(([service, fallback]) => [`^/api/${service}/`, port(service, fallback, env)] as const);
}

export function apiTarget(path: string, env: Record<string, string | undefined> = process.env) {
  return routes(env).find(([pattern]) => new RegExp(pattern).test(path))?.[1];
}

export function createDevProxy(env: Record<string, string | undefined>) {
  return Object.fromEntries(routes(env).map(([pattern, p]) => [pattern, { target: `http://localhost:${p}` }]));
}

export const devProxy = createDevProxy(process.env);
