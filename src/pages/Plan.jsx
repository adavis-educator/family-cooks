import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import RecipeCard from '../components/RecipeCard.jsx'
import TagFilter from '../components/TagFilter.jsx'

export default function Plan() {
  const [plan, setPlan] = useState(null)
  const [planRecipes, setPlanRecipes] = useState([])
  const [allRecipes, setAllRecipes] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [selectedTags, setSelectedTags] = useState([])
  const [creating, setCreating] = useState(false)

  async function loadAll() {
    setLoading(true)
    const { data: plans } = await supabase.from('meal_plans').select('*').eq('is_active', true).limit(1)
    const active = plans?.[0] || null
    setPlan(active)
    if (active) {
      const { data: mpr } = await supabase.from('meal_plan_recipes').select('*').eq('meal_plan_id', active.id)
      setPlanRecipes(mpr || [])
    } else {
      setPlanRecipes([])
    }
    const { data: rs } = await supabase.from('recipes').select('*').order('created_at', { ascending: false })
    setAllRecipes(rs || [])
    setLoading(false)
  }

  useEffect(() => { loadAll() }, [])

  async function createPlan() {
    setCreating(true)
    const today = new Date()
    const name = `Week of ${today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
    const previousPlanId = plan?.id
    if (plan) {
      await supabase.from('meal_plans').update({ is_active: false }).eq('id', plan.id)
    }
    const { data: created, error } = await supabase.from('meal_plans').insert({ name, is_active: true }).select().single()
    setCreating(false)
    if (error) return alert(error.message)
    if (created) {
      if (previousPlanId) {
        localStorage.removeItem(`shopping:${previousPlanId}`)
        localStorage.removeItem(`pantry-checked:${previousPlanId}`)
        localStorage.removeItem(`pantry-qty:${previousPlanId}`)
      }
      setPlan(created)
      setPlanRecipes([])
    }
  }

  async function toggleRecipe(recipe) {
    if (!plan) return
    const existing = planRecipes.find((p) => p.recipe_id === recipe.id)
    if (existing) {
      await supabase.from('meal_plan_recipes').delete()
        .eq('meal_plan_id', plan.id).eq('recipe_id', recipe.id)
      setPlanRecipes((curr) => curr.filter((p) => p.recipe_id !== recipe.id))
    } else {
      const row = { meal_plan_id: plan.id, recipe_id: recipe.id, cooked: false }
      await supabase.from('meal_plan_recipes').insert(row)
      setPlanRecipes((curr) => [...curr, row])
    }
  }

  async function toggleCooked(recipeId, currentCooked) {
    if (!plan) return
    const today = new Date().toISOString().slice(0, 10)
    const update = currentCooked
      ? { cooked: false, cooked_date: null }
      : { cooked: true, cooked_date: today }
    const { error } = await supabase.from('meal_plan_recipes').update(update)
      .eq('meal_plan_id', plan.id).eq('recipe_id', recipeId)
    if (error) return alert(error.message)
    setPlanRecipes((curr) => curr.map((p) => p.recipe_id === recipeId ? { ...p, ...update } : p))
    if (!currentCooked) {
      setAllRecipes((curr) => curr.map((r) => r.id === recipeId ? { ...r, last_cooked: today } : r))
    }
  }

  const planRecipeIds = new Set(planRecipes.map((p) => p.recipe_id))
  const planRecipeFull = allRecipes
    .filter((r) => planRecipeIds.has(r.id))
    .map((r) => ({ ...r, ...planRecipes.find((p) => p.recipe_id === r.id) }))

  const filtered = useMemo(() => {
    let list = allRecipes
    if (query) {
      const q = query.toLowerCase()
      list = list.filter((r) => r.title.toLowerCase().includes(q))
    }
    if (selectedTags.length > 0) {
      list = list.filter((r) => selectedTags.some((t) => (r.tags || []).includes(t)))
    }
    return list
  }, [allRecipes, query, selectedTags])

  function toggleTag(t) {
    setSelectedTags((curr) => curr.includes(t) ? curr.filter((x) => x !== t) : [...curr, t])
  }

  if (loading) return <div className="text-gray-500">Loading…</div>

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
          <div>
            <h1 className="text-xl font-semibold">{plan ? plan.name : 'No active plan'}</h1>
            <p className="text-sm text-gray-600">
              {plan ? `${planRecipes.length} recipe${planRecipes.length === 1 ? '' : 's'}` : 'Create a plan to start adding recipes.'}
            </p>
          </div>
          <button onClick={createPlan} disabled={creating}
            className="px-3 py-2 bg-gray-900 text-white rounded-md text-sm hover:bg-gray-800 disabled:opacity-50">
            {creating ? 'Creating…' : 'New plan'}
          </button>
        </div>
        {planRecipeFull.length === 0 ? (
          <p className="text-sm text-gray-500">{plan ? 'Pick recipes below to add them to the plan.' : ''}</p>
        ) : (
          <ul className="divide-y divide-gray-200">
            {planRecipeFull.map((r) => (
              <li key={r.id} className="py-2 flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={!!r.cooked}
                  onChange={() => toggleCooked(r.id, r.cooked)}
                  className="h-4 w-4"
                />
                <span className={`flex-1 ${r.cooked ? 'line-through text-gray-400' : ''}`}>{r.title}</span>
                <button onClick={() => toggleRecipe(r)} className="text-xs text-gray-500 hover:text-red-600">Remove</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {plan && (
        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6">
          <aside className="space-y-4">
            <div className="text-sm font-semibold text-gray-900">Add recipes</div>
            <TagFilter selected={selectedTags} onToggle={toggleTag} />
            {selectedTags.length > 0 && (
              <button onClick={() => setSelectedTags([])} className="text-xs text-gray-600 hover:text-gray-900">
                Clear filters
              </button>
            )}
          </aside>
          <div>
            <input
              type="text"
              placeholder="Search by title…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md mb-4"
            />
            {filtered.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                {allRecipes.length === 0 ? 'Add recipes to the collection first.' : 'No recipes match your filters.'}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((r) => (
                <RecipeCard
                  key={r.id}
                  recipe={r}
                  selected={planRecipeIds.has(r.id)}
                  onClick={() => toggleRecipe(r)}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
