import type { ComponentType } from 'react'

export type CarouselItem = { id: string; src: string; title: string; subtitle?: string }
declare const CircularCarousel: ComponentType<{
  items: CarouselItem[]; preset?: string; intro?: string; autoplay?: string; curve?: number;
  cardWidth?: number; aspectRatio?: number; captions?: boolean; onChange?: (index: number) => void;
  onItemClick?: (item: CarouselItem, index: number) => void
}>
export default CircularCarousel
