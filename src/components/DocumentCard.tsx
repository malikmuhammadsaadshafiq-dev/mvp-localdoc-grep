'use client'

import { FileText, Trash2, Calendar, HardDrive } from 'lucide-react'
import { cn, formatBytes } from '@/lib/utils'

interface Match {
  text: string
  lineNumber: number
  context: string
}

interface Document {
  id: string
  name: string
  type: string
  size: number
  content: string
  dateAdded: string
  matches?: Match[]
}

interface DocumentCardProps {
  document: Document
  onDelete: (id: string) => void
  searchQuery?: string
}

export function DocumentCard({ document, onDelete, searchQuery }: DocumentCardProps) {
  const highlightMatch = (text: string) => {
    if (!searchQuery) return text
    try {
      const regex = new RegExp(`(${searchQuery})`, 'gi')
      return text.replace(regex, '<mark class="bg-accent/30 text-text-primary px-0.5 rounded">$1</mark>')
    } catch {
      return text
    }
  }

  return (
    <div className="group bg-bg-raised border border-border-default rounded-8 p-4 hover:border-border-strong transition-all duration-150">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-6 bg-bg-overlay flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4 text-accent" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-text-primary truncate" title={document.name}>
              {document.name}
            </h3>
            <div className="flex items-center gap-3 mt-0.5 text-xs text-text-tertiary">
              <span className="flex items-center gap-1">
                <HardDrive className="w-3 h-3" />
                {formatBytes(document.size)}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {document.dateAdded}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={() => onDelete(document.id)}
          className="opacity-0 group-hover:opacity-100 p-1.5 text-text-tertiary hover:text-error hover:bg-error/10 rounded-4 transition-all"
          title="Delete document"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      
      {document.matches && document.matches.length > 0 && (
        <div className="space-y-2 mt-3 pt-3 border-t border-border-default">
          <p className="text-xs font-medium text-text-secondary mb-2">
            {document.matches.length} match{document.matches.length !== 1 ? 'es' : ''}
          </p>
          {document.matches.slice(0, 3).map((match, idx) => (
            <div key={idx} className="text-xs bg-bg-base rounded-4 p-2 border border-border-default">
              <span className="text-text-tertiary font-variant-numeric">Line {match.lineNumber}:</span>
              <p 
                className="text-text-secondary mt-1 font-mono truncate"
                dangerouslySetInnerHTML={{ __html: highlightMatch(match.context) }}
              />
            </div>
          ))}
          {document.matches.length > 3 && (
            <p className="text-xs text-text-tertiary pl-2">
              +{document.matches.length - 3} more matches
            </p>
          )}
        </div>
      )}
      
      {!document.matches && (
        <p className="text-xs text-text-secondary line-clamp-2 mt-2">
          {document.content.substring(0, 150)}...
        </p>
      )}
    </div>
  )
}