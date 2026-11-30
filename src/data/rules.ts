// NutriCompare ruleset — grounded in published public-health standards.
//
// Sources (see README for links):
// • UK FSA / DHSC front-of-pack "traffic light" nutrient thresholds. These define
//   the GREEN (low) / AMBER (medium) / RED (high) bands per 100 g for solids and
//   per 100 ml for drinks. They are the authoritative cutoffs for flagging.
// • WHO: free sugars <10% (ideally <5%) of energy; salt <5 g/day; sodium <2 g/day.
// • EU Reg. 1333/2008 Annex V — the six "Southampton" colours that require the
//   warning "may have an adverse effect on activity and attention in children".
// • EU/other bans & restrictions for the flagged additives below.
//
// Values are grams per 100 g (solids) or grams per 100 ml (liquids) unless noted.

import type { Basis, CategoryId, FlagLevel, Nutrition } from '../types'

export interface Band {
  // value <= greenMax -> green; <= amberMax -> amber; else red.
  greenMax: number
  amberMax: number
  unit: string
  label: string
}

/** FSA traffic-light bands for SOLIDS (per 100 g). */
export const FSA_SOLID: Partial<Record<keyof Nutrition, Band>> = {
  fat: { greenMax: 3.0, amberMax: 17.5, unit: 'g', label: 'Fat' },
  satFat: { greenMax: 1.5, amberMax: 5.0, unit: 'g', label: 'Saturates' },
  sugars: { greenMax: 5.0, amberMax: 22.5, unit: 'g', label: 'Sugars' },
  salt: { greenMax: 0.3, amberMax: 1.5, unit: 'g', label: 'Salt' },
}

/** FSA traffic-light bands for DRINKS (per 100 ml) — lower thresholds. */
export const FSA_LIQUID: Partial<Record<keyof Nutrition, Band>> = {
  fat: { greenMax: 1.5, amberMax: 8.75, unit: 'g', label: 'Fat' },
  satFat: { greenMax: 0.75, amberMax: 2.5, unit: 'g', label: 'Saturates' },
  sugars: { greenMax: 2.5, amberMax: 11.25, unit: 'g', label: 'Sugars' },
  salt: { greenMax: 0.3, amberMax: 0.75, unit: 'g', label: 'Salt' },
}

export function bandsFor(basis: Basis) {
  return basis === 'liquid' ? FSA_LIQUID : FSA_SOLID
}

/**
 * Category-specific "excessive" multipliers. The FSA red threshold already marks
 * "high"; a category limit lets us flag when a product is unusually high *for its
 * category* (your "50% more sugar than it should be" idea). `sugarCeiling` is a
 * sensible per-100g ceiling above which we add an extra category warning.
 */
export interface CategoryLimit {
  // Per-100g/ml soft ceilings; exceeding adds a category-specific red note.
  sugarCeiling?: number
  saltCeiling?: number
  satFatCeiling?: number
  note?: string
}

