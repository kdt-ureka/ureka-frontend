import { Outlet, useLocation } from "react-router-dom";
import s from "./SetupLayout.module.css";

const STEPS = ["ott", "genre", "era", "done"];

export function SetupLayout() {
  const { pathname } = useLocation();
  const current = STEPS.findIndex((st) => pathname.endsWith(st));
  return (
    <div className={s.root}>
      <ol className={s.steps} aria-label="온보딩 단계">
        {STEPS.map((st, i) => (
          <li key={st} className={i <= current ? s.on : undefined} />
        ))}
      </ol>
      <section className={s.panel}>
        <Outlet />
      </section>
    </div>
  );
}
