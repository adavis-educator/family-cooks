import { CATEGORIES } from './tags.js'

// Aggregate ingredients across recipes; optionally append pantry items per category.
// - Recipe ingredients: group by normalized name + unit, sum quantity only when both match.
// - Multiple units for one name → multiple lines.
// - Staples: name only, no quantity.
// - Pantry items: appended at end of their category; never sum; show qty+unit if set.
// Returns: [{ category, lines: [{ key, label }] }] in order: staple, produce, protein, dairy, dry_goods
export function buildShoppingList(ingredients, pantryItems = []) {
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
  const order = ['staple', 'produce', 'protein', 'dairy', 'dry_goods']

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

  // Pantry items: append at end of their category section (creating section if needed).
  for (const item of pantryItems) {
    const cat = item.category
    let section = result.find((s) => s.category === cat)
    if (!section) {
      section = { category: cat, lines: [] }
      // insert in canonical order
      const insertIdx = result.findIndex((s) => order.indexOf(s.category) > order.indexOf(cat))
      if (insertIdx === -1) result.push(section)
      else result.splice(insertIdx, 0, section)
    }
    section.lines.push({
      key: `pantry|${item.id}`,
      label: formatPantryLabel(item),
    })
  }

  return result
}

function formatPantryLabel(item) {
  const parts = []
  if (item.default_quantity != null) parts.push(formatQty(item.default_quantity))
  if (item.default_unit) parts.push(item.default_unit)
  parts.push(item.name)
  return parts.join(' ')
}

function formatQty(n) {
  if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n))
  return (Math.round(n * 100) / 100).toString()
}
