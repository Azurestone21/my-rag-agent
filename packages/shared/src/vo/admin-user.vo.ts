import type { Role } from "../constants/user"
import type { WorkspaceRole } from "../constants/workspace"

export interface AdminUserVo {
  id: number
  username: string
  email: string
  role: Role
  status: number // 1: 正常, 2: 冻结
  workspaces: {
    id: string
    name: string
    role: WorkspaceRole; // 在部门里的角色
  }[]
  createdAt: string
}