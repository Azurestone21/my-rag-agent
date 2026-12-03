import { Button } from '@/components/ui/button'
import type { ChatSessionListItem } from '@my-rag-agent/shared'
import { Columns2 } from 'lucide-react'

interface ChatSessionProps {
  sessionId: string
  list: ChatSessionListItem[]
  toggleCollapsed: () => void
  onSelectSession: (sessionId: string) => void
}

export default function ChatSession({
  sessionId,
  list,
  toggleCollapsed,
  onSelectSession,
}: ChatSessionProps) {

  return (
    <div className="w-full h-screen flex flex-col gap-4 px-4 py-4 bg-panel overflow-hidden">
      <header className="flex items-center justify-between h-9">
        {/* <h2 className="text-2xl font-bold text-text-main">MyChat</h2> */}
        {/* 展开收起 */}
        <div onClick={toggleCollapsed}>
          <Columns2 className="text-text-muted size-5" />
        </div>
      </header>

      <div className="w-full">
        <Button
          variant="outline"
          className="w-full border-gray-300"
          onClick={() => onSelectSession('')}
        >
          开启新会话
        </Button>
      </div>

      <div className="w-full h-full flex flex-col overflow-y-auto hide-scrollbar">
        {list?.map((item) => (
          <div
            key={item.sessionId}
            className={`${sessionId === item.sessionId ? 'bg-accent' : 'bg-panel'} hover:bg-gray-100 h-10 px-2 text-text-main rounded-md flex items-center justify-start shrink-0 space-y-4 cursor-pointer`}
            onClick={() => onSelectSession(item.sessionId)}
          >
            <div className="text-sm">{item.title}</div>
          </div>
        ))}
      </div>
      <footer>
        <div className="w-full h-12"></div>
      </footer>
    </div>
  )
}
