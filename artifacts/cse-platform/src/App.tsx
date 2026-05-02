import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Layout from "@/components/Layout";
import HomePage from "@/pages/home";
import BrowsePage from "@/pages/browse";
import SubjectPage from "@/pages/subject";
import TopicPage from "@/pages/topic";
import ResourcePage from "@/pages/resource";
import PracticePage from "@/pages/practice";
import SearchPage from "@/pages/search";
import BookmarksPage from "@/pages/bookmarks";
import ContributePage from "@/pages/contribute";
import AdminPage from "@/pages/admin";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={HomePage} />
        <Route path="/browse" component={BrowsePage} />
        <Route path="/subject/:id" component={SubjectPage} />
        <Route path="/topic/:id" component={TopicPage} />
        <Route path="/resource/:id" component={ResourcePage} />
        <Route path="/practice/:topicId" component={PracticePage} />
        <Route path="/search" component={SearchPage} />
        <Route path="/bookmarks" component={BookmarksPage} />
        <Route path="/contribute" component={ContributePage} />
        <Route path="/admin" component={AdminPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
