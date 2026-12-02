import * as React from 'react'
import { useState, useMemo, useCallback, useEffect } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export interface Column<T> {
  key?: keyof T | string
  title: React.ReactNode
  render?: (record: T, index: number) => React.ReactNode
  align?: 'left' | 'center' | 'right'
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  loading?: boolean
  pageSize?: number
  havePrev?: boolean
  haveNext?: boolean
  pageNum?: number
  total?: number
  onPageChange?: (pageNum: number) => void

  selectable?: 'multi' | 'single'
  selectionKey?: keyof T
  selectedKeys?: Array<string | number>
  onSelectionChange?: (keys: Array<string | number>, rows: T[]) => void
}

export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  pageSize = 10,
  havePrev = false,
  haveNext = true,
  pageNum: externalPageNum,
  total: externalTotal,
  onPageChange,

  selectable,
  selectionKey = 'id' as keyof T,
  selectedKeys: externalSelectedKeys,
  onSelectionChange,
}: DataTableProps<T>) {
  const [internalPageNum, setInternalPageNum] = useState(1)
  const [internalSelectedKeys, setInternalSelectedKeys] = useState<
    Array<string | number>
  >([])

  const isControlled = externalPageNum !== undefined
  const currentPage = isControlled ? externalPageNum : internalPageNum

  const selectedKeys =
    externalSelectedKeys !== undefined
      ? externalSelectedKeys
      : internalSelectedKeys

  const isMulti = selectable === 'multi'

  const getRowKey = useCallback(
    (row: T): string | number => row[selectionKey] as string | number,
    [selectionKey],
  )

  const currentData = useMemo(() => {
    if (isControlled) return data
    const firstPageIndex = (currentPage - 1) * pageSize
    const lastPageIndex = firstPageIndex + pageSize
    return data.slice(firstPageIndex, lastPageIndex)
  }, [data, currentPage, pageSize, isControlled])

  const totalPages =
    Math.ceil(
      (isControlled ? (externalTotal ?? data.length) : data.length) / pageSize,
    ) || 1

  const displayTotal = isControlled ? (externalTotal ?? 0) : data.length

  const goPrev = () => {
    if (isControlled && onPageChange) {
      onPageChange(currentPage - 1)
    } else {
      setInternalPageNum((p) => Math.max(1, p - 1))
    }
  }

  const goNext = () => {
    if (isControlled && onPageChange) {
      onPageChange(currentPage + 1)
    } else {
      setInternalPageNum((p) => Math.min(totalPages, p + 1))
    }
  }

  const commitSelection = useCallback(
    (keys: Array<string | number>) => {
      if (externalSelectedKeys === undefined) {
        setInternalSelectedKeys(keys)
      }
      if (onSelectionChange) {
        const rows = data.filter((row) => keys.includes(getRowKey(row)))
        onSelectionChange(keys, rows)
      }
    },
    [externalSelectedKeys, onSelectionChange, data, getRowKey],
  )

  const handleRowToggle = useCallback(
    (row: T) => {
      const key = getRowKey(row)
      if (isMulti) {
        const exists = selectedKeys.includes(key)
        const next = exists
          ? selectedKeys.filter((k) => k !== key)
          : [...selectedKeys, key]
        commitSelection(next)
      } else {
        commitSelection(selectedKeys[0] === key ? [] : [key])
      }
    },
    [isMulti, selectedKeys, getRowKey, commitSelection],
  )

  const currentPageKeys = useMemo(
    () => currentData.map(getRowKey),
    [currentData, getRowKey],
  )

  const currentPageAllSelected =
    currentData.length > 0 &&
    currentPageKeys.every((k) => selectedKeys.includes(k))

  const currentPageSomeSelected =
    currentPageKeys.some((k) => selectedKeys.includes(k)) &&
    !currentPageAllSelected

  const handleToggleAllCurrentPage = useCallback(() => {
    if (!isMulti) return
    const currentPageSet = new Set(currentPageKeys)
    let next: Array<string | number>
    if (currentPageAllSelected) {
      next = selectedKeys.filter((k) => !currentPageSet.has(k))
    } else {
      const merged = new Set([...selectedKeys, ...currentPageKeys])
      next = Array.from(merged)
    }
    commitSelection(next)
  }, [
    isMulti,
    currentPageKeys,
    currentPageAllSelected,
    selectedKeys,
    commitSelection,
  ])

  const handleClearAll = useCallback(() => {
    commitSelection([])
  }, [commitSelection])

  useEffect(() => {
    if (externalSelectedKeys === undefined) return
  }, [externalSelectedKeys])

  return (
    <div className="space-y-4">
      {selectable && selectedKeys.length > 0 && (
        <div className="flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm">
          <span className="text-muted-foreground">
            已选{' '}
            <span className="font-medium text-foreground">
              {selectedKeys.length}
            </span>{' '}
            项
          </span>
          {isMulti && (
            <button
              className="ml-2 text-xs text-primary hover:underline"
              onClick={handleClearAll}
            >
              清空选择
            </button>
          )}
        </div>
      )}

      <div className="bg-card rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              {selectable && (
                <TableHead className="w-10 whitespace-nowrap bg-muted">
                  {isMulti ? (
                    <input
                      type="checkbox"
                      checked={currentPageAllSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = currentPageSomeSelected
                      }}
                      onChange={handleToggleAllCurrentPage}
                      className="size-4 cursor-pointer accent-primary"
                    />
                  ) : null}
                </TableHead>
              )}
              {columns.map((col, index) => (
                <TableHead
                  key={(col.key as string) || index}
                  className={cn(
                    'whitespace-nowrap bg-muted px-4',
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                        ? 'text-center'
                        : '',
                  )}
                >
                  {col.title}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: pageSize }).map((_, rowIndex) => (
                <TableRow key={rowIndex}>
                  {selectable && <TableCell />}
                  {columns.map((_, colIndex) => (
                    <TableCell key={colIndex}>
                      <Skeleton className="h-4 w-[80%]" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : currentData.length > 0 ? (
              currentData.map((record, rowIndex) => {
                const rowKey = getRowKey(record)
                const rowChecked = selectedKeys.includes(rowKey)
                return (
                  <TableRow key={rowKey ?? rowIndex}>
                    {selectable && (
                      <TableCell>
                        <input
                          type={isMulti ? 'checkbox' : 'radio'}
                          name="data-table-selection"
                          checked={rowChecked}
                          onChange={() => handleRowToggle(record)}
                          className="size-4 cursor-pointer accent-primary"
                        />
                      </TableCell>
                    )}
                    {columns.map((col, colIndex) => (
                      <TableCell
                        key={(col.key as string) || colIndex}
                        className={
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                              ? 'text-center'
                              : ''
                        }
                      >
                        {col.render
                          ? col.render(record, rowIndex) ?? '-'
                          : col.key
                            ? (record[col.key as keyof T] as React.ReactNode) ?? '-'
                            : '-'}
                      </TableCell>
                    ))}
                  </TableRow>
                )
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="h-24 text-center text-muted-foreground"
                >
                  暂无数据
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* 分页控制区 */}
      <div className="flex items-center justify-between px-2">
        <div className="text-sm text-muted-foreground">
          共 {displayTotal} 条数据
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={goPrev}
            disabled={currentPage === 1 || loading || !havePrev}
          >
            上一页
          </Button>
          <div className="text-sm font-medium">
            {currentPage} / {totalPages}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={goNext}
            disabled={currentPage === totalPages || loading || !haveNext}
          >
            下一页
          </Button>
        </div>
      </div>
    </div>
  )
}
