import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
} from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/context/auth-context';
import { ThemeProvider, useTheme } from '@/context/theme-context';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthLayout } from '@/layouts/AuthLayout';
import { AppShell } from '@/layouts/AppShell';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { OidcConsentPage } from '@/pages/oidc/OidcConsentPage';
import { NotFoundPage } from '@/pages/error/NotFoundPage';
import { OverviewPage } from '@/pages/overview/OverviewPage';
import { AccountLayout } from '@/pages/account/AccountLayout';
import { ProfileTab } from '@/pages/account/ProfileTab';
import { PasswordTab } from '@/pages/account/PasswordTab';
import { MfaTab } from '@/pages/account/MfaTab';
import { GrantsTab } from '@/pages/account/GrantsTab';
import { ActivityTab } from '@/pages/account/ActivityTab';
import { DeveloperLayout } from '@/pages/developer/DeveloperLayout';
import { DeveloperPage } from '@/pages/developer/DeveloperPage';
import { ApiKeysTab } from '@/pages/developer/ApiKeysTab';
import { AppDetailLayout } from '@/pages/developer/AppDetailLayout';
import { AppGeneralTab } from '@/pages/developer/AppGeneralTab';
import { AppSecretsTab } from '@/pages/developer/AppSecretsTab';

function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster theme={theme} richColors position="top-center" />;
}

function AuthIndexRedirect() {
  const { search } = useLocation();
  return <Navigate to={{ pathname: '/auth/login', search }} replace />;
}

function LegacyAppEditRedirect() {
  const { appId } = useParams<{ appId: string }>();
  return (
    <Navigate
      to={appId ? `/developer/apps/${appId}/general` : '/developer'}
      replace
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <TooltipProvider>
            <AuthProvider>
              <ThemedToaster />
              <Routes>
                <Route path="/auth" element={<AuthLayout />}>
                  <Route index element={<AuthIndexRedirect />} />
                  <Route path="login" element={<LoginPage />} />
                  <Route path="register" element={<RegisterPage />} />
                </Route>

                <Route path="/oidc/consent" element={<OidcConsentPage />} />

                <Route path="/" element={<AppShell />}>
                  <Route index element={<OverviewPage />} />

                  <Route path="account" element={<AccountLayout />}>
                    <Route
                      index
                      element={<Navigate to="/account/profile" replace />}
                    />
                    <Route path="profile" element={<ProfileTab />} />
                    <Route path="password" element={<PasswordTab />} />
                    <Route path="mfa" element={<MfaTab />} />
                    <Route path="grants" element={<GrantsTab />} />
                    <Route path="activity" element={<ActivityTab />} />
                  </Route>

                  <Route path="developer" element={<DeveloperLayout />}>
                    <Route index element={<DeveloperPage />} />
                    <Route path="keys" element={<ApiKeysTab />} />
                  </Route>

                  <Route
                    path="developer/apps/:appId"
                    element={<AppDetailLayout />}
                  >
                    <Route index element={<Navigate to="general" replace />} />
                    <Route path="general" element={<AppGeneralTab />} />
                    <Route path="secrets" element={<AppSecretsTab />} />
                  </Route>

                  <Route
                    path="user"
                    element={<Navigate to="/account/profile" replace />}
                  />
                  <Route
                    path="security"
                    element={<Navigate to="/account/mfa" replace />}
                  />
                  <Route
                    path="developer/app/edit/:appId"
                    element={<LegacyAppEditRedirect />}
                  />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </AuthProvider>
          </TooltipProvider>
        </MotionConfig>
      </ThemeProvider>
    </BrowserRouter>
  );
}
