import { Switch, Route, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Prepare from "@/pages/Prepare";
import Script from "@/pages/Script";
import Interview from "@/pages/Interview";
import Summary from "@/pages/Summary";
import Library from "@/pages/Library";
import SessionRedirect from "@/pages/SessionRedirect";
import Settings from "@/pages/Settings";
import PreComm from "@/pages/PreComm";
import Visualize from "@/pages/Visualize";

function AppRouter() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/library" component={Library} />
      <Route path="/settings" component={Settings} />
      <Route path="/session/:id/prepare" component={Prepare} />
      <Route path="/session/:id/precomm" component={PreComm} />
      <Route path="/session/:id/script" component={Script} />
      <Route path="/session/:id/interview" component={Interview} />
      <Route path="/session/:id/visualize" component={Visualize} />
      <Route path="/session/:id/summary" component={Summary} />
      <Route path="/session/:id" component={SessionRedirect} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router hook={useHashLocation}>
          <AppRouter />
        </Router>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
