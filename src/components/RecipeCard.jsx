import { Link } from 'react-router-dom'

function formatLastCooked(d) {
  if (!d) return 'Never made'
  const date = new Date(d)
  const today = new Date()
  const diffDays = Math.floor((today - date) / (1000 * 60 * 60 * 24))
  if (diffDays === 0) return 'Made today'
  if (diffDays === 1) return 'Made yesterday'
  if (diffDays < 30) return `Made ${diffDays} days ago`
  return `Last made ${date.toLocaleDateString()}`
}

export default function RecipeCard({ recipe, onClick, selected }) {
  const content = (
    <>
      <div className="aspect-video bg-gray-100 rounded-md mb-2 overflow-hidden">
        {recipe.photo_url ? (
          <img src={recipe.photo_url} alt={recipe.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300 text-3xl">🍳</div>
        )}
      </div>
      <div className="font-medium text-gray-900 line-clamp-2">{recipe.title}</div>
      <div className="text-xs text-gray-500 mt-1">{formatLastCooked(recipe.last_cooked)}</div>
      {recipe.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {recipe.tags.slice(0, 4).map((t) => (
            <span key={t} className="text-xs bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded">{t}</span>
          ))}
        </div>
      )}
    </>
  )
  const baseClass = `block p-3 rounded-lg border ${
    selected ? 'border-gray-900 ring-2 ring-gray-900' : 'border-gray-200'
  } bg-white hover:border-gray-400 transition-colors`

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${baseClass} text-left w-full`}>
        {content}
      </button>
    )
  }
  return (
    <Link to={`/recipes/${recipe.id}`} className={baseClass}>
      {content}
    </Link>
  )
}
