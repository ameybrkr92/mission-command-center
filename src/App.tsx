import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AppLayout from "@/components/layout/AppLayout";
import DashboardPage from "@/pages/DashboardPage";
import AgentsPage from "@/pages/AgentsPage";
import WorkflowsPage from "@/pages/WorkflowsPage";
import TriggersPage from "@/pages/TriggersPage";
import SkillsPage from "@/pages/SkillsPage";
import OrgChartPage from "@/pages/OrgChartPage";
import MeetingsPage from "@/pages/MeetingsPage";
import LogsPage from "@/pages/LogsPage";
import GovernancePage from "@/pages/GovernancePage";
import AutonomousAgentsPage from "@/pages/AutonomousAgentsPage";
import ApiDocsPage from "@/pages/ApiDocsPage";
import InsightsHub from "@/pages/InsightsHub";
import OrgDashboardPage from "@/pages/OrgDashboardPage";
import ActivityPage from "@/pages/ActivityPage";
import CommunicationPage from "@/pages/CommunicationPage";
import CommandPalette from "@/components/shared/CommandPalette";
import { useRealtimeSync } from "@/hooks/useSupabaseData";
import NotFound from "./pages/NotFound.tsx";

const queryClient = new QueryClient();

const AppContent = () => {
  // Enable global Supabase Realtime sync
  useRealtimeSync();

  return (
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <CommandPalette />
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/agents" element={<AgentsPage />} />
            <Route path="/workflows" element={<WorkflowsPage />} />
            <Route path="/triggers" element={<TriggersPage />} />
            <Route path="/skills" element={<SkillsPage />} />
            <Route path="/org-chart" element={<OrgChartPage />} />
            <Route path="/meetings" element={<MeetingsPage />} />
            <Route path="/logs" element={<LogsPage />} />
            <Route path="/governance" element={<GovernancePage />} />
            <Route path="/autonomous" element={<AutonomousAgentsPage />} />
            <Route path="/api-docs" element={<ApiDocsPage />} />
            <Route path="/insights" element={<InsightsHub />} />
            <Route path="/organization" element={<OrgDashboardPage />} />
            <Route path="/activity" element={<ActivityPage />} />
            <Route path="/communication" element={<CommunicationPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AppContent />
  </QueryClientProvider>
);

export default App;
