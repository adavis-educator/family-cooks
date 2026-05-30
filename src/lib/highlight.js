// Render-time bolding for step text. Two sources:
// 1. Ingredient display_text matches (e.g., "1/2 cup olive oil") — full phrase
// 2. Quantity patterns via regex (e.g., "5 minutes") — fallback for things not in
//    the ingredients list
// Underlying JSON is untouched.

const UNITS = [
  // volume
  'cups', 'cup', 'tbsps', 'tbsp', 'tablespoons', 'tablespoon',
  'tsps', 'tsp', 'teaspoons', 'teaspoon',
  'ml', 'milliliters', 'milliliter', 'l', 'liters', 'liter',
  // weight
  'oz', 'ounces', 'ounce', 'lbs', 'lb', 'pounds', 'pound',
  'g', 'grams', 'gram', 'kg', 'kilograms', 'kilogram',
  // count-ish containers
  'cans', 'can', 'cloves', 'clove', 'pinches', 'pinch',
  'bunches', 'bunch', 'packages', 'package', 'pkg',
  'slices', 'slice', 'pieces', 'piece', 'sprigs', 'sprig',
  // size descriptors (per spec: "1 large")
  'large', 'small', 'medium',
  // size measurements
  'inches', 'inch',
  // time (useful for kitchen scanning)
  'minutes', 'minute', 'mins', 'min', 'hours', 'hour', 'hrs', 'hr', 'seconds', 'second',
]

const NUM = String.raw`\d+(?:[./]\d+)?(?:-\d+(?:[./]\d+)?)?`
const UNIT_GROUP = `(?:${UNITS.join('|')})`
const QTY_RE_SOURCE = String.raw`\b(${NUM}(?:[-\s]+${UNIT_GROUP})+)\b`

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Find phrases to bold in step text.
 * Pass ingredients (with display_text) to bold full ingredient phrases.
 * Quantity regex is always applied as fallback.
 *
 * @returns array of strings and { bold: string } parts for rendering
 */
export function highlightStepText(text, ingredients = []) {
  if (!text) return []

  const spans = [] // { start, end }

  // 1. Ingredient display_text matches. Sort longest-first so "extra virgin olive oil"
  //    wins over "olive oil" when both appear in step text.
  const displayTexts = ingredients
    .map((i) => (i.display_text || '').trim())
    .filter((dt) => dt.length > 1)
    .sort((a, b) => b.length - a.length)

  for (const dt of displayTexts) {
    const re = new RegExp(escapeRegex(dt), 'gi')
    let m
    while ((m = re.exec(text)) !== null) {
      spans.push({ start: m.index, end: m.index + m[0].length })
      if (m.index === re.lastIndex) re.lastIndex++
    }
  }

  // 2. Quantity regex matches (catches things not in ingredients list)
  const qtyRe = new RegExp(QTY_RE_SOURCE, 'gi')
  let m
  while ((m = qtyRe.exec(text)) !== null) {
    spans.push({ start: m.index, end: m.index + m[0].length })
  }

  // 3. Sort and merge overlapping spans
  spans.sort((a, b) => a.start - b.start || a.end - b.end)
  const merged = []
  for (const s of spans) {
    const last = merged[merged.length - 1]
    if (last && s.start <= last.end) {
      last.end = Math.max(last.end, s.end)
    } else {
      merged.push({ ...s })
    }
  }

  // 4. Slice text into parts
  const parts = []
  let lastIdx = 0
  for (const sp of merged) {
    if (sp.start > lastIdx) parts.push(text.slice(lastIdx, sp.start))
    parts.push({ bold: text.slice(sp.start, sp.end) })
    lastIdx = sp.end
  }
  if (lastIdx < text.length) parts.push(text.slice(lastIdx))
  return parts
}

// Backward-compat alias (no ingredients = quantity-only bolding)
export const highlightQuantities = (text) => highlightStepText(text, [])
