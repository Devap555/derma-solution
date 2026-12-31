import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { EbookPage } from './ebookData'

interface MobileBookProps {
  pages: EbookPage[]
  pageIndex: number
  reduced: boolean
  renderFace: (page: EbookPage, eager: boolean) => ReactNode
  onNext: () => void
  onPrev: () => void
  isInteractive: (target: EventTarget | null) => boolean
}

interface TurnState {
  from: number
  to: number
  dir: 1 | -1
  startDeg: number
}

const TURN_MS = 920
const SETTLE_MS = 420
const TURN_EASE = 'cubic-bezier(0.42, 0, 0.22, 1)'
const MAX_DEG = 176

export function EbookMobileBook({
  pages, pageIndex, reduced, renderFace, onNext, onPrev, isInteractive,
}: MobileBookProps) {
  const [shown, setShown] = useState(pageIndex)
  const [turn, setTurn] = useState<TurnState | null>(null)
  const [dragDir, setDragDir] = useState<0 | 1 | -1>(0)

  const leafRef = useRef<HTMLDivElement>(null)
  const shadowRef = useRef<HTMLSpanElement>(null)
  const sheenRef = useRef<HTMLSpanElement>(null)

  const startRef = useRef<{ x: number; y: number; width: number; horizontal: boolean | null } | null>(null)
  const dragXRef = useRef(0)
  const dragDegRef = useRef(0)
  const pendingStartDegRef = useRef<number | null>(null)
  const dragDirRef = useRef<0 | 1 | -1>(0)
  const animRef = useRef<Animation | null>(null)
  const rafRef = useRef<number | null>(null)
  const timerRef = useRef<number | null>(null)

  const stopMotion = () => {
    if (rafRef.current !== null) { cancelAnimationFrame(rafRef.current); rafRef.current = null }
    if (timerRef.current !== null) { window.clearTimeout(timerRef.current); timerRef.current = null }
    if (animRef.current) { animRef.current.cancel(); animRef.current = null }
  }

  useEffect(() => () => stopMotion(), [])

  // Trigger a GPU-only Web Animation turn from exact current angle (zero opacity flattening).
  useEffect(() => {
    if (pageIndex === shown) return
    stopMotion()
    dragDirRef.current = 0
    setDragDir(0)

    if (reduced || !pages[shown] || !pages[pageIndex]) {
      pendingStartDegRef.current = null
      setTurn(null)
      setShown(pageIndex)
      return
    }

    const dir: 1 | -1 = pageIndex > shown ? 1 : -1
    const defaultStart = dir === 1 ? 0 : -MAX_DEG
    const startDeg = pendingStartDegRef.current ?? defaultStart
    pendingStartDegRef.current = null
    setTurn({ from: shown, to: pageIndex, dir, startDeg })
  }, [pageIndex, pages, reduced, shown])

  useEffect(() => {
    if (!turn) return
    const leaf = leafRef.current
    const shadow = shadowRef.current
    const sheen = sheenRef.current
    if (!leaf) return

    const endDeg = turn.dir === 1 ? -MAX_DEG : 0
    const startShadow = turn.dir === 1 ? Math.max(0, 0.55 - Math.abs(turn.startDeg) / 140) : 0
    const endShadow = turn.dir === 1 ? 0 : 0.45
    const remaining = Math.max(0.55, Math.abs(endDeg - turn.startDeg) / MAX_DEG)
    const duration = Math.round(TURN_MS * remaining)

    const leafAnim = leaf.animate(
      [
        { transform: `rotateY(${turn.startDeg}deg)` },
        { transform: `rotateY(${endDeg}deg)` },
      ],
      { duration, easing: TURN_EASE, fill: 'forwards' },
    )
    animRef.current = leafAnim

    shadow?.animate([{ opacity: startShadow }, { opacity: endShadow }], { duration, easing: TURN_EASE, fill: 'forwards' })
    sheen?.animate([{ opacity: 0.1 }, { opacity: 0.85, offset: 0.45 }, { opacity: 0.08 }], { duration, easing: TURN_EASE, fill: 'forwards' })

    let finished = false
    const done = () => {
      if (finished) return
      finished = true
      animRef.current = null
      setShown(turn.to)
      setTurn(null)
    }
    leafAnim.onfinish = done
    timerRef.current = window.setTimeout(done, duration + 60)
    return () => {
      leafAnim.onfinish = null
      if (timerRef.current !== null) { window.clearTimeout(timerRef.current); timerRef.current = null }
    }
  }, [turn])

  const applyDragFrame = () => {
    rafRef.current = null
    const start = startRef.current
    if (!start) return
    const dx = dragXRef.current
    const ratio = Math.max(-1, Math.min(1, dx / Math.max(220, start.width * 0.72)))
    const dir: 0 | 1 | -1 = dx < -6 && pageIndex < pages.length - 1 ? 1 : dx > 6 && pageIndex > 0 ? -1 : 0

    if (dir !== dragDirRef.current) {
      dragDirRef.current = dir
      setDragDir(dir)
    }

    const leaf = leafRef.current
    const shadow = shadowRef.current
    const sheen = sheenRef.current
    if (!leaf || dir === 0) return

    const deg = dir === 1 ? ratio * 95 : Math.min(0, -MAX_DEG + ratio * MAX_DEG)
    dragDegRef.current = deg
    leaf.style.transform = `rotateY(${deg}deg)`
    if (shadow) shadow.style.opacity = String(dir === 1 ? Math.max(0, 0.55 - Math.abs(deg) / 140) : Math.min(0.45, Math.abs(ratio) * 0.45))
    if (sheen) sheen.style.opacity = String(Math.min(0.75, Math.abs(ratio) * 0.9))
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isInteractive(event.target) || turn || reduced) { startRef.current = null; return }
    const rect = event.currentTarget.getBoundingClientRect()
    startRef.current = { x: event.clientX, y: event.clientY, width: rect.width || 360, horizontal: null }
    dragXRef.current = 0
    dragDegRef.current = 0
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = startRef.current
    if (!start) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (start.horizontal === null && (Math.abs(dx) > 7 || Math.abs(dy) > 7)) {
      start.horizontal = Math.abs(dx) > Math.abs(dy) * 1.15
    }
    if (!start.horizontal) return
    dragXRef.current = dx
    if (rafRef.current === null) rafRef.current = requestAnimationFrame(applyDragFrame)
  }

  const finishDrag = () => {
    const start = startRef.current
    startRef.current = null
    if (!start) return
    if (rafRef.current !== null) { cancelAnimationFrame(rafRef.current); rafRef.current = null }

    const dx = dragXRef.current
    const dir = dragDirRef.current
    const currentDeg = dragDegRef.current
    dragXRef.current = 0

    if (dir === 1 && dx < -42 && pageIndex < pages.length - 1) {
      pendingStartDegRef.current = currentDeg
      onNext()
      return
    }
    if (dir === -1 && dx > 42 && pageIndex > 0) {
      pendingStartDegRef.current = currentDeg
      onPrev()
      return
    }

    // Smoothly settle back flat without snapping.
    const leaf = leafRef.current
    const settleTo = dir === 1 ? 0 : -MAX_DEG
    if (leaf && dir !== 0) {
      const settle = leaf.animate(
        [{ transform: `rotateY(${currentDeg}deg)` }, { transform: `rotateY(${settleTo}deg)` }],
        { duration: SETTLE_MS, easing: TURN_EASE },
      )
      animRef.current = settle
      const clearDrag = () => {
        if (timerRef.current !== null) { window.clearTimeout(timerRef.current); timerRef.current = null }
        animRef.current = null
        dragDirRef.current = 0
        setDragDir(0)
      }
      settle.onfinish = clearDrag
      timerRef.current = window.setTimeout(clearDrag, SETTLE_MS + 40)
    } else {
      dragDirRef.current = 0
      setDragDir(0)
    }
  }

  const activeDir = turn ? turn.dir : dragDir
  const showLeaf = Boolean(turn || dragDir !== 0)
  const hasStackRight = (turn ? turn.to : pageIndex) < pages.length - 1

  const underPage = turn
    ? pages[turn.dir === 1 ? turn.to : turn.from]
    : dragDir === 1
      ? pages[pageIndex + 1]
      : pages[shown]

  const leafPage = turn
    ? pages[turn.dir === 1 ? turn.from : turn.to]
    : dragDir === -1
      ? pages[pageIndex - 1]
      : pages[shown]

  return (
    <div
      className="ebook-mobile-stage"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onPointerLeave={finishDrag}
    >
      <div className="ebook-mobile-book">
        <div className={'ebook-mobile-stack' + (hasStackRight ? ' is-visible' : '')} aria-hidden="true" />

        <div className="ebook-mobile-card ebook-m-base">
          {underPage && renderFace(underPage, true)}
          {showLeaf && <span ref={shadowRef} className="ebook-m-cast-shadow" aria-hidden="true" />}
        </div>

        {showLeaf && leafPage && (
          <div
            ref={leafRef}
            className="ebook-mobile-leaf"
            style={{ transform: `rotateY(${turn ? turn.startDeg : activeDir === -1 ? -MAX_DEG : 0}deg)` }}
          >
            <div className="ebook-mobile-card ebook-m-leaf-front">
              {renderFace(leafPage, true)}
              <span ref={sheenRef} className="ebook-m-curl-sheen" aria-hidden="true" />
            </div>
            <div className="ebook-m-leaf-back" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  )
}