export const CATEGORY_LIMITS: Record<CategoryId, CategoryLimit> = {
  // Bread should be savoury; much sugar/salt is a red flag for the category.
  // Ceilings draw on the WHO Europe Nutrient Profile Model (2023) per-category
  // limits where they exist (sugars 12.5 g, sodium 0.5 g ≈ salt 1.25 g, sat fat
  // 21 g for fats), tightened toward added-sugar reality for snacks/sweets.
  bread: { sugarCeiling: 5, saltCeiling: 1.25, note: 'WHO limits bread to ~12.5 g sugar & 0.5 g sodium/100 g; sweet/salty bread is unusual.' },
  biscuits: { sugarCeiling: 22.5, satFatCeiling: 8, note: 'Sweet biscuits above the FSA sugar-red line are essentially confectionery.' },
  cereal: { sugarCeiling: 12.5, saltCeiling: 1.25, note: 'WHO caps breakfast cereal at 12.5 g sugar/100 g — many exceed it.' },
  noodles: { saltCeiling: 1.25, note: 'WHO caps grains/pasta sodium at 0.5 g (~1.25 g salt); instant noodles often far exceed this.' },
  soda: { sugarCeiling: 2.5, note: 'WHO permits no added sugar in drinks marketed to children; >2.5 g/100 ml is the FSA green line.' },
  juice: { sugarCeiling: 8, note: 'Even 100% juice carries free sugars that WHO counts toward daily limits.' },
  chips: { saltCeiling: 1.25, satFatCeiling: 6 },
  bars: { sugarCeiling: 22.5, note: '"Protein"/granola bars are frequently candy-level sugar.' },
  yogurt: { sugarCeiling: 12.5, note: 'WHO caps yogurt at 12.5 g sugar/100 g; plain is ~5 g, so more means added sugar.' },
  cheese: { saltCeiling: 1.25, satFatCeiling: 20 },
  spreads: { sugarCeiling: 30, satFatCeiling: 15, note: 'Choc/nut spreads can be >50% sugar plus palm oil.' },
  butter: { satFatCeiling: 52, note: 'WHO caps fats/oils at 21 g sat fat/100 g for child marketing; butter is ~52 g.' },
}

export interface AdditiveRule {
  /** regexes / substrings to match within the ingredient text (lowercased). */
  match: string[]
  name: string
  level: FlagLevel
  reason: string
}

// Flagged additives & ingredients. RED = banned somewhere / avoid; AMBER = caution.
export const ADDITIVES: AdditiveRule[] = [
  // --- The "Southampton Six" colours (EU child-attention warning required) ---
  { match: ['e102', 'tartrazine'], name: 'Tartrazine (E102)', level: 'red', reason: 'Azo dye linked to hyperactivity in children; EU requires a warning label.' },
  { match: ['e104', 'quinoline yellow'], name: 'Quinoline Yellow (E104)', level: 'red', reason: 'Colour on the EU "Southampton" child-attention warning list.' },
  { match: ['e110', 'sunset yellow'], name: 'Sunset Yellow (E110)', level: 'red', reason: 'Azo dye; EU child-attention warning; restricted in some countries.' },
  { match: ['e122', 'carmoisine', 'azorubine'], name: 'Carmoisine (E122)', level: 'red', reason: 'Azo dye on the EU child-attention warning list.' },
  { match: ['e124', 'ponceau'], name: 'Ponceau 4R (E124)', level: 'red', reason: 'Azo dye; EU child-attention warning; banned in some countries.' },
  { match: ['e129', 'allura red'], name: 'Allura Red (E129)', level: 'red', reason: 'Azo dye on the EU child-attention warning list.' },

  // --- Preservatives / antioxidants under scrutiny ---
  { match: ['e211', 'sodium benzoate'], name: 'Sodium Benzoate (E211)', level: 'amber', reason: 'Can form benzene with vitamin C; implicated in the hyperactivity studies.' },
  { match: ['e220', 'e221', 'e223', 'sulphite', 'sulfite', 'sulphur dioxide'], name: 'Sulphites', level: 'amber', reason: 'Common allergen/asthma trigger; must be declared above 10 mg/kg in the EU.' },
  { match: ['e249', 'e250', 'sodium nitrite', 'potassium nitrite'], name: 'Nitrites (E249/E250)', level: 'amber', reason: 'Curing salt; forms nitrosamines tied to the IARC Group 1 processed-meat (colorectal cancer) link. EU-restricted levels.' },
  { match: ['e251', 'e252', 'nitrate'], name: 'Nitrates (E251/E252)', level: 'amber', reason: 'Reducible to nitrite → nitrosamines; EU maximum levels apply.' },
  { match: ['e127', 'erythrosine', 'red 3', 'red no. 3'], name: 'Erythrosine / Red 3 (E127)', level: 'red', reason: 'FDA revoked its food authorization (Jan 2025) under the Delaney Clause — rat carcinogen.' },
  { match: ['e320', 'bha', 'butylated hydroxyanisole'], name: 'BHA (E320)', level: 'amber', reason: 'Antioxidant classed as possibly carcinogenic to humans (IARC 2B).' },
  { match: ['e321', 'bht', 'butylated hydroxytoluene'], name: 'BHT (E321)', level: 'amber', reason: 'Synthetic antioxidant restricted/under review in several regions.' },

  // --- Banned / withdrawn in major markets ---
  { match: ['e171', 'titanium dioxide'], name: 'Titanium Dioxide (E171)', level: 'red', reason: 'Banned as a food additive in the EU (2022): genotoxicity could not be ruled out.' },
  { match: ['potassium bromate', 'e924'], name: 'Potassium Bromate', level: 'red', reason: 'Possible carcinogen; banned in the EU, UK, Canada, India and elsewhere.' },
  { match: ['brominated vegetable oil', 'bvo'], name: 'Brominated Vegetable Oil', level: 'red', reason: 'Banned in the EU and (2024) the US; retains bromine in body tissue.' },

  // --- Fats, sugars & oils to flag ---
  { match: ['partially hydrogenated', 'hydrogenated vegetable', 'vanaspati', 'trans fat'], name: 'Trans fat / hydrogenated oil', level: 'red', reason: 'Industrial trans fat; WHO calls for global elimination — raises heart-disease risk.' },
  { match: ['palm oil', 'palmolein', 'palm kernel'], name: 'Palm oil', level: 'amber', reason: 'High in saturated fat; common in ultra-processed foods.' },
  { match: ['high fructose corn syrup', 'hfcs', 'high-fructose', 'glucose-fructose syrup'], name: 'High-fructose corn syrup', level: 'amber', reason: 'Cheap added sugar strongly associated with excess calorie intake.' },
  { match: ['invert sugar', 'liquid glucose', 'maltodextrin', 'dextrose', 'corn syrup'], name: 'Added sugar / refined carbs', level: 'amber', reason: 'Added-sugar or rapidly-absorbed carbohydrate source.' },
  { match: ['aspartame', 'e951'], name: 'Aspartame (E951)', level: 'amber', reason: 'Sweetener classed "possibly carcinogenic" (IARC 2B, 2023); not for phenylketonurics.' },
  { match: ['e621', 'monosodium glutamate', 'msg'], name: 'MSG (E621)', level: 'amber', reason: 'Flavour enhancer; some report sensitivity. Often a marker of ultra-processing.' },
]

