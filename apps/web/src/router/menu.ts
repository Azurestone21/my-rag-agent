import { BookText, LayoutDashboard, MessagesSquare, Users } from 'lucide-react'
import type { ComponentType, SVGProps } from 'react';

export interface MenuItem {
  to: string
  label: string
  icon: ComponentType<SVGProps<SVGSVGElement>>; 
  block?: boolean
}

export const adminMenuItems = [
  { to: '/workspaces', label: '部门管理', icon: LayoutDashboard },
  { to: '/users', label: '用户管理', icon: Users },
]

export const workspaceAdminMenuItems = [
  { to: '/chat', label: '知识问答', icon: MessagesSquare, block: true },
  { to: '/knowledge-base', label: '知识库管理', icon: BookText },
  { to: '/workspace-members', label: '成员管理', icon: Users },
]