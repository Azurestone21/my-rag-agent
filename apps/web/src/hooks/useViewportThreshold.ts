import { useEffect, useRef, useState } from 'react'

interface UseViewportThresholdOptions {
  /** 目标尺寸阈值（像素） */
  threshold: number
  /** 防抖延迟（毫秒），默认 200ms */
  debounceDelay?: number
}

interface ViewportThresholdState {
  /** 当前窗口宽度是否大于等于阈值 */
  isExpanded: boolean
  /** 当前窗口宽度是否小于阈值 */
  isCollapsed: boolean
  /** 最近一次触发变化时的方向：'expand'（放大触发）或 'collapse'（缩小触发） */
  triggerDirection: 'expand' | 'collapse' | null
}

export function useViewportThreshold({
  threshold,
  debounceDelay = 200,
}: UseViewportThresholdOptions): ViewportThresholdState {
  // 初始状态判断（兼容 SSR）
  const getInitialState = () => {
    if (typeof window === 'undefined') return false
    return window.innerWidth >= threshold
  }

  const [state, setState] = useState<ViewportThresholdState>({
    isExpanded: getInitialState(),
    isCollapsed: !getInitialState(),
    triggerDirection: null,
  })

  const prevWidth = useRef(
    typeof window !== 'undefined' ? window.innerWidth : 0,
  )
  const timeoutRef = useRef<any | null>(null)

  useEffect(() => {
    const handleResize = () => {
      // 清除上一次的定时器（防抖）
      if (timeoutRef.current) clearTimeout(timeoutRef.current)

      timeoutRef.current = setTimeout(() => {
        const currentWidth = window.innerWidth

        // 判断当前状态
        const currentlyExpanded = currentWidth >= threshold
        const previouslyExpanded = prevWidth.current >= threshold

        // 如果跨越了阈值（状态发生了改变）
        if (currentlyExpanded !== previouslyExpanded) {
          const isGrowing = currentWidth > prevWidth.current

          setState({
            isExpanded: currentlyExpanded,
            isCollapsed: !currentlyExpanded,
            // 记录触发方向
            triggerDirection: isGrowing ? 'expand' : 'collapse',
          })

          // 如果你需要在这里执行副作用（比如打点、发请求），可以加个回调
          // onTrigger?.(isGrowing ? 'expand' : 'collapse');
        }

        // 更新历史宽度
        prevWidth.current = currentWidth
      }, debounceDelay)
    }

    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [threshold, debounceDelay])

  return state
}
