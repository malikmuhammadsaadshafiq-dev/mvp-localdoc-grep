'use client'

import { useState, useRef } from 'react'
import { Upload, FileText, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FileUploaderProps {
  onFilesSelected: (files: FileList) => void
  isProcessing: boolean
}

export function FileUploader({ onFilesSelected, isProcessing }: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files)
    }
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={cn(
        'relative border-2 border-dashed rounded-8 p-8 text-center cursor-pointer transition-all duration-150',
        isDragging 
          ? 'border-accent bg-accent/10' 
          : 'border-border-default bg-bg-raised hover:border-border-strong hover:bg-bg-hover'
      )}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.txt,.md,.csv,.json,.xml,.doc,.docx"
        onChange={handleChange}
        className="hidden"
      />
      
      {isProcessing ? (
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-text-secondary text-sm">Processing documents...</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-8 bg-bg-overlay flex items-center justify-center">
            <Upload className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="text-text-primary font-medium text-sm">Drop files here or click to browse</p>
            <p className="text-text-tertiary text-xs mt-1">PDF, TXT, CSV, JSON, XML up to 50MB</p>
          </div>
        </div>
      )}
    </div>
  )
}