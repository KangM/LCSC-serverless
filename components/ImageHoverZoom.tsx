'use client'

import { useState } from 'react'

/** 悬停预览边长（px）：原 192 的 1.5 倍。列表页 / 搜索结果 / 入库确认共用同一尺寸。 */
const ZOOM_SIZE = 288
const GAP = 16

/**
 * 缩略图悬浮放大：鼠标悬停在缩略图上时，在鼠标旁跟随显示大图预览。
 * 缩略图尺寸由调用方的 className 决定；弹出的大图尺寸全局统一为 ZOOM_SIZE。
 */
export function ImageHoverZoom({
  src,
  alt,
  className,
}: {
  src: string
  alt?: string
  className?: string
}) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt ?? ''}
        className={className}
        referrerPolicy="no-referrer"
        loading="lazy"
        onMouseEnter={(e) => setPos({ x: e.clientX, y: e.clientY })}
        onMouseMove={(e) => setPos({ x: e.clientX, y: e.clientY })}
        onMouseLeave={() => setPos(null)}
      />
      {pos && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt ?? ''}
          referrerPolicy="no-referrer"
          className="pointer-events-none fixed z-[60] rounded-lg border border-neutral-200 bg-white object-contain shadow-2xl"
          style={{
            width: ZOOM_SIZE,
            height: ZOOM_SIZE,
            left: Math.max(8, Math.min(pos.x + GAP, window.innerWidth - ZOOM_SIZE - GAP)),
            top: Math.max(8, Math.min(pos.y + GAP, window.innerHeight - ZOOM_SIZE - GAP)),
          }}
        />
      )}
    </>
  )
}
