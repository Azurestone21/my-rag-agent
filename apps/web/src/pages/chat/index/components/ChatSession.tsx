import { Button } from '@/components/ui/button'
import { Columns2 } from 'lucide-react'

interface ChatSessionProps {
  toggleCollapsed: () => void
  onSelectSession: (sessionId: string) => void
}

export default function ChatSession({
  toggleCollapsed,
  onSelectSession,
}: ChatSessionProps) {
  const sessions = [
    {
      id: '1',
      name: 'Session 1',
    },
    {
      id: '2',
      name: 'Session 2',
    },
  ]
  const currentSession = sessions[0]

  return (
    <div className="w-full h-screen flex flex-col gap-4 px-4 py-4 bg-[gray_100] overflow-hidden">
      <header className="flex items-center justify-between">
        {/* <h2 className="text-2xl font-bold text-text-main">MyChat</h2> */}
        {/* 展开收起 */}
        <div onClick={toggleCollapsed}>
          <Columns2 className="text-text-muted size-5" />
        </div>
      </header>

      <div className="w-full">
        <Button
          variant="outline"
          className="w-full border-transparent"
          onClick={() => onSelectSession('')}
        >
          开启新会话
        </Button>
      </div>

      <div className="w-full h-full flex flex-col gap-2 overflow-y-auto hide-scrollbar">
        {sessions.map((item) => (
          <div
            key={item.id}
            className={`${currentSession.id === item.id ? 'bg-panel' : 'bg-accent'} hover:bg-panel h-8 px-2 text-text-main font-bold rounded-md flex items-center justify-start shrink-0 space-y-4`}
            onClick={() => onSelectSession(item.id)}
          >
            <div className="text-sm font-bold">{item.name}</div>
          </div>
        ))}
      </div>
      <footer>
        <div className="w-full h-12"></div>
      </footer>
    </div>
  )
}
