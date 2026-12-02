import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface Option {
  value: any
  name: string
}

interface CustomSelectProps {
  list: Option[]
  placeholder?: string
  mode?: 'single' | 'multi'
  emptyText?: string
}

interface CustomSelectSingleProps extends CustomSelectProps {
  mode?: 'single'
  value: any
  setValue: (value: any) => void
}

interface CustomSelectMultiProps extends CustomSelectProps {
  mode: 'multi'
  values: any[]
  setValues: (values: any[]) => void
}

export type CustomSelectPropsUnion =
  CustomSelectSingleProps | CustomSelectMultiProps

export const CustomSelect = (props: CustomSelectPropsUnion) => {
  const { list, placeholder = '请选择', emptyText = '暂无数据' } = props

  // === 单选模式 ===
  if (props.mode !== 'multi') {
    const { value, setValue } = props
    return (
      <Select value={value} onValueChange={setValue}>
        <SelectTrigger className="w-48 bg-white">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {list.length === 0 ? (
            <div className="px-2 py-1 text-sm text-muted-foreground">
              {emptyText}
            </div>
          ) : (
            list.map((doc) => (
              <SelectItem key={doc.value} value={doc.value}>
                {doc.name}
              </SelectItem>
            ))
          )}
        </SelectContent>
      </Select>
    )
  }

  // === 多选模式 ===
  const { values, setValues } = props
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{
    top: number
    left: number
    width: number
  } | null>(null)

  const updatePos = () => {
    if (!triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    setPos({ top: rect.bottom + 4, left: rect.left, width: rect.width })
  }

  const openPopup = () => {
    updatePos()
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const handleClickOutside = (e: MouseEvent) => {
      const t = e.target as Node
      if (triggerRef.current?.contains(t) || popupRef.current?.contains(t))
        return
      setOpen(false)
    }
    const handleScrollOrResize = () => open && updatePos()

    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
    }
  }, [open])

  const toggle = (value: string) => {
    if (values.includes(value)) {
      setValues(values.filter((v) => v !== value))
    } else {
      setValues([...values, value])
    }
  }

  const toggleAll = () => {
    if (values.length === list.length) {
      setValues([])
    } else {
      setValues(list.map((o) => o.value))
    }
  }

  const displayText =
    values.length === 0
      ? placeholder
      : values.length <= 2
        ? values
            .map((v) => list.find((o) => o.value === v)?.name ?? v)
            .join('、')
        : `已选 ${values.length} 项`

  const allChecked = list.length > 0 && values.length === list.length
  const someChecked = values.length > 0 && !allChecked

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openPopup())}
        className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors hover:bg-accent focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span
          className={cn(
            'truncate',
            values.length === 0 ? 'text-muted-foreground' : 'text-foreground',
          )}
        >
          {displayText}
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={cn(
            'ml-2 h-4 w-4 shrink-0 opacity-50 transition-transform',
            open && 'rotate-180',
          )}
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={popupRef}
            className="fixed z-9999 max-h-64 overflow-y-auto rounded-md border bg-popover p-1 shadow-md"
            style={{
              top: pos.top,
              left: pos.left,
              width: pos.width,
              pointerEvents: 'auto',
            }}
          >
            {list.length === 0 ? (
              <div className="px-2 py-1 text-sm text-muted-foreground">
                {emptyText}
              </div>
            ) : (
              <>
                {/* 全选项 */}
                <div
                  className="flex cursor-pointer select-none items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent"
                  onClick={toggleAll}
                >
                  <input
                    type="checkbox"
                    checked={allChecked}
                    readOnly
                    ref={(el) => {
                      if (el) el.indeterminate = someChecked
                    }}
                    // pointer-events-none 让点击穿透给外层 div
                    className="pointer-events-none size-4 accent-primary"
                  />
                  <span className="font-medium">全选</span>
                </div>

                <div className="my-1 border-t" />

                {/* 列表项 */}
                {list.map((item) => (
                  <div
                    key={item.value}
                    className="flex cursor-pointer select-none items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent"
                    onClick={() => toggle(item.value)}
                  >
                    <input
                      type="checkbox"
                      readOnly
                      checked={values.includes(item.value)}
                      // pointer-events-none 让点击穿透给外层 div
                      className="pointer-events-none size-4 accent-primary"
                    />
                    <span>{item.name}</span>
                  </div>
                ))}
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}
