// Render-time bolding for step text. Strategy:
// 1. Find every occurrence of each ingredient phrase (display_text and name)
//    in the step text.
// 2. For each match, look at the chars immediately before it: if they form a
//    quantity pattern (e.g., "1/2 cup", "3 lb"), extend the bold span backwards
//    to include the quantity so "1/2 cup olive oil" bolds as one phrase.
// 3. Also pick up free-standing quantity patterns ("5 minutes") as a fallback.
// 4. Merge overlapping spans, then render.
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
const QTY_RE_SOURCE = String.raw`\b${NUM}(?:[-\s]+${UNIT_GROUP})+\b`

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Build bold spans for step text. Ingredients param can be empty (then only
 * quantity patterns are bolded).
 *
 * @returns array of strings and { bold: string } parts for rendering
 */
export function highlightStepText(text, ingredients = []) {
  if (!text) return []

  const spans = [] // { start, end }

  // Collect unique ingredient phrases: both display_text and name.
  // Sort longest first so "extra virgin olive oil" wins over "olive oil"
  // when both could match.
  const phraseSet = new Set()
  for (const ing of ingredients) {
    if (ing.display_text && ing.display_text.trim().length > 1) {
      phraseSet.add(ing.display_text.trim())
    }
    if (ing.name && ing.name.trim().length > 1) {
      phraseSet.add(ing.name.trim())
    }
  }
  const phrases = Array.from(phraseSet).sort((a, b) => b.length - a.length)

  // Pattern for matching a quantity at the END of a string (so we can look
  // back from an ingredient match position to see if a quantity precedes).
  const qtyTailPattern = new RegExp(QTY_RE_SOURCE + String.raw`\s*$`, 'i')

  for (const phrase of phrases) {
    // Word-boundary so "salt" doesn't match "saltwater"
    const re = new RegExp(String.raw`\b` + escapeRegex(phrase) + String.raw`\b`, 'gi')
    let m
    while ((m = re.exec(text)) !== null) {
      let start = m.index
      const end = m.index + m[0].length

      // Look backwards: if a quantity pattern sits right before this phrase,
      // extend the bold span to include it.
      const before = text.slice(0, start)
      const tail = before.match(qtyTailPattern)
      if (tail) start = tail.index

      spans.push({ start, end })
      if (m.index === re.lastIndex) re.lastIndex++
    }
  }

  // Free-standing quantity patterns (e.g., "5 minutes", "30 to 40 minutes")
  // not tied to any ingredient.
  const qtyRe = new RegExp(QTY_RE_SOURCE, 'gi')
  let m
  while ((m = qtyRe.exec(text)) !== null) {
    spans.push({ start: m.index, end: m.index + m[0].length })
  }

  // Sort and merge overlapping/adjacent spans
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

  // Slice text into rendered parts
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
