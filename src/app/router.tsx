import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { ProtectedRoute } from "../components/feedback/ProtectedRoute";
import { ErrorBoundary } from "./ErrorBoundary";
import { HomePage } from "../routes/HomePage";
import { AuthPage } from "../routes/AuthPage";
import { CreateEventPage } from "../routes/CreateEventPage";
import { EventsPage } from "../routes/EventsPage";
import { EventPage } from "../routes/EventPage";
import { JoinEventPage } from "../routes/JoinEventPage";
import { UploadPage } from "../routes/UploadPage";
import { SelfiePage } from "../routes/SelfiePage";
import { MyPhotosPage } from "../routes/MyPhotosPage";
import { NotFoundPage } from "../routes/NotFoundPage";

const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <ErrorBoundary><div /></ErrorBoundary>,
    children: [
      { index: true, element: <HomePage /> },
      { path: "auth", element: <AuthPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "events", element: <EventsPage /> },
          { path: "events/new", element: <CreateEventPage /> },
          { path: "events/:eventId", element: <EventPage /> },
          { path: "join/:joinCode", element: <JoinEventPage /> },
          { path: "events/:eventId/upload", element: <UploadPage /> },
          { path: "events/:eventId/selfie", element: <SelfiePage /> },
          { path: "events/:eventId/my-photos", element: <MyPhotosPage /> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

export function AppRouter() {
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  );
}
