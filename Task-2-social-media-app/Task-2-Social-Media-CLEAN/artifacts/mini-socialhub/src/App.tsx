import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { MainLayout } from "@/components/layout/main-layout";
import "@/lib/api-setup"; // Import API setup

import { Feed } from "@/pages/feed";
import { Profile } from "@/pages/profile";
import { Trending } from "@/pages/trending";
import { Search } from "@/pages/search";
import { Login } from "@/pages/login";
import { Register } from "@/pages/register";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <MainLayout>
      <Switch>
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/feed" component={Feed} />
        <Route path="/profile/:userId" component={Profile} />
        <Route path="/profile/me" component={Profile} />
        <Route path="/trending" component={Trending} />
        <Route path="/search" component={Search} />
        <Route path="/" component={() => <div className="p-8 text-center text-xl">Loading...</div>} />
        <Route component={NotFound} />
      </Switch>
    </MainLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
