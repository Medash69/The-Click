// Adapted from Aceternity UI's Comet Card by Manu Arora.
// https://ui.aceternity.com/components/comet-card
import { useEffect, type PointerEvent, type ReactNode } from 'react'
import {
  motion, useMotionTemplate, useMotionValue, useSpring, useTransform,
} from 'motion/react'
import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion'
import { cn } from '@/lib/utils'

type CometCardProps = {
  rotateDepth?: number
  translateDepth?: number
  className?: string
  children: ReactNode
  disableMotion?: boolean
}

const shadow = 'rgba(0, 0, 0, 0.01) 0px 520px 146px 0px, rgba(0, 0, 0, 0.04) 0px 333px 133px 0px, rgba(0, 0, 0, 0.26) 0px 83px 83px 0px, rgba(0, 0, 0, 0.29) 0px 21px 46px 0px'
const staticGlare = 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.9) 10%, rgba(255, 255, 255, 0.75) 20%, rgba(255, 255, 255, 0) 80%)'

export function CometCard({ rotateDepth = 17.5, translateDepth = 20, className, children, disableMotion = false }: CometCardProps) {
  const prefersReducedMotion = usePrefersReducedMotion()
  const canTilt = !disableMotion && !prefersReducedMotion
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const mouseXSpring = useSpring(x)
  const mouseYSpring = useSpring(y)
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], [`-${rotateDepth}deg`, `${rotateDepth}deg`])
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], [`${rotateDepth}deg`, `-${rotateDepth}deg`])
  const translateX = useTransform(mouseXSpring, [-0.5, 0.5], [`-${translateDepth}px`, `${translateDepth}px`])
  const translateY = useTransform(mouseYSpring, [-0.5, 0.5], [`${translateDepth}px`, `-${translateDepth}px`])
  const glareX = useTransform(mouseXSpring, [-0.5, 0.5], [0, 100])
  const glareY = useTransform(mouseYSpring, [-0.5, 0.5], [0, 100])
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.9) 10%, rgba(255, 255, 255, 0.75) 20%, rgba(255, 255, 255, 0) 80%)`

  useEffect(() => {
    if (!canTilt) {
      x.jump(0)
      y.jump(0)
      mouseXSpring.jump(0)
      mouseYSpring.jump(0)
    }
  }, [canTilt, mouseXSpring, mouseYSpring, x, y])

  function trackPointer(event: PointerEvent<HTMLDivElement>) {
    if (!canTilt || event.pointerType !== 'mouse') return
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    if (width === 0 || height === 0) return
    x.set((event.clientX - left) / width - 0.5)
    y.set((event.clientY - top) / height - 0.5)
  }

  function resetPointer() {
    if (!canTilt) return
    x.set(0)
    y.set(0)
  }

  return (
    <div className={cn('perspective-distant transform-3d', className)} onPointerMove={trackPointer} onPointerLeave={resetPointer} onPointerCancel={resetPointer}>
      <motion.div
        style={canTilt ? { rotateX, rotateY, translateX, translateY, boxShadow: shadow } : { transform: 'none', boxShadow: shadow }}
        initial={canTilt ? { scale: 1, z: 0 } : false}
        whileHover={canTilt ? { scale: 1.05, z: 50, transition: { duration: 0.2 } } : undefined}
        className="relative rounded-2xl"
      >
        {children}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-50 h-full w-full rounded-[16px] mix-blend-overlay"
          style={{ background: canTilt ? glareBackground : staticGlare, opacity: 0.6 }}
          transition={{ duration: 0.2 }}
        />
      </motion.div>
    </div>
  )
}
