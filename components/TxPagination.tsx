'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { pageNumbers } from '@/lib/pagination'

/** 链接式分页：跟随当前 URL 筛选参数，只替换 page */
function TxPaginationInner({ totalPages }: { totalPages: number }) {
  const sp = useSearchParams()
  const page = Number(sp.get('page')) || 1
  if (totalPages <= 1) return null

  function href(p: number) {
    const next = new URLSearchParams(sp.toString())
    if (p <= 1) next.delete('page')
    else next.set('page', String(p))
    const qs = next.toString()
    return qs ? `/transactions?${qs}` : '/transactions'
  }

  const items = pageNumbers(page, totalPages)
  return (
    <div className="pagination flex flex-wrap items-center justify-center gap-1.5 pt-1 text-sm">
      {page > 1 && (
        <>
          <Link href={href(1)} className="page_link rounded-lg border border-neutral-300 px-3 py-1.5 hover:bg-neutral-50">
            首页
          </Link>
          <Link href={href(page - 1)} className="page_link rounded-lg border border-neutral-300 px-3 py-1.5 hover:bg-neutral-50">
            上一页
          </Link>
        </>
      )}
      {items.map((item, i) =>
        item === 'ellipsis' ? (
          <span key={`e${i}`} className="page_indicator px-1 text-neutral-400">…</span>
        ) : (
          <Link
            key={item}
            href={href(item)}
            aria-current={item === page ? 'page' : undefined}
            aria-label={`第 ${item} 页`}
            className={
              item === page
                ? 'min-w-8 rounded-lg bg-blue-600 px-2 py-1.5 text-center text-xs font-medium text-white'
                : 'page_link min-w-8 rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-center text-xs text-neutral-700 hover:bg-neutral-50'
            }
          >
            {item}
          </Link>
        ),
      )}
      {page < totalPages && (
        <>
          <Link href={href(page + 1)} className="page_link rounded-lg border border-neutral-300 px-3 py-1.5 hover:bg-neutral-50">
            下一页
          </Link>
          <Link href={href(totalPages)} className="page_link rounded-lg border border-neutral-300 px-3 py-1.5 hover:bg-neutral-50">
            末页
          </Link>
        </>
      )}
    </div>
  )
}

export function TxPagination({ totalPages }: { totalPages: number }) {
  return (
    <Suspense fallback={null}>
      <TxPaginationInner totalPages={totalPages} />
    </Suspense>
  )
}
