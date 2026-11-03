import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppLayout } from "../layouts/AppLayout";
import { SetupLayout } from "../layouts/SetupLayout";
import { SetupOtt } from "../pages/setup/SetupOtt";
import { SetupGenre } from "../pages/setup/SetupGenre";
import { SetupEra } from "../pages/setup/SetupEra";
import { SetupDone } from "../pages/setup/SetupDone";
import { ChatPage } from "../pages/chat/ChatPage";
import { PersonaSettings } from "../pages/chat/PersonaSettings";

// 라우트 ↔ Figma 프레임 대응은 docs/화면-담당.md
export const router = createBrowserRouter([
  {
    path: "/setup",
    element: <SetupLayout />,
    children: [
      { index: true, element: <Navigate to="ott" replace /> },
      { path: "ott", element: <SetupOtt /> },     // REC_SETUP-001
      { path: "genre", element: <SetupGenre /> }, // REC_SETUP-002
      { path: "era", element: <SetupEra /> },     // REC_SETUP-005
      { path: "done", element: <SetupDone /> },   // REC_SETUP-006
    ],
  },
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="chat" replace /> },
      { path: "chat", element: <ChatPage /> },                    // REC-001 ~ 007, 응답별 상태
      { path: "chat/settings", element: <PersonaSettings /> },   // REC-003
    ],
  },
]);
