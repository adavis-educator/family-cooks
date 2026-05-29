export const TAG_GROUPS = {
  Protein: ['chicken', 'fish', 'beef', 'pork', 'lamb', 'vegetarian', 'vegan'],
  Style: ['pasta', 'pizza', 'soup', 'stew', 'salad', 'sandwich', 'stir-fry', 'curry', 'taco', 'grain-bowl', 'casserole'],
  Meal: ['breakfast', 'lunch', 'dinner', 'snack', 'dessert'],
  Effort: ['weeknight', 'weekend'],
  Other: ['kid-friendly', 'leftovers-good', 'one-pot'],
}

export const ALL_TAGS = Object.values(TAG_GROUPS).flat()

export const CATEGORIES = ['produce', 'protein', 'dry_goods', 'dairy', 'staple']

export const CATEGORY_LABELS = {
  produce: 'Produce',
  protein: 'Protein',
  dry_goods: 'Dry Goods',
  dairy: 'Dairy',
  staple: 'Staples (check pantry)',
}

export const UNITS = ['cup', 'tbsp', 'tsp', 'oz', 'lb', 'g', 'kg', 'ml', 'l', 'count', 'pinch', 'clove', 'can', 'bunch']
