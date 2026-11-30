// Optional enrichment via Open Food Facts (OFF) — a free, open food database.
// Runs entirely client-side (CORS-enabled public API). Always optional: if a
// lookup fails or returns nothing, the user can still enter data manually.

import type { Nutrition } from '../types'

export interface OffResult {
  name: string
  brand?: string
  netWeight?: number // grams or ml
  nutrition: Nutrition
  ingredientsText?: string
  imageUrl?: string
  barcode?: string
}

// Only pull the fields we need, to keep responses tiny.
const FIELDS =
  'code,product_name,brands,quantity,product_quantity,serving_quantity,nutriments,ingredients_text,image_front_small_url'

interface OffProduct {
  code?: string
  product_name?: string
  brands?: string
  quantity?: string
  product_quantity?: string | number
  nutriments?: Record<string, number | string | undefined>
  ingredients_text?: string
  image_front_small_url?: string
}

function num(v: unknown): number | undefined {
  const n = typeof v === 'string' ? parseFloat(v) : (v as number)
  return typeof n === 'number' && Number.isFinite(n) ? n : undefined
}

function mapProduct(p: OffProduct): OffResult | null {
  if (!p || (!p.product_name && !p.code)) return null
  const n = p.nutriments ?? {}

  // OFF nutriments are per 100g/ml with the "_100g" suffix.
  const nutrition: Nutrition = {
    energyKcal: num(n['energy-kcal_100g']) ?? num(n['energy-kcal']),
    sugars: num(n['sugars_100g']),
    satFat: num(n['saturated-fat_100g']),
    fat: num(n['fat_100g']),
    salt: num(n['salt_100g']) ?? (num(n['sodium_100g']) !== undefined ? +(num(n['sodium_100g'])! * 2.5).toFixed(2) : undefined),
    fiber: num(n['fiber_100g']),
    protein: num(n['proteins_100g']),
  }

  // Net weight: prefer product_quantity (grams), else parse "quantity" string.
  let netWeight = num(p.product_quantity)
  if (netWeight === undefined && p.quantity) {
    const m = p.quantity.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b/i)
    if (m) {
      const v = parseFloat(m[1].replace(',', '.'))
      const u = m[2].toLowerCase()
      netWeight = u === 'kg' || u === 'l' ? v * 1000 : v
    }
  }

  return {
    name: p.product_name?.trim() || 'Unnamed product',
    brand: p.brands?.split(',')[0]?.trim() || undefined,
    netWeight,
    nutrition,
    ingredientsText: p.ingredients_text?.trim() || undefined,
    imageUrl: p.image_front_small_url,
    barcode: p.code,
  }
}

const BASE = 'https://world.openfoodfacts.org'

/** Look up a product by barcode (EAN/UPC). */
export async function lookupByBarcode(barcode: string): Promise<OffResult | null> {
  const code = barcode.replace(/\D/g, '')
  if (!code) return null
  const res = await fetch(`${BASE}/api/v2/product/${code}.json?fields=${FIELDS}`)
  if (!res.ok) return null
  const data = await res.json()
  if (data.status !== 1 || !data.product) return null
  return mapProduct(data.product)
}

/** Search products by name; returns up to `limit` matches. */
export async function searchByName(query: string, limit = 6): Promise<OffResult[]> {
  const q = query.trim()
  if (!q) return []
  const url =
    `${BASE}/cgi/search.pl?search_terms=${encodeURIComponent(q)}` +
    `&search_simple=1&action=process&json=1&page_size=${limit}&fields=${FIELDS}`
  const res = await fetch(url)
  if (!res.ok) return []
  const data = await res.json()
  const products: OffProduct[] = data.products ?? []
  return products.map(mapProduct).filter((r): r is OffResult => r !== null)
}
