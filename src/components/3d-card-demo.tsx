// Museum card adapted from Aceternity UI's 3D Card Demo by Manu Arora.
// https://ui.aceternity.com/registry/3d-card-demo.json
import type { ReactNode } from 'react'
import { CardBody, CardContainer, CardItem } from '@/components/ui/3d-card'
import { cn } from '@/lib/utils'

type ThreeDCardDemoProps = {
  children: ReactNode
  className?: string
  disableMotion?: boolean
}

export default function ThreeDCardDemo({ children, className, disableMotion }: ThreeDCardDemoProps) {
  return (
    <CardContainer
      className="h-full w-full items-stretch"
      containerClassName={cn('h-full w-full items-stretch py-0', className)}
      disableMotion={disableMotion}
    >
      <CardBody className="h-full w-full">
        <CardItem className="h-full w-full" translateZ="20">{children}</CardItem>
      </CardBody>
    </CardContainer>
  )
}
