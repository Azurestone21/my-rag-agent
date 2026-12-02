import { create } from 'zustand'
import { authApi } from '@/service/auth'
import { TOKEN_KEY, USER_KEY } from '@/constants/stroage.constants'
import { persist } from 'zustand/middleware'
import {
  WORKSPACE_ROLE,
  type LoginDto,
  type LoginVo,
  type RegisterDto,
  type UserInfo,
} from '@my-rag-agent/shared'

interface AuthState {
  token: string | null
  user: UserInfo | null
  currentWorkspace: any | null
  workspaces: any[]
  loading: boolean
  login: (dto: LoginDto) => Promise<LoginVo>
  register: (dto: RegisterDto) => Promise<void>
  logout: () => void
  init: () => void
  setCurrentWorkspace: (workspaceId: string) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      currentWorkspace: null,
      workspaces: [],
      loading: false,

      setCurrentWorkspace: (workspaceId: string) =>
        set({
          currentWorkspace: get().workspaces.find(
            (workspace) => workspace.id === workspaceId,
          ),
        }),

      init: () => {
        const token = localStorage.getItem(TOKEN_KEY)
        const userStr = localStorage.getItem(USER_KEY)
        if (token) {
          set({
            token,
            user: userStr ? (JSON.parse(userStr) as UserInfo) : null,
          })
        }
      },

      login: async (dto: LoginDto) => {
        set({ loading: true })
        try {
          const res = await authApi.login(dto)
          localStorage.setItem(TOKEN_KEY, res.token)
          const user: UserInfo = {
            userId: res.userId,
            username: dto.username,
            role: res.role,
          }
          localStorage.setItem(USER_KEY, JSON.stringify(user))
          const workspaceAdmin = res.workspaces.find(
            (workspace) => workspace.role !== WORKSPACE_ROLE.MEMBER,
          )
          set({
            token: res.token,
            user,
            currentWorkspace: workspaceAdmin,
            workspaces: res.workspaces,
            loading: false,
          })
          return res
        } catch (e) {
          set({ loading: false })
          throw e
        }
      },

      register: async (dto: RegisterDto) => {
        set({ loading: true })
        try {
          await authApi.register(dto)
          set({ loading: false })
        } catch (e) {
          set({ loading: false })
          throw e
        }
      },

      logout: () => {
        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(USER_KEY)
        set({ token: null, user: null })
      },
    }),
    {
      name: 'auth-store',
    },
  ),
)
