# 🥗 NutriCompare

Compare **price vs. content value** of similar products side by side — _which one actually gives you more for your money?_ — and, for food, get instant **red / amber / green health flags** grounded in real public-health standards.

Works for **anything sold by size**: detergent, cooking oil, shampoo, snacks, bread. Enter each product's price and size (ml / L / g / kg / pieces / washes) and NutriCompare normalises to a **per-unit rate** (₹/L, ₹/kg, ₹/piece…) and highlights the **best value**. For food, add the nutrition panel too and it also works out which is the **healthiest** (estimated Nutri-Score) and flags anything concerning — too much sugar for the category, high salt, dodgy additives, allergens.

> e.g. Detergent A at 420 ml for ₹200 is **₹476/L**; B at 380 ml for ₹195 is **₹513/L** → **A is better value.**

> Educational tool — not medical or dietary advice.

---

## ✨ What it does

- **No category to pick** — just add any product. The right comparison (pure value, or value + health) appears automatically based on what you enter.
- **Three ways to add a product**
  - ✏️ **Enter** — type price, size + unit; optionally expand "nutrition & ingredients" for food.
  - 📷 **Scan** — take/upload a photo of the label. OCR runs in your browser via Tesseract.js (WASM). No server, no upload, no API key.
  - 🔍 **Lookup** — search [Open Food Facts](https://world.openfoodfacts.org/) by barcode or name (food/drink only) to auto-fill.
- **Value for anything** — price per L / kg / piece / serving-or-wash, with the cheapest highlighted **BEST VALUE**. Mixed units are compared within each unit type, never across.
- **Health flags (food)** — each nutrient gets green / amber / red using the **UK FSA front-of-pack traffic-light** thresholds, plus **category ceilings** (e.g. a bread with far more sugar than bread should have is flagged). The food category is **auto-inferred** from the product name/ingredients.
- **Additive & allergen detection** — scans the ingredient list for flagged additives (the EU "Southampton Six" colours, titanium dioxide, potassium bromate, trans fats, aspartame, …) and the big-9 allergens.
- **Estimated grade** — a rough **Nutri-Score A–E** from sugar / sat-fat / salt / energy / fibre / protein.
- **Daily context** — "this pack ≈ X% of the WHO daily sugar limit".

Everything runs **100% client-side**. No accounts, no tracking, no backend.

## 🔬 Where the thresholds come from

| Rule | Source |
|---|---|
| Green/amber/red nutrient bands (fat, sat fat, sugars, salt) per 100 g / 100 ml | [UK FSA / DHSC front-of-pack traffic-light guidance](https://www.gov.uk/government/publications/front-of-pack-nutrition-labelling-guidance) |
| Per-category sugar/salt/sat-fat ceilings | [WHO Europe Nutrient Profile Model, 2nd ed. (2023)](https://www.who.int/europe/publications/i/item/WHO-EURO-2023-6894-46660-68492) |
| Daily sugar (≈50 g) & salt (5 g) context | [WHO sugars guideline](https://www.who.int/publications/i/item/WHO-NMH-NHD-15.3) · [WHO sodium](https://www.who.int/news-room/fact-sheets/detail/sodium-reduction) |
| A–E grade | [Nutri-Score 2023 algorithm](https://en.wikipedia.org/wiki/Nutri-Score) |
| Flagged additives | EU Reg. 1333/2008 (colours), EFSA (TiO₂), IARC, US FDA (Red 3, BVO), WHO (trans-fat) |

> **India note:** As of 2026 India has no finalised numeric front-of-pack thresholds (a Supreme Court "red-hexagon" order is pending), so NutriCompare uses the UK FSA / WHO numbers as its defensible basis while supporting ₹ pricing.

## 🧱 Tech stack

- **Vite + React + TypeScript** — a static SPA, no server code.
- **Tailwind CSS** — small, clean styling.
- **Tesseract.js** — in-browser OCR, **lazy-loaded** so it never bloats first paint (it downloads only when you first scan).
- **Open Food Facts** public API — optional client-side enrichment.

The main bundle is ~**82 KB gzipped**; OCR assets load on demand. Perfect for the **Vercel Hobby** free tier (pure static hosting → no serverless functions, no cold starts, no usage ceilings to hit).

## 🚀 Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build → dist/
npm run preview  # preview the production build
```

## ☁️ Deploy free on Vercel

1. Push this repo to GitHub.
2. In [Vercel](https://vercel.com/new), **Import** the GitHub repo.
3. Vercel auto-detects Vite — framework **Vite**, build `npm run build`, output `dist`. Just click **Deploy**.
4. Every push to `main` redeploys automatically. `vercel.json` already handles SPA routing and long-term asset caching.

No environment variables are required.

## 🗂️ Project structure

```
src/
  data/
    categories.ts   # food categories (labels + basis) used for inferred-category rules
    rules.ts        # FSA bands, WHO limits, category ceilings, additives, allergens
  lib/
    units.ts        # unit families, price-per-base-unit math, food-category inference
    ocr.ts          # lazy Tesseract.js worker (image -> text)
    parse.ts        # label text -> structured fields (size+unit, price, nutrition, ingredients)
    off.ts          # Open Food Facts lookup (barcode / name)
    analyze.ts      # the scoring engine: value + optional flags + Nutri-Score grade
    util.ts         # formatting + flag colour styles
  components/
    AddProduct.tsx   # enter / scan / lookup input, with optional nutrition section
    ComparisonTable.tsx
    ProductDetail.tsx
    Chips.tsx
    icons.tsx        # inline SVG icon set
  types.ts
  App.tsx
```

## 🛣️ Ideas for later

- Portion-size red flags (FSA red-per-portion rule).
- Barcode scanning from the camera (not just typed barcodes).
- Shareable comparison links.
- More categories and localisation.
