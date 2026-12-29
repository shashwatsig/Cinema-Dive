import { useRef } from 'react'
import { Search, X } from 'lucide-react'

const SearchField = ({
  value,
  onChange,
  onClear,
  placeholder = 'Search...',
  ariaLabel = 'Search',
  autoFocus = false,
  className = ''
}) => {
  const inputRef = useRef(null)

  const handleClear = () => {
    if (onClear) onClear()
    else onChange({ target: { value: '' } })
    inputRef.current?.focus()
  }

  return (
    <div className={`cd-filter-search-wrap ${className}`}>
      <Search size={16} strokeWidth={1.75} className="cd-filter-search-icon" aria-hidden="true" />
      <input
        ref={inputRef}
        type="text"
        className="filter-search"
        placeholder={placeholder}
        aria-label={ariaLabel}
        value={value}
        onChange={onChange}
        autoFocus={autoFocus}
      />
      {value && (
        <button
          type="button"
          className="cd-filter-search-clear"
          onClick={handleClear}
          aria-label="Clear search"
        >
          <X size={14} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export default SearchField
