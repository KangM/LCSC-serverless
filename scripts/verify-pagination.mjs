/**
 * scripts/verify-pagination.mjs — 页码生成回归验证
 *
 * 规则：总页数 ≤7 全展开；更多时两端固定 1 和末页、当前页前后各展开一页，
 * 中间缺口 ≥2 页才用省略号（只差一页就直接显示那一页）。
 *
 * 跑法: node --experimental-strip-types scripts/verify-pagination.mjs
 */
import assert from 'node:assert/strict'
import { pageNumbers } from '../lib/pagination.ts'

const cases = [
  // [page, totalPages, 期望]
  [1, 1, []],
  [1, 5, [1, 2, 3, 4, 5]],
  [3, 7, [1, 2, 3, 4, 5, 6, 7]],
  // 8 页：当前页靠中间时窗口覆盖到末页前一页，整列全展开
  [1, 8, [1, 2, 3, 'ellipsis', 8]],
  [4, 8, [1, 2, 3, 4, 5, 6, 7, 8]],
  // 10 页：头 / 中 / 尾三种缺口
  [1, 10, [1, 2, 3, 'ellipsis', 10]],
  [3, 10, [1, 2, 3, 4, 5, 'ellipsis', 10]],
  [5, 10, [1, 2, 3, 4, 5, 6, 7, 'ellipsis', 10]],
  [8, 10, [1, 'ellipsis', 6, 7, 8, 9, 10]],
  [10, 10, [1, 'ellipsis', 8, 9, 10]],
  // 越界页码按首尾收敛，不产生异常页码
  [0, 10, [1, 2, 3, 'ellipsis', 10]],
  [99, 10, [1, 'ellipsis', 8, 9, 10]],
]

for (const [page, totalPages, expected] of cases) {
  const actual = pageNumbers(page, totalPages)
  assert.deepEqual(actual, expected, `pageNumbers(${page}, ${totalPages})`)
}

// 所有返回的真实页码都在 1..totalPages 内，且严格递增
for (let total = 2; total <= 60; total++) {
  for (let page = 1; page <= total; page++) {
    const items = pageNumbers(page, total)
    const nums = items.filter((x) => x !== 'ellipsis')
    assert.ok(nums.includes(1) && nums.includes(total), `首尾缺失 total=${total} page=${page}`)
    assert.ok(nums.includes(page), `当前页缺失 total=${total} page=${page}`)
    assert.deepEqual(nums, [...new Set(nums)], `页码重复 total=${total} page=${page}`)
    assert.deepEqual(nums, [...nums].sort((a, b) => a - b), `页码乱序 total=${total} page=${page}`)
    assert.ok(nums.every((n) => n >= 1 && n <= total), `页码越界 total=${total} page=${page}`)
    assert.ok(items.filter((x) => x === 'ellipsis').length <= 2, `省略号过多 total=${total} page=${page}`)
  }
}

console.log(`pagination OK — ${cases.length} 组固定用例 + 1..60 页全量遍历`)
