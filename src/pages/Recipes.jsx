import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import RecipeCard from '../components/RecipeCard.jsx'
import TagFilter from '../components/TagFilter.jsx'
import AddRecipeModal from '../components/AddRecipeModal.jsx'

const SORTS = {
  oldest_cooked: {
    label: "Haven't made in a while",
    cmp: (a, b) => {
      const av = a.last_cooked ? new Date(a.last_cooked).getTime() : 0
      const bv = b.last_cooked ? new Date(b.last_cooked).getTime() : 0
      return av - bv
    },
  },
  title: { label: 'Title', cmp: (a, b) => a.title.localeCompare(b.title) },
  newest: { label: 'Newest added', cmp: (a, b) => new Date(b.created_at) - new Date(a.created_at) },
}

export default function Recipes() {
  const [recipes, setRecipes] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [selectedTags, setSelectedTags] = useState([])
  const [sort, setSort] = useState('oldest_cooked')
  const [showAdd, setShowAdd] = useState(false)

  async function load() {
    setLoading(true)
    const { data, error } = await supabase.from('recipes').select('*').order('created_at', { ascending: false })
    if (!error) setRecipes(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    let list = recipes
    if (query) {
      const q = query.toLowerCase()
      list = list.filter((r) => r.title.toLowerCase().includes(q))
    }
    if (selectedTags.length > 0) {
      list = list.filter((r) => selectedTags.some((t) => (r.tags || []).includes(t)))
    }
    return [...list].sort(SORTS[sort].cmp)
  }, [recipes, query, selectedTags, sort])

  function toggleTag(t) {
    setSelectedTags((curr) => curr.includes(t) ? curr.filter((x) => x !== t) : [...curr, t])
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6">
      <aside className="space-y-4">
        <div className="text-sm font-semibold text-gray-900">Filter</div>
        <TagFilter selected={selectedTags} onToggle={toggleTag} />
        {selectedTags.length > 0 && (
          <button onClick={() => setSelectedTags([])} className="text-xs text-gray-600 hover:text-gray-900">
            Clear filters
          </button>
        )}
      </aside>
      <div>
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <input
            type="text"
            placeholder="Search by title…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 min-w-[180px] px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
          <select value={sort} onChange={(e) => setSort(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm bg-white">
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <button onClick={() => setShowAdd(true)}
            className="px-3 py-2 bg-gray-900 text-white rounded-md text-sm hover:bg-gray-800">
            + Add recipe
          </button>
        </div>
        {loading && <div className="text-gray-500">Loading…</div>}
        {!loading && filtered.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            {recipes.length === 0
              ? 'No recipes yet. Click "Add recipe" to upload your first JSON.'
              : 'No recipes match your filters.'}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((r) => <RecipeCard key={r.id} recipe={r} />)}
        </div>
      </div>
      {showAdd && (
        <AddRecipeModal
          onClose={() => setShowAdd(false)}
          onSaved={() => { setShowAdd(false); load() }}
        />
      )}
    </div>
  )
}
