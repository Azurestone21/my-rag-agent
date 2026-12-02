import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '@/components/layout/Sidebar'
import { Toaster } from '@/components/ui/sonner'
import Header from './Header'
import { Roles, WORKSPACE_ROLE } from '@my-rag-agent/shared'
import { useAuthStore } from '@/store/auth'
import { adminMenuItems, workspaceAdminMenuItems } from '@/router/menu'
import { cn } from '@/lib/utils'

export default function AppLayout() {
  const user = useAuthStore((state) => state.user)
  const currentWorkspace = useAuthStore((state) => state.currentWorkspace)

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const showSidebar = currentWorkspace && currentWorkspace?.role !== WORKSPACE_ROLE.MEMBER
  const menuItems =
    user?.role === Roles.Admin ? adminMenuItems : workspaceAdminMenuItems

  return (
    <div className="h-screen flex flex-col">
      <Header />
      <div className="flex flex-1 h-full overflow-hidden">
        {showSidebar && (
          <Sidebar
            menuItems={menuItems}
            collapsed={sidebarCollapsed}
            onToggle={() => setSidebarCollapsed((value) => !value)}
          />
        )}

        <main
          className={cn('min-w-0 flex-1 bg-page flex flex-col', {
            'p-6': showSidebar,
          })}
        >
          <Outlet />
        </main>

        <Toaster richColors />
      </div>
    </div>
  )
}
