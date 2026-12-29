import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AppShell } from "@/components/layout/AppShell";
import Auth from "./pages/Auth";
import AuthCallback from "./pages/AuthCallback";
import Onboarding from "./pages/Onboarding";
import ResetPassword from "./pages/ResetPassword";
import Home from "./pages/Home";
import Plan from "./pages/Plan";
import Trainings from "./pages/Trainings";
import TrainingGroupPage from "./pages/TrainingGroupPage";
import TrainingLevelPage from "./pages/TrainingLevelPage";
import TrainingDetail from "./pages/TrainingDetail";
import CompleteSession from "./pages/CompleteSession";
import Game from "./pages/Game";
import GameSituations from "./pages/GameSituations";
import GameSituation from "./pages/GameSituation";
import GameTips from "./pages/GameTips";
import GameMatchDay from "./pages/GameMatchDay";
import Progress from "./pages/Progress";
import Leaderboard from "./pages/Leaderboard";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import AdminTrainingForm from "./pages/AdminTrainingForm";
import Subscription from "./pages/Subscription";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import Refund from "./pages/Refund";
import DeleteAccount from "./pages/DeleteAccount";
import Pricing from "./pages/Pricing";
import Checkout from "./pages/Checkout";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <LanguageProvider>
          <AuthProvider>
            <Routes>
              <Route path="/auth" element={<Auth />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              <Route path="/callback" element={<AuthCallback />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              {/* Public legal & pricing pages — must remain accessible without authentication for Paddle compliance */}
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/refund" element={<Refund />} />
              {/* O Google Play pede um endereço público que explique como apagar a conta */}
              <Route path="/delete-account" element={<DeleteAccount />} />
              <Route path="/pricing" element={<Pricing />} />
              {/* Public checkout entry point — used when iOS opens the web checkout in Safari */}
              <Route path="/checkout" element={<Checkout />} />
              <Route element={<AppShell />}>
                <Route path="/" element={<Home />} />
                <Route path="/plan" element={<Plan />} />
                <Route path="/onboarding" element={<Onboarding />} />
                <Route path="/trainings" element={<Trainings />} />
                <Route path="/trainings/group/:group" element={<TrainingGroupPage />} />
                <Route path="/trainings/level/:level" element={<TrainingLevelPage />} />
                <Route path="/trainings/:id" element={<TrainingDetail />} />
                <Route path="/trainings/:id/complete" element={<CompleteSession />} />
                <Route path="/game" element={<Game />} />
                <Route path="/game/situations" element={<GameSituations />} />
                <Route path="/game/situations/:id" element={<GameSituation />} />
                <Route path="/game/tips" element={<GameTips />} />
                <Route path="/game/match-day" element={<GameMatchDay />} />
                <Route path="/progress" element={<Progress />} />
                <Route path="/progress/leaderboard" element={<Leaderboard />} />
                {/* O ranking passou para dentro do Progresso; o endereço antigo continua a funcionar */}
                <Route path="/leaderboard" element={<Navigate to="/progress/leaderboard" replace />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/admin/trainings/:id" element={<AdminTrainingForm />} />
                <Route path="/subscription" element={<Subscription />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AuthProvider>
        </LanguageProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
