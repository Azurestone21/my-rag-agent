import { useEffect, useState } from 'react'
import ChatPanel from './components/ChatPanel'
import ChatSession from './components/ChatSession'
import { CirclePlus, Columns2 } from 'lucide-react'
import { useWindowSize } from '@/hooks/useWindowSize'
import { useViewportThreshold } from '@/hooks/useViewportThreshold'
import { useAuthStore } from '@/store/auth'
import { useChatStore } from '@/store/chat'

export default function ChatIndexPage() {
  const criticalPoint = 768
  const { width } = useWindowSize()
  const { isExpanded } = useViewportThreshold({
    threshold: criticalPoint,
    debounceDelay: 150,
  })
  const [isCollapsed, setIsCollapsed] = useState(false)

  const currentWorkspace = useAuthStore((state) => state.currentWorkspace)
  const getSessionList = useChatStore((state) => state.getSessionList)
  const sessionId = useChatStore((state) => state.sessionId)
  const sessionList = useChatStore((state) => state.sessionList)

  useEffect(() => {
    void getSessionList(1)
  }, [getSessionList, currentWorkspace])

  useEffect(() => {
    setIsCollapsed(true)
  }, [isExpanded])

  const isMobile = width < criticalPoint
  const toggleCollapsed = () => setIsCollapsed((isCollapsed) => !isCollapsed)
  const isMobileOpen = isMobile && !isCollapsed

  return (
    <div className="relative w-full h-screen bg-white flex items-start gap-4 overflow-x-auto hide-scrollbar">
      {!isCollapsed ? (
        <div
          style={
            isMobileOpen
              ? {
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                  top: '0',
                  left: '0',
                  backgroundColor: 'rgba(0, 0, 0, 0.4)',
                  pointerEvents: 'auto',
                  zIndex: 10,
                }
              : {}
          }
          onClick={toggleCollapsed}
        >
          <aside
            className="w-72 shrink-0 space-y-4 flex flex-col"
            style={
              isMobileOpen
                ? {
                    position: 'absolute',
                    top: '0',
                    left: '0',
                    zIndex: 10,
                  }
                : {}
            }
            onClick={(e) => {
              e.stopPropagation()
            }}
          >
            <ChatSession
              sessionId={sessionId}
              list={sessionList}
              onSelectSession={(id) => {
                useChatStore.setState({ sessionId: id })
              }}
              toggleCollapsed={toggleCollapsed}
            />
          </aside>
        </div>
      ) : (
        <div className="w-fit h-7.5 px-2 bg-gray-100 rounded-md absolute top-4 left-4 flex items-center justify-center gap-2">
          <div onClick={() => {}}>
            <CirclePlus className="text-text-muted size-5" />
          </div>
          <div onClick={toggleCollapsed}>
            <Columns2 className="text-text-muted size-5" />
          </div>
        </div>
      )}

      <div className="flex-1 h-full min-w-100">
        <ChatPanel sessionId={sessionId} />
      </div>

      {/* <aside className="flex w-72 h-full shrink-0 flex-col">
        <SourcesPanel />
      </aside> */}
    </div>
  )
}
