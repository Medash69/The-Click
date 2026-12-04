// Adapted from Aceternity UI's 3D Card Effect by Manu Arora.
// https://ui.aceternity.com/registry/3d-card-demo.json
import {
  createContext, useContext, useEffect, useRef, useState,
  type ComponentPropsWithoutRef, type CSSProperties, type ElementType, type PointerEvent, type ReactNode,
} from 'react'
import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion'
import { cn } from '@/lib/utils'

const CardDepthContext = createContext<'still' | 'idle' | 'tilted'>('idle')

type CardContainerProps = {
  children?: ReactNode
  className?: string
  containerClassName?: string
  disableMotion?: boolean
}

export function CardContainer({ children, className, containerClassName, disableMotion = false }: CardContainerProps) {
  const surface = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState(false)
  const prefersReducedMotion = usePrefersReducedMotion()
  const canTilt = !disableMotion && !prefersReducedMotion
  const depth = canTilt ? (hovered ? 'tilted' : 'idle') : 'still'

  useEffect(() => {
    if (!canTilt) surface.current?.style.removeProperty('transform')
  }, [canTilt])

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (!canTilt || event.pointerType !== 'mouse' || !surface.current) return
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - left - width / 2) / 25
    const y = (event.clientY - top - height / 2) / 25
    surface.current.style.transform = `rotateY(${x}deg) rotateX(${y}deg)`
  }

  function resetTilt() {
    setHovered(false)
    surface.current?.style.removeProperty('transform')
  }

  return (
    <CardDepthContext.Provider value={depth}>
      <div
        className={cn('py-20 flex items-center justify-center', containerClassName)}
        style={{ perspective: '1000px' }}
        onPointerEnter={(event) => setHovered(canTilt && event.pointerType === 'mouse')}
        onPointerMove={tilt}
        onPointerLeave={resetTilt}
        onPointerCancel={resetTilt}
      >
        <div
          ref={surface}
          className={cn('flex items-center justify-center relative transition-transform duration-200 ease-linear', className, {
            'transition-none': !canTilt,
          })}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {children}
        </div>
      </div>
    </CardDepthContext.Provider>
  )
}

export function CardBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('h-96 w-96 [transform-style:preserve-3d] [&>*]:[transform-style:preserve-3d]', className)}>{children}</div>
}

type CardItemOptions = {
  children: ReactNode
  className?: string
  style?: CSSProperties
  translateX?: number | string
  translateY?: number | string
  translateZ?: number | string
  rotateX?: number | string
  rotateY?: number | string
  rotateZ?: number | string
}

type CardItemProps<Tag extends ElementType> = CardItemOptions & { as?: Tag }
  & Omit<ComponentPropsWithoutRef<Tag>, keyof CardItemOptions | 'as'>

function cssLength(value: number | string, unit: 'px' | 'deg') {
  return Number.isFinite(Number(value)) ? `${Number(value)}${unit}` : value
}

export function CardItem<Tag extends ElementType = 'div'>({
  as, children, className, style, translateX = 0, translateY = 0, translateZ = 0,
  rotateX = 0, rotateY = 0, rotateZ = 0, ...rest
}: CardItemProps<Tag>) {
  const depth = useContext(CardDepthContext)
  const Element: ElementType = as ?? 'div'
  const transform = depth === 'tilted'
    ? `translate3d(${cssLength(translateX, 'px')}, ${cssLength(translateY, 'px')}, ${cssLength(translateZ, 'px')}) rotateX(${cssLength(rotateX, 'deg')}) rotateY(${cssLength(rotateY, 'deg')}) rotateZ(${cssLength(rotateZ, 'deg')})`
    : style?.transform

  return (
    <Element
      {...rest}
      className={cn('w-fit transition-transform duration-200 ease-linear motion-reduce:transition-none', className, { 'transition-none': depth === 'still' })}
      style={{ ...style, transform }}
    >
      {children}
    </Element>
  )
}
