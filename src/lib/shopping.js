import { CATEGORIES } from './tags.js'

// Aggregate ingredients across recipes.
// - Group by normalized name (lowercase, trimmed)
// - Within each name, group by unit (exact match)
// - Sum quantity only when name AND unit match
// - If a name has multiple units, list each unit-group as a separate line
// - Staples: just the name, no quantities
// Returns: [{ category, lines: [{ key, label }] }] in order: staple, produce, protein, dairy, dry_goods
export function buildShoppingList(ingredients) {
  const sections = {}
  for (const cat of CATEGORIES) sections[cat] = new Map()

  for (const ing of ingredients) {
    const name = (ing.name || '').trim().toLowerCase()
    if (!name) continue
    const cat = ing.category || 'staple'
    const section = sections[cat] || (sections[cat] = new Map())

    if (cat === 'staple') {
      section.set(name, { name })
      continue
    }

    let group = section.get(name)
    if (!group) {
      group = { name, units: new Map() }
      section.set(name, group)
    }
    const unitKey = ing.unit || ''
    let bucket = group.units.get(unitKey)
    if (!bucket) {
      bucket = { unit: ing.unit || null, quantity: 0, hasQuantity: false }
      group.units.set(unitKey, bucket)
    }
    if (ing.quantity != null) {
      bucket.quantity += Number(ing.quantity)
      bucket.hasQuantity = true
    }
  }

  const result = []

  if (sections.staple && sections.staple.size > 0) {
    result.push({
      category: 'staple',
      lines: Array.from(sections.staple.values())
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((g) => ({ key: `staple|${g.name}`, label: g.name })),
    })
  }

  for (const cat of ['produce', 'protein', 'dairy', 'dry_goods']) {
    const sec = sections[cat]
    if (!sec || sec.size === 0) continue
    const lines = []
    const groups = Array.from(sec.values()).sort((a, b) => a.name.localeCompare(b.name))
    for (const group of groups) {
      for (const bucket of group.units.values()) {
        const qty = bucket.hasQuantity ? formatQty(bucket.quantity) : ''
        const unit = bucket.unit || ''
        const label = [qty, unit, group.name].filter(Boolean).join(' ')
        lines.push({ key: `${cat}|${group.name}|${unit}`, label })
      }
    }
    result.push({ category: cat, lines })
  }

  return result
}

function formatQty(n) {
  if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n))
  return (Math.round(n * 100) / 100).toString()
}
