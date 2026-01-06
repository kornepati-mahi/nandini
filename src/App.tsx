import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./i18n/config"; // Initialize i18n
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Upload from "./pages/Upload";
import Documents from "./pages/Documents";
import Analysis from "./pages/Analysis";
import Compare from "./pages/Compare";
import Drafting from "./pages/Drafting";
import Validation from "./pages/Validation";
import Audit from "./pages/Audit";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import Calendar from "./pages/Calendar";
import Tasks from "./pages/Tasks";
import Chat from "./pages/Chat";
import Officers from "./pages/Officers";
import TableSetup from "./pages/TableSetup";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/upload" element={<Upload />} />
          <Route path="/dashboard/documents" element={<Documents />} />
          <Route path="/dashboard/analysis" element={<Analysis />} />
          <Route path="/dashboard/compare" element={<Compare />} />
          <Route path="/dashboard/drafting" element={<Drafting />} />
          <Route path="/dashboard/validation" element={<Validation />} />
          <Route path="/dashboard/audit" element={<Audit />} />
          <Route path="/dashboard/settings" element={<Settings />} />
          <Route path="/dashboard/calendar" element={<Calendar />} />
          <Route path="/dashboard/tasks" element={<Tasks />} />
          <Route path="/dashboard/chat" element={<Chat />} />
          <Route path="/dashboard/officers" element={<Officers />} />
          <Route path="/dashboard/setup" element={<TableSetup />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
