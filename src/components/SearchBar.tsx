'use client'

import { Search, Regex, Fingerprint } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  mode: 'regex' | 'fuzzy'
  onModeChange: (mode: 'regex' | 'fuzzy') => void
  onSearch: () => void
}

export function SearchBar({ value, onChange, mode, onModeChange, onSearch }: SearchBarProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSearch()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary" />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={mode === 'regex' ? 'e.g., (revenue|profit)\s+\$[0-9]+' : 'e.g., financial report revenue'}
            className="w-full h-9 pl-9 pr-4 bg-bg-base border border-border-default rounded-6 text-sm text-text-primary placeholder:text-text-tertiary focus:border-accent focus:ring-1 focus:ring-accent/20 outline-none transition-all"
          />
        </div>
        <button
          type="submit"
          className="h-9 px-4 bg-accent hover:bg-accent-hover text-black font-medium text-sm rounded-6 transition-colors"
        >
          Search
        </button>
      </div>
      
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onModeChange('regex')}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-6 text-xs font-medium transition-all',
            mode === 'regex' 
              ? 'bg-accent/20 text-accent border border-accent/30' 
              : 'bg-bg-raised text-text-secondary border border-border-default hover:border-border-strong'
          )}
        >
          <Regex className="w-3.5 h-3.5" />
          Regex
        </button>
        <button
          type="button"
          onClick={() => onModeChange('fuzzy')}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-6 text-xs font-medium transition-all',
            mode === 'fuzzy' 
              ? 'bg-accent/20 text-accent border border-accent/30' 
              : 'bg-bg-raised text-text-secondary border border-border-default hover:border-border-strong'
          )}
        >
          <Fingerprint className="w-3.5 h-3.5" />
          Fuzzy
        </button>
      </div>
    </form>
  )
}