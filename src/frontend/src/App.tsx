import { AuthenticatedApp } from "@/components/InternetIdentity";
import { Layout } from "@/components/Layout";
import LibraryPage from "@/pages/LibraryPage";
import PracticePage from "@/pages/PracticePage";
import SetlistDetailPage from "@/pages/SetlistDetailPage";
import SetlistsPage from "@/pages/SetlistsPage";
import SongFormPage from "@/pages/SongFormPage";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

const rootRoute = createRootRoute({
  component: () => (
    <AuthenticatedApp
      title="Sign in to your library"
      description="Your songs are private to your Internet Identity."
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground"
      buttonClassName="rounded-md bg-primary px-5 py-3 font-medium text-primary-foreground shadow-xs transition-smooth hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
    >
      <Layout>
        <Outlet />
      </Layout>
    </AuthenticatedApp>
  ),
});

const libraryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: LibraryPage,
});

const newSongRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/songs/new",
  component: SongFormPage,
});

const editSongRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/songs/$id",
  component: SongFormPage,
});

const practiceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/songs/$id/practice",
  component: PracticePage,
});

const setlistsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/setlists",
  component: SetlistsPage,
});

const setlistDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/setlists/$id",
  component: SetlistDetailPage,
});

const routeTree = rootRoute.addChildren([
  libraryRoute,
  newSongRoute,
  editSongRoute,
  practiceRoute,
  setlistsRoute,
  setlistDetailRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
