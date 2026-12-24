import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WorkspaceProvider } from './context/WorkspaceContext';
import MainLayout from './components/layout/MainLayout';
import ChatbotWidget from './components/chatbot/ChatbotWidget';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

import DashboardPage from './pages/DashboardPage';
import CandidateDatabasePage from './pages/CandidateDatabasePage';
import CandidateProfilePage from './pages/CandidateProfilePage';
import JobsPage from './pages/JobsPage';
import ShortlistsPage from './pages/ShortlistsPage';
import ApplicationsPage from './pages/ApplicationsPage';
import CompanyProfilePage from './pages/CompanyProfilePage';
import RecruitersPage from './pages/RecruitersPage';
import ContactActivityPage from './pages/ContactActivityPage';
import PlansCreditsPage from './pages/PlansCreditsPage';
import NotificationsPage from './pages/NotificationsPage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function RoleIndexRedirect() {
  return <Navigate to="/dashboard" replace />;
}

function NonRecruiterRoute({ children }) {
  const { isRecruiter } = useAuth();
  if (isRecruiter) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <WorkspaceProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Auth Routes */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                {/* Protected Employer Workspace */}
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <MainLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<RoleIndexRedirect />} />
                  <Route path="dashboard" element={<DashboardPage />} />
                  <Route path="candidates" element={<CandidateDatabasePage />} />
                  <Route path="candidates/:id" element={<CandidateProfilePage />} />
                  <Route path="jobs" element={<JobsPage />} />
                  <Route path="shortlists" element={<ShortlistsPage />} />
                  <Route path="applications" element={<ApplicationsPage />} />
                  <Route
                    path="company"
                    element={
                      <NonRecruiterRoute>
                        <CompanyProfilePage />
                      </NonRecruiterRoute>
                    }
                  />
                  <Route
                    path="recruiters"
                    element={
                      <NonRecruiterRoute>
                        <RecruitersPage />
                      </NonRecruiterRoute>
                    }
                  />
                  <Route
                    path="contacts"
                    element={
                      <NonRecruiterRoute>
                        <ContactActivityPage />
                      </NonRecruiterRoute>
                    }
                  />
                  <Route
                    path="plans"
                    element={
                      <NonRecruiterRoute>
                        <PlansCreditsPage />
                      </NonRecruiterRoute>
                    }
                  />
                  <Route
                    path="notifications"
                    element={
                      <NonRecruiterRoute>
                        <NotificationsPage />
                      </NonRecruiterRoute>
                    }
                  />
                  <Route
                    path="settings"
                    element={
                      <NonRecruiterRoute>
                        <SettingsPage />
                      </NonRecruiterRoute>
                    }
                  />
                </Route>

              <Route path="*" element={<Navigate to="/candidates" replace />} />
            </Routes>
            <ChatbotWidget />
          </BrowserRouter>
        </WorkspaceProvider>
      </AuthProvider>
    </ThemeProvider>
    </MotionConfig>
  );
}
