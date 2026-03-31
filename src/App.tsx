import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useSettingsStore } from "@/store/settingsStore";
import Onboarding from "@/routes/Onboarding";
import Main from "@/routes/Main";
import Settings from "@/routes/Settings";

function AppRoutes() {
  const { settings, isLoaded } = useSettingsStore();

  if (!isLoaded) {
    return (
      <div
        className="flex items-center justify-center h-full"
        style={{ color: "var(--color-text-secondary)", fontSize: "13px" }}
      >
        Loading...
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          settings.onboardingComplete ? <Main /> : <Navigate to="/onboarding" replace />
        }
      />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/settings" element={<Settings />} />
    </Routes>
  );
}

export default function App() {
  const { loadSettings } = useSettingsStore();

  useEffect(() => {
    loadSettings();
  }, []);

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
