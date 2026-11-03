import { NavLink, Outlet } from "react-router-dom";
import s from "./AppLayout.module.css";

export function AppLayout() {
  return (
    <div className={s.root}>
      <aside className={s.sidebar}>
        <strong className={s.logo}>Ureka</strong>
        <nav className={s.nav}>
          <NavLink to="/chat">추천받기</NavLink>
          <NavLink to="/chat/settings">페르소나 설정</NavLink>
          <NavLink to="/setup">온보딩 다시 하기</NavLink>
        </nav>
      </aside>
      <main className={s.main}>
        <Outlet />
      </main>
    </div>
  );
}
