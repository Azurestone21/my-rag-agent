export const CHAT_ROLE = {
  ASSISTANT: 'assistant',
  USER: 'user',
}

export type ChatRole = (typeof CHAT_ROLE)[keyof typeof CHAT_ROLE]
