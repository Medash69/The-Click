// @vitest-environment node
import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eras, goals, productSchema, products, roomSchema, rooms, years } from '../data/museum';

describe('museum catalog', () => {
  it('validates six rooms, eighteen products and ninety ordered records', () => {
    expect(rooms).toHaveLength(6);
    expect(products).toHaveLength(18);
    expect(eras.map((era) => era.year)).toEqual([...years]);
    expect(products.flatMap((product) => product.timeline)).toHaveLength(90);
    for (const room of rooms) {
      expect(roomSchema.safeParse(room).success, room.id).toBe(true);
      expect(products.filter((product) => product.roomId === room.id)).toHaveLength(3);
    }
    for (const product of products) {
      expect(productSchema.safeParse(product).success, product.slug).toBe(true);
      expect(product.timeline.map((record) => record.year)).toEqual([...years]);
      expect(new Set(product.timeline.map((record) => record.image)).size).toBe(years.length);
    }
  });

  it('resolves unique identifiers, room badges, goals and local media', () => {
    const goalsById = new Set(goals.map((goal) => goal.id));
    const roomsById = new Map(rooms.map((room) => [room.id, room]));
    expect(goalsById.size).toBe(17);
    expect(roomsById.size).toBe(rooms.length);
    expect(new Set(rooms.map((room) => room.badgeId)).size).toBe(rooms.length);
    expect(new Set(products.map((product) => product.id)).size).toBe(products.length);
    expect(new Set(products.map((product) => product.slug)).size).toBe(products.length);
    const images = new Set(rooms.map((room) => room.image));
    for (const product of products) {
      const room = roomsById.get(product.roomId);
      expect(room?.badgeId, product.slug).toBe(product.badgeId);
      expect(product.sdgs.every((goal) => goalsById.has(goal) && room?.sdgs.includes(goal)), product.slug).toBe(true);
      images.add(product.image);
      for (const record of product.timeline) {
        expect(record.sdgs.every((goal) => product.sdgs.includes(goal)), record.title).toBe(true);
        expect(record.quiz.options[record.quiz.correctIndex]).toBe(record.title);
        images.add(record.image);
      }
    }
    for (const image of images) {
      expect(existsSync(new URL(`../public${image}`, import.meta.url)), image).toBe(true);
    }
  });

  it('provides original product image paths and bounded gallery variants', () => {
    expect(new Set(products.map(({ image }) => image)).size).toBe(18);
    const gallery = [{ image: '/images/hero-gallery.webp', limit: 114688 }, ...products.map(({ image }) => ({ image, limit: 24576 }))];
    for (const { image, limit } of gallery) {
      expect(statSync(new URL(`../public${image}`, import.meta.url)).size + 400, image).toBeLessThanOrEqual(limit);
      const low = image.replace(/\.webp$/, '-low.webp');
      expect(statSync(new URL(`../public${low}`, import.meta.url)).size + 400, low).toBeLessThanOrEqual(6144);
    }
    const entries = products.flatMap(({ timeline }) => timeline);
    expect(new Set(entries.map(({ image }) => image)).size).toBe(90);
    for (const { image } of entries) {
      expect(statSync(new URL(`../public${image}`, import.meta.url)).size + 400).toBeLessThanOrEqual(8704);
      expect(statSync(new URL(`../public${image.replace('.webp', '-low.webp')}`, import.meta.url)).size + 400).toBeLessThanOrEqual(4096);
    }
  });

  it('requires documentary sources and separates plans, projections and fiction', () => {
    const fixture = products.find((product) => product.slug === 'solar-energy')!;
    const altered = (year: number, edit: Record<string, unknown>) => ({
      ...fixture,
      timeline: fixture.timeline.map((record) => record.year === year ? { ...record, ...edit } : record),
    });
    expect(productSchema.safeParse(altered(2006, { sources: [] })).success).toBe(false);
    expect(productSchema.safeParse(altered(2036, { factualStatus: 'CURRENT TECHNOLOGY' })).success).toBe(false);
    expect(productSchema.safeParse(altered(2036, {
      sources: [{ ...fixture.timeline[3].sources[0], publicationDate: null }],
    })).success).toBe(false);
    expect(productSchema.safeParse(altered(2046, { sources: fixture.timeline[0].sources })).success).toBe(false);
    expect(productSchema.safeParse(altered(2026, {
      sources: [{ ...fixture.timeline[2].sources[0], url: 'http://example.org' }],
    })).success).toBe(false);
    const transition = products.map((product) => product.timeline.find((record) => record.year === 2036)?.factualStatus);
    expect(transition).toContain('SCIENTIFIC PROJECTION');
    expect(transition).toContain('ANNOUNCED PROJECT');
    expect(products.every((product) => product.timeline.find((record) => record.year === 2046)?.factualStatus === 'IMAGINED FUTURE')).toBe(true);
  });
});
