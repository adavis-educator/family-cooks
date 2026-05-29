import { TAG_GROUPS } from '../lib/tags.js'

export default function TagFilter({ selected, onToggle }) {
  return (
    <div className="space-y-4">
      {Object.entries(TAG_GROUPS).map(([group, tags]) => (
        <div key={group}>
          <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">{group}</div>
          <div className="flex flex-wrap gap-1">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onToggle(tag)}
                className={`text-xs px-2 py-1 rounded border ${
                  selected.includes(tag)
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white text-gray-700 border-gray-300 hover:border-gray-500'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
