import { create } from 'zustand'
import type {
  ChatMessageVo,
  ChatSessionListItem,
  SearchDto,
  ServiceCallVo,
} from '@my-rag-agent/shared'
import { api } from '@/service'
import { chatApi } from '@/service/chat'

const defaultParams: SearchDto = {
  topK: 10,
  minSimilarity: 0.5,
  rerankModel: '0',
  denseWeight: 0.5,
}

type ChatState = {
  params: SearchDto
  setParams: (params: Partial<SearchDto>) => void
  sessionId: string
  sessionList: ChatSessionListItem[]
  messages: ChatMessageVo[]
  loading: boolean
  abortController: AbortController | null

  getSessionList: (pageNum: number) => Promise<void>
  getSessionMessages: (sessionId: string) => Promise<void>
  sendMessage: (
    knowledgeBaseId: string,
    content: string,
    workspaceId?: string,
  ) => Promise<void>
  clearMessages: () => void
  stop: () => void

  serviceCalls: ServiceCallVo[]
  loadServiceCalls: (knowledgeBaseId?: string) => Promise<void>
  createServiceCall: (
    name: string,
    knowledgeBaseId: string,
    topK: number,
  ) => Promise<ServiceCallVo>
  deleteServiceCall: (id: string) => Promise<void>
}

function now(): string {
  return new Date().toISOString()
}

export const useChatStore = create<ChatState>((set, get) => ({
  params: defaultParams,
  setParams: (params) =>
    set((state) => ({ params: { ...state.params, ...params } })),
  sessionId: '',
  sessionList: [],
  messages: [],
  loading: false,
  abortController: null as AbortController | null,
  getSessionList: async (pageNum: number = 1) => {
    const res = await chatApi.getSessionList({ pageNum, pageSize: 100 })
    set({ sessionList: res.list as ChatSessionListItem[] })
  },
  getSessionMessages: async (sessionId: string) => {
    if (!sessionId) {
      return
    }
    const res = await chatApi.getSessionMessages({ sessionId })
    set({ messages: (res || []) as ChatMessageVo[] })
  },
  clearMessages: () => {
    get().abortController?.abort()
    set({ messages: [], loading: false, abortController: null })
  },
  sendMessage: async (knowledgeBaseId, content, workspaceId?: string) => {
    get().abortController?.abort()
    const controller = new AbortController()
    set({ abortController: controller })

    const userMessage: ChatMessageVo = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content,
      createdAt: now(),
    }
    const assistantId = `msg-${Date.now() + 1}`
    const emptyAssistant: ChatMessageVo = {
      id: assistantId,
      role: 'assistant',
      content: '',
      createdAt: now(),
    }
    set((state) => ({
      messages: [...state.messages, userMessage, emptyAssistant],
      loading: true,
    }))

    try {
      const { params } = get()
      await chatApi.stream(
        {
          sessionId: get().sessionId || '',
          workspaceId: workspaceId || '',
          knowledgeBaseId,
          query: content,
          topK: params.topK,
          minSimilarity: params.minSimilarity,
          temperature: 0.3,
        },
        {
          onSessionCreated: (sessionId) => {
            set(() => ({ sessionId }))
          },
          onSources: (sources) => {
            set((state) => ({
              messages: state.messages.map((m) =>
                m.id === assistantId ? { ...m, sources } : m,
              ),
            }))
          },
          onContent: (delta) => {
            set((state) => ({
              messages: state.messages.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + delta } : m,
              ),
            }))
          },
          onDone: () => {
            set({ loading: false, abortController: null })
          },
          onError: () => {
            set((state) => ({
              messages: state.messages.map((m) =>
                m.id === assistantId
                  ? { ...m, content: m.content || '生成失败' }
                  : m,
              ),
              loading: false,
              abortController: null,
            }))
          },
        },
        controller.signal,
      )
    } catch (error) {
      const name =
        error && typeof error === 'object' && 'name' in error
          ? (error as { name: string }).name
          : ''
      if (name === 'AbortError') {
        set({ loading: false, abortController: null })
      } else {
        set({ loading: false, abortController: null })
        throw error
      }
    }
  },
  stop: () => {
    get().abortController?.abort()
    set({ abortController: null })
  },

  // 服务API
  serviceCalls: [],
  loadServiceCalls: async (knowledgeBaseId) => {
    const serviceCalls = await api.serviceCall.list(knowledgeBaseId)
    set({ serviceCalls })
  },
  createServiceCall: async (name, knowledgeBaseId, topK) => {
    const service = await api.serviceCall.create(name, knowledgeBaseId, topK)
    set((state) => ({ serviceCalls: [...state.serviceCalls, service] }))
    return service
  },
  deleteServiceCall: async (id) => {
    await api.serviceCall.delete(id)
    set((state) => ({
      serviceCalls: state.serviceCalls.filter((svc) => svc.id !== id),
    }))
  },
}))
