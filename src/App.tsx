import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { Layout } from '@/components/layout/Layout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { HomePage } from '@/pages/HomePage';
import { EventsPage } from '@/pages/EventsPage';
import { EventDetailPage } from '@/pages/EventDetailPage';
import { OrganizationsPage } from '@/pages/OrganizationsPage';
import { OrganizationDetailPage } from '@/pages/OrganizationDetailPage';
import { VolunteersPage } from '@/pages/VolunteersPage';
import { RatingPage } from '@/pages/RatingPage';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
} from '@/pages/AuthPages';
import { VolunteerDashboardPage } from '@/pages/VolunteerDashboardPage';
import { OrganizationDashboardPage } from '@/pages/OrganizationDashboardPage';
import { FounderPortalPage } from '@/pages/FounderPortalPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { CertificatePage } from '@/pages/CertificatePage';
import { VerifyCertificatePage } from '@/pages/VerifyCertificatePage';
import { NotFoundPage, PrivacyPolicyPage, TermsPage } from '@/pages/LegalPages';

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <Layout>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/events/:slug" element={<EventDetailPage />} />
                <Route path="/organizations" element={<OrganizationsPage />} />
                <Route path="/organizations/:slug" element={<OrganizationDetailPage />} />
                <Route
                  path="/volunteers"
                  element={
                    <ProtectedRoute allowedRoles={['organization']}>
                      <VolunteersPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/rating" element={<RatingPage />} />

                <Route path="/certificates/:code" element={<CertificatePage />} />
                <Route path="/verify" element={<VerifyCertificatePage />} />
                <Route path="/verify/:code" element={<VerifyCertificatePage />} />

                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />

                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute>
                      <NotificationsPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/dashboard/volunteer"
                  element={
                    <ProtectedRoute allowedRoles={['volunteer']}>
                      <VolunteerDashboardPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/dashboard/organization"
                  element={
                    <ProtectedRoute allowedRoles={['organization']}>
                      <OrganizationDashboardPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="/founder" element={<FounderPortalPage />} />
                <Route path="/admin" element={<FounderPortalPage />} />

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Layout>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
