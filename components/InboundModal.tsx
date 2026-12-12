'use client'

import { useCallback, useEffect, useState } from 'react'
import { Button, Input, Label, Modal, Badge } from './ui'
import { QrScanModal } from './QrScanModal'
import { OcrModal } from './OcrModal'
import { SearchResultsModal } from './SearchResultsModal'
import { ImageHoverZoom } from './ImageHoverZoom'
import { parseLcscQrCode } from '@/lib/qr'
import { useToast } from './Toast'
import type { ComponentDetail } from '@/lib/lcsc'

/**
 * 元件入库弹窗。
 * 一个输入框智能判断：C 编号 → 精确查询立创；其他关键词 → 打开独立搜索结果窗口（无限滚动）。
 * 另有扫码（立创料盘二维码）与拍照识别（OCR）两条通道。
 */
export function InboundModal({
  open,
  initialPartNumber,
  onClose,
  onDone,
}: {
  open: boolean
  initialPartNumber?: string
  onClose: () => void
  onDone: (partNumber: string) => void
}) {
  const [step, setStep] = useState<'input' | 'confirm'>('input')
  const [keyword, setKeyword] = useState(initialPartNumber ?? '')
  const [detail, setDetail] = useState<ComponentDetail | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [referenceDesignator, setReferenceDesignator] = useState('')
  const [largeComponent, setLargeComponent] = useState(false)
  const [purchasePrice, setPurchasePrice] = useState('')
  const [priceMode, setPriceMode] = useState<'unit' | 'total'>('total')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [qrOpen, setQrOpen] = useState(false)
  const [ocrOpen, setOcrOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const toast = useToast()

  const reset = useCallback(() => {
    setStep('input')
    setKeyword(initialPartNumber ?? '')
    setDetail(null)
    setQuantity(1)
    setReferenceDesignator('')
    setLargeComponent(false)
    setPurchasePrice('')
    setPriceMode('total')
    setNote('')
    setError('')
    setQrOpen(false)
    setOcrOpen(false)
    setSearchOpen(false)
  }, [initialPartNumber])

  useEffect(() => {
    if (open) reset()
  }, [open, reset])

  // 打开弹窗且带初始编号（列表页行内入库 / OCR / 扫码选中）时自动查询详情
  useEffect(() => {
    if (open && initialPartNumber) {
      setKeyword(initialPartNumber)
      void lookup(initialPartNumber)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPartNumber])

  async function lookup(pn: string, large = largeComponent, replaceReference = false) {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/lcsc/lookup?pn=${encodeURIComponent(pn)}${large ? '&large=1' : ''}`, {
        signal: AbortSignal.timeout(15_000),
      })
      const data = await res.json()
      if (!res.ok || !data.item) {
        setError(data.error || '未找到该元件')
        setStep('input')
        return
      }
      setDetail(data.item)
      setReferenceDesignator((current) => replaceReference ? (data.suggestedReferenceDesignator || '') : current || data.suggestedReferenceDesignator || '')
      setStep('confirm')
    } catch {
      setError('查询失败，请检查网络')
    } finally {
      setLoading(false)
    }
  }

  /** 单输入框智能判断：C 编号 → 精确查询；其他 → 打开搜索结果窗口 */
  function submitKeyword() {
    const kw = keyword.trim()
    if (!kw) return
    setError('')
    if (/^C\d+$/i.test(kw)) {
      void lookup(kw)
    } else {
      setSearchOpen(true)
    }
  }

  async function submit() {
    const enteredPrice = purchasePrice === '' ? undefined : Number(purchasePrice)
    const unitPurchasePrice = enteredPrice == null
      ? undefined
      : priceMode === 'total'
        ? Math.round((enteredPrice / Math.max(1, quantity)) * 100) / 100
        : enteredPrice
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/components', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partNumber: detail!.partNumber,
          quantity,
          referenceDesignator: referenceDesignator || undefined,
          purchasePrice: unitPurchasePrice,
          note: note || undefined,
          detail,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || '入库失败')
        return
      }
      toast.success(`入库成功：${data.item.partNumber} +${quantity}`)
      onDone(data.item.partNumber)
      onClose()
    } catch {
      setError('入库失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  /** 扫码结果 → 解析 → 编号查详情（预填数量）/ 仅 MPN 则打开搜索窗口 */
  const handleQrDecoded = useCallback((text: string) => {
    setQrOpen(false)
    const parsed = parseLcscQrCode(text)
    if (!parsed) {
      setError(`无法识别该二维码内容：${text.slice(0, 60)}`)
      return
    }
    setError('')
    if (parsed.partNumber) {
      if (parsed.qty) setQuantity(parsed.qty)
      setKeyword(parsed.partNumber)
      void lookup(parsed.partNumber)
    } else if (parsed.mpn) {
      setKeyword(parsed.mpn)
      setSearchOpen(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Modal open={open} title="元件入库" onClose={onClose}>
      {step === 'input' && (
        <div className="space-y-4">
          <div>
            <Label>立创编号 / 型号 / 关键词</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitKeyword()}
                placeholder="C 编号精确查；其他自动搜索立创"
                autoFocus
                className="min-w-0 flex-1"
              />
              {/* 按钮组：查询 / 扫码 / 拍照识别 */}
              <div className="flex shrink-0 overflow-hidden rounded-lg border border-neutral-300 bg-white">
                <button
                  onClick={submitKeyword}
                  disabled={loading || !keyword.trim()}
                  className="bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? '查询中…' : '查询'}
                </button>
                <button
                  onClick={() => setQrOpen(true)}
                  title="扫描立创料盘二维码"
                  className="border-l border-neutral-300 px-3 py-2 text-sm text-neutral-700 transition hover:bg-neutral-50"
                >
                  📷 扫码
                </button>
                <button
                  onClick={() => setOcrOpen(true)}
                  title="拍照识别元件丝印/标签"
                  className="border-l border-neutral-300 px-3 py-2 text-sm text-neutral-700 transition hover:bg-neutral-50"
                >
                  🤖 拍照识别
                </button>
              </div>
            </div>
            <p className="mt-2 text-xs text-neutral-400">
              输入 C 开头编号（如 C14663）直接查详情；输入型号或关键词打开搜索结果窗口
            </p>
            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
          </div>
        </div>
      )}

      {step === 'confirm' && detail && (
        <div className="space-y-4">
          <div className="flex gap-3 rounded-lg border border-neutral-200 p-3">
            {detail.imageUrl ? (
              <ImageHoverZoom
                src={detail.imageUrl}
                alt={detail.partNumber}
                className="h-16 w-16 shrink-0 rounded object-contain"
              />
            ) : (
              <div className="h-16 w-16 shrink-0 rounded bg-neutral-100" />
            )}
            <div className="min-w-0 text-sm">
              <div className="font-medium">{detail.name ?? '未知元件'}</div>
              <div className="mt-0.5 font-mono text-xs text-neutral-500">
                {detail.partNumber} {detail.mpn ? `· ${detail.mpn}` : ''}
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {detail.brand && <Badge>{detail.brand}</Badge>}
                {detail.packageName && <Badge color="blue">{detail.packageName}</Badge>}
                {detail.category && <Badge color="amber">{detail.category}</Badge>}
              </div>
              <div className="mt-1 text-xs text-neutral-500">
                立创价格 ¥{detail.price ?? '-'} / 个
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>入库数量</Label>
              <Input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <Label>位号（已自动推荐，可修改）</Label>
                <label className="flex items-center gap-1.5 text-xs text-neutral-600">
                  <input
                    type="checkbox"
                    checked={largeComponent}
                    onChange={(e) => {
                      const large = e.target.checked
                      setLargeComponent(large)
                      void lookup(detail.partNumber, large, true)
                    }}
                    className="accent-blue-600"
                  />
                  大号元件
                </label>
              </div>
              <Input value={referenceDesignator} onChange={(e) => setReferenceDesignator(e.target.value)} placeholder="如 R1A1、CL1A1、M1A1" />
              {largeComponent && <p className="mt-1 text-xs text-neutral-500">大盒位号以 B 开头，例如 B1A1</p>}
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <Label>入手价格（{priceMode === 'unit' ? '元/个' : '总价'}，可选）</Label>
                <div className="flex shrink-0 overflow-hidden rounded-md border border-neutral-300 text-xs">
                  <button
                    type="button"
                    onClick={() => setPriceMode('unit')}
                    className={`px-2 py-1 ${priceMode === 'unit' ? 'bg-blue-600 text-white' : 'bg-white text-neutral-600 hover:bg-neutral-50'}`}
                  >
                    单价
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriceMode('total')}
                    className={`border-l border-neutral-300 px-2 py-1 ${priceMode === 'total' ? 'bg-blue-600 text-white' : 'bg-white text-neutral-600 hover:bg-neutral-50'}`}
                  >
                    总价
                  </button>
                </div>
              </div>
              <Input
                type="number"
                min={0}
                step="any"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder={priceMode === 'unit' ? '如 0.2787' : '如 27.87'}
              />
              {priceMode === 'total' && purchasePrice !== '' && Number.isFinite(Number(purchasePrice)) && (
                <p className="mt-1 text-xs text-neutral-500">
                  折合单价：¥{(Math.round((Number(purchasePrice) / Math.max(1, quantity)) * 100) / 100).toFixed(2)} / 个
                </p>
              )}
            </div>
            <div>
              <Label>备注（可选）</Label>
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="如 新购、到货" />
            </div>
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setStep('input')}>
              返回
            </Button>
            <Button onClick={submit} disabled={loading}>
              {loading ? '提交中…' : '确认入库'}
            </Button>
          </div>
        </div>
      )}

      {/* 独立搜索结果窗口（无限滚动）：条件挂载，每次打开都是干净实例 */}
      {searchOpen && (
        <SearchResultsModal
          keyword={keyword}
          onClose={() => setSearchOpen(false)}
          onPicked={(pn) => {
            setSearchOpen(false)
            setKeyword(pn)
            void lookup(pn)
          }}
        />
      )}
      {/* 只在打开时挂载：每次打开都是干净实例，也避免 SSR 阶段探测摄像头环境 */}
      {qrOpen && (
        <QrScanModal open onClose={() => setQrOpen(false)} onDecoded={handleQrDecoded} />
      )}
      <OcrModal
        open={ocrOpen}
        onClose={() => setOcrOpen(false)}
        onSearch={(keywords) => {
          // 识别选词后：关闭 OCR，用选中的关键词打开立创搜索结果窗口
          const joined = keywords.join(' ')
          setOcrOpen(false)
          setKeyword(joined)
          setSearchOpen(true)
        }}
      />
    </Modal>
  )
}
