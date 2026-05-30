export const TAG_GROUPS = {
  Protein: ['chicken', 'fish', 'beef', 'pork', 'lamb', 'vegetarian', 'vegan'],
  Style: ['pasta', 'pizza', 'soup', 'stew', 'salad', 'sandwich', 'stir-fry', 'curry', 'taco', 'grain-bowl', 'casserole'],
  Meal: ['breakfast', 'lunch', 'dinner', 'snack', 'dessert'],
  Effort: ['weeknight', 'weekend'],
  Other: ['kid-friendly', 'leftovers-good', 'one-pot'],
}

export const ALL_TAGS = Object.values(TAG_GROUPS).flat()

// Order follows typical grocery store flow. Used everywhere: dropdowns,
// shopping list section order, etc.
export const CATEGORIES = [
  'staple',
  'produce',
  'bakery',
  'protein',
  'dairy',
  'frozen',
  'dry_goods',
  'beverages',
  'snacks',
]

export const CATEGORY_LABELS = {
  staple: 'Staples (check pantry)',
  produce: 'Produce',
  bakery: 'Bakery',
  protein: 'Protein',
  dairy: 'Dairy',
  frozen: 'Frozen',
  dry_goods: 'Dry Goods',
  beverages: 'Beverages',
  snacks: 'Snacks',
}

export const UNITS = ['cup', 'tbsp', 'tsp', 'oz', 'lb', 'g', 'kg', 'ml', 'l', 'count', 'pinch', 'clove', 'can', 'bunch']