export interface AllergenRule {
  name: string
  match: string[]
}

// The major declarable allergens (EU 14 / Codex big-9), detected in ingredient text.
export const ALLERGENS: AllergenRule[] = [
  { name: 'Milk', match: ['milk', 'dairy', 'butter', 'cream', 'cheese', 'whey', 'casein', 'lactose'] },
  { name: 'Egg', match: ['egg', 'albumen', 'ovalbumin'] },
  { name: 'Peanut', match: ['peanut', 'groundnut', 'arachis'] },
  { name: 'Tree nuts', match: ['almond', 'hazelnut', 'walnut', 'cashew', 'pistachio', 'pecan', 'macadamia', 'brazil nut'] },
  { name: 'Soy', match: ['soy', 'soya', 'soja'] },
  { name: 'Wheat / Gluten', match: ['wheat', 'gluten', 'barley', 'rye', 'malt', 'maida', 'semolina'] },
  { name: 'Fish', match: ['fish', 'anchovy', 'cod', 'tuna'] },
  { name: 'Shellfish', match: ['shrimp', 'prawn', 'crab', 'lobster', 'shellfish', 'crustacean'] },
  { name: 'Sesame', match: ['sesame', 'tahini', 'til '] },
]

/** WHO daily reference amounts, for context tooltips. */
export const WHO = {
  sugarGramsPerDay: 50, // ~10% of a 2000 kcal diet (ideal: 25 g / 5%)
  saltGramsPerDay: 5,
  satFatGramsPerDay: 22, // ~10% of energy
}
