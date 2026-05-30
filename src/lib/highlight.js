// Render-time bolding of quantity patterns in step text.
// Operates on display text only; underlying JSON is untouched.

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

// Number forms: whole, decimal, fraction; optional hyphenated range.
const NUM = String.raw`\d+(?:[./]\d+)?(?:-\d+(?:[./]\d+)?)?`
const UNIT_GROUP = `(?:${UNITS.join('|')})`
// Number, then one-or-more (hyphen-or-space then unit). Handles "28-oz can", "1/4 cup", "1 large".
const QTY_RE_SOURCE = String.raw`\b(${NUM}(?:[-\s]+${UNIT_GROUP})+)\b`

/**
 * Split text into an array of strings and { bold: string } parts.
 * Caller renders bold parts inside <strong>.
 */
export function highlightQuantities(text) {
  if (!text) return []
  const re = new RegExp(QTY_RE_SOURCE, 'gi')
  const parts = []
  let lastIndex = 0
  let match
  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index))
    parts.push({ bold: match[0] })
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex))
  return parts
}
