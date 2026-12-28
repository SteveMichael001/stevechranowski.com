import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route } from "react-router-dom";
import { PageTitle } from "@/components/PageTitle";
import { ScrollManager } from "@/components/ScrollManager";
import Index from "./pages/Index";
import BlogPost from "./pages/BlogPost";
import BlogTag from "./pages/BlogTag";
import DailyDeposits from "./pages/DailyDeposits";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <PageTitle />
      <ScrollManager />
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/blog/tag/:tag" element={<BlogTag />} />
        <Route path="/daily-deposits" element={<DailyDeposits />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
