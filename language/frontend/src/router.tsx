import { createBrowserRouter } from "react-router-dom";
import { LoginPage } from "./pages/LoginPage";
import { WordsListPage } from "./pages/WordsListPage";
import { WordDetailPage } from "./pages/WordDetailPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <WordsListPage />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/words/:id",
    element: <WordDetailPage />,
  },
]);