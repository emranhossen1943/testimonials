import { createBrowserRouter, Navigate } from 'react-router'
import { RequireUser } from './components/RequireUser'
import { AccountPage } from './pages/AccountPage'
import { ConfirmEmailChangePage, ConfirmEmailPage } from './pages/auth/ConfirmEmailPage'
import { LoginPage } from './pages/auth/LoginPage'
import { ForgotPasswordPage, ResetPasswordPage } from './pages/auth/PasswordResetPages'
import { RegisterPage } from './pages/auth/RegisterPage'
import { BillingPage } from './pages/BillingPage'
import { BillingSuccessPage } from './pages/BillingSuccessPage'
import { DashboardPage } from './pages/DashboardPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PublicSpacePage } from './pages/PublicSpacePage'
import { InboxPage } from './pages/spaces/InboxPage'
import { EmbedBuilderPage } from './pages/spaces/EmbedBuilderPage'
import { EditSpacePage, NewSpacePage, SpaceCreatedPage } from './pages/spaces/SpacePages'
import { SpacesPage } from './pages/SpacesPage'

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  { path: '/s/:slug', element: <PublicSpacePage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/confirm-email', element: <ConfirmEmailPage /> },
  { path: '/confirm-email-change', element: <ConfirmEmailChangePage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  {
    element: <RequireUser />,
    children: [
      { path: '/dashboard', element: <DashboardPage /> },
      { path: '/spaces', element: <SpacesPage /> },
      { path: '/spaces/new', element: <NewSpacePage /> },
      { path: '/spaces/:id/created', element: <SpaceCreatedPage /> },
      { path: '/spaces/:id/inbox', element: <InboxPage /> },
      { path: '/spaces/:id/edit', element: <EditSpacePage /> },
      { path: '/spaces/:id/embed', element: <EmbedBuilderPage /> },
      { path: '/billing', element: <BillingPage /> },
      { path: '/billing/success', element: <BillingSuccessPage /> },
      { path: '/account', element: <AccountPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
