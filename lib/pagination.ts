/**
 * 共用的页码生成逻辑：两端固定显示第一页和最后一页，当前页附近展开，
 * 中间的缺口用省略号代替。元件列表（客户端回调）与流水记录（URL 链接）
 * 用同一套规则，避免两个页面翻页时长得不一样。
 *
 * 省略号只在真正跳过 ≥2 页时出现：只差一页时直接把那页显示出来，
 * 否则「1 … 3」这种省略号反而比直接写「1 2 3」更难读。
 */
export type PageItem = number | 'ellipsis'

export function pageNumbers(page: number, totalPages: number): PageItem[] {
  if (totalPages <= 1) return []
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1)

  const current = Math.min(Math.max(1, page), totalPages)
  const left = Math.max(2, current - 2)
  const right = Math.min(totalPages - 1, current + 2)
  const result: PageItem[] = [1]

  if (left > 2) {
    if (left === 3) result.push(2)
    else result.push('ellipsis')
  }
  for (let i = left; i <= right; i++) result.push(i)
  if (right < totalPages - 1) {
    if (right === totalPages - 2) result.push(totalPages - 1)
    else result.push('ellipsis')
  }
  result.push(totalPages)
  return result
}
