import { createBrowserRouter, Navigate } from 'react-router-dom'
import AppLayout from '@/components/layout/AppLayout'
import AuthPage from '@/pages/Auth'
import KnowledgeBase from '@/pages/admin/knowledgeBase'
import ProtectedRoute from '@/components/common/ProtectedRoute'
import KnowledgeDetail from '@/pages/admin/knowledgeDetail/index'
import UploadWizard from '@/pages/admin/knowledgeDetail/UploadWizard'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <AuthPage />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/" replace /> },
      { path: 'knowledge-base', element: <KnowledgeBase /> },
      { path: 'knowledge-base/detail/:id', element: <KnowledgeDetail /> },
      { path: 'knowledge-base/upload', element: <UploadWizard /> },
    ],
  },
])
