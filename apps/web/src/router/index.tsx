import { createBrowserRouter, Navigate } from 'react-router-dom'
import AppLayout from '@/components/layout/AppLayout'
import AuthPage from '@/pages/Auth'
import KnowledgeBase from '@/pages/admin/knowledgeBase'
import ProtectedRoute from '@/components/common/ProtectedRoute'
import KnowledgeDetail from '@/pages/admin/knowledgeDetail/index'
import ChatIndexPage from '@/pages/chat/index'
import UsersManage from '@/pages/admin/users/manage'
import WorkspacesManage from '@/pages/admin/workspaces/manage'
import WorkspaceMemberManage from '@/pages/admin/workspaceMember/manage'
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
      { path: 'users', element: <UsersManage /> },
      { path: 'workspaces', element: <WorkspacesManage /> },
      { path: 'workspace-members', element: <WorkspaceMemberManage /> },
      { path: 'chat', element: <ChatIndexPage /> },
      { path: 'knowledge-base', element: <KnowledgeBase /> },
      { path: 'knowledge-base/detail/:id', element: <KnowledgeDetail /> },
      { path: 'knowledge-base/upload', element: <UploadWizard /> },
    ],
  },
])
