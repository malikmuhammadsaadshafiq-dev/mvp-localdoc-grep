'use client'

import { useState, useEffect, useCallback } from 'react'
import * as pdfjs from 'pdfjs-dist'
import Fuse from 'fuse.js'
import { 
  FileText, 
  Search, 
  Upload, 
  Trash2, 
  Download, 
  Settings, 
  LayoutDashboard, 
  Home,
  X,
  Check,
  AlertCircle,
  FileSpreadsheet,
  Moon,
  Sun,
  User,
  Database,
  Clock,
  HardDrive,
  Activity,
  ChevronRight,
  ExternalLink
} from 'lucide-react'
import { cn, formatBytes } from '@/lib/utils'
import { FileUploader } from '@/components/FileUploader'
import { SearchBar } from '@/components/SearchBar'
import { DocumentCard } from '@/components/DocumentCard'

if (typeof window !== 'undefined') {
  pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`
}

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

export default function LocalDocGrep() {
  const [documents, setDocuments] = useState<Document[]>([
    {
      id: '1',
      name: 'Q4_Financial_Report_2023.pdf',
      type: 'application/pdf',
      size: 2450000,
      content: 'Financial Report Q4 2023. Revenue increased by 15% compared to Q3, reaching $4.2M. Operating expenses reduced by 8% due to optimization efforts. Net profit margin improved to 22%.',
      dateAdded: '2024-01-15',
      matches: []
    },
    {
      id: '2',
      name: 'Project_Aurora_Specs.txt',
      type: 'text/plain',
      size: 45000,
      content: 'Project Aurora Technical Specifications. The system utilizes advanced encryption protocols (AES-256) for data protection. Maximum throughput: 10,000 requests per second. Latency target: <50ms.',
      dateAdded: '2024-02-20',
      matches: []
    },
    {
      id: '3',
      name: 'Contract_Services_Agreement.pdf',
      type: 'application/pdf',
      size: 890000,
      content: 'Services Agreement dated March 1, 2024. Contractor agrees to provide consulting services for a period of 12 months. Payment terms: Net 30 days. Confidentiality clause applies to all proprietary information.',
      dateAdded: '2024-03-01',
      matches: []
    },
    {
      id: '4',
      name: 'Meeting_Notes_Engineering.txt',
      type: 'text/plain',
      size: 12000,
      content: 'Engineering Standup Notes - March 15, 2024. Sarah Chen presented the new database schema. Action items: 1) Update API documentation 2) Fix authentication bug in login flow 3) Deploy staging environment by Friday.',
      dateAdded: '2024-03-15',
      matches: []
    },
    {
      id: '5',
      name: 'Research_Climate_Impact.pdf',
      type: 'application/pdf',
      size: 3200000,
      content: 'Climate Impact Analysis 2024. Global temperatures rose by 1.2°C above pre-industrial levels. Arctic ice coverage decreased by 13% year-over-year. Carbon emissions from transportation sector: 8.5 GT CO2 equivalent.',
      dateAdded: '2024-03-20',
      matches: []
    },
    {
      id: '6',
      name: 'Employee_Handbook_2024.pdf',
      type: 'application/pdf',
      size: 1500000,
      content: 'Employee Handbook - Effective January 1, 2024. Remote work policy: Employees may work remotely up to 3 days per week. Benefits include health insurance, 401k matching at 6%, and unlimited PTO subject to manager approval.',
      dateAdded: '2024-01-05',
      matches: []
    },
    {
      id: '7',
      name: 'Security_Audit_Results.txt',
      type: 'text/plain',
      size: 28000,
      content: 'Security Audit Findings - February 2024. Critical vulnerabilities found: 0. High priority: 3 (SQL injection in legacy endpoint, XSS in comment field, insecure direct object reference). Remediation deadline: March 30, 2024.',
      dateAdded: '2024-02-28',
      matches: []
    },
    {
      id: '8',
      name: 'Marketing_Strategy_Q1.pdf',
      type: 'application/pdf',
      size: 1800000,
      content: 'Marketing Strategy Q1 2024. Target demographic: Professionals aged 25-45 in urban areas. Budget allocation: 40% digital advertising, 30% content marketing, 20% events, 10% PR. KPI: Increase brand awareness by 25%.',
      dateAdded: '2024-01-10',
      matches: []
    },
    {
      id: '9',
      name: 'API_Documentation_v2.txt',
      type: 'text/plain',
      size: 56000,
      content: 'API Documentation Version 2.0. Base URL: https://api.example.com/v2. Authentication: Bearer token required. Rate limit: 1000 requests per hour. Endpoints: GET /users, POST /users, DELETE /users/{id}.',
      dateAdded: '2024-03-10',
      matches: []
    },
    {
      id: '10',
      name: 'Legal_Disclosure_FY2023.pdf',
      type: 'application/pdf',
      size: 4100000,
      content: 'Legal Disclosure Fiscal Year 2023. The company acknowledges pending litigation regarding patent infringement case #2023-445. Estimated liability range: $2M-$5M. Insurance coverage applies up to $10M.',
      dateAdded: '2024-02-15',
      matches: []
    },
    {
      id: '11',
      name: 'Product_Roadmap.txt',
      type: 'text/plain',
      size: 34000,
      content: 'Product Roadmap 2024-2025. Q2 2024: Launch mobile app v3.0 with offline sync. Q3 2024: AI-powered search functionality. Q4 2024: Enterprise security features. Q1 2025: International expansion to EU markets.',
      dateAdded: '2024-03-25',
      matches: []
    },
    {
      id: '12',
      name: 'Incident_Report_March.txt',
      type: 'text/plain',
      size: 18000,
      content: 'Incident Report #442 - March 22, 2024. Service outage duration: 47 minutes. Root cause: Database connection pool exhaustion. Impact: 12,000 users unable to access dashboard. Resolution: Restarted connection pool and implemented circuit breaker pattern.',
      dateAdded: '2024-03-22',
      matches: []
    }
  ])
  
  const [activeTab, setActiveTab] = useState<'home' | 'dashboard' | 'settings'>('home')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchMode, setSearchMode] = useState<'regex' | 'fuzzy'>('regex')
  const [loading, setLoading] = useState(true)
  const [uploadLoading, setUploadLoading] = useState(false)
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null)
  const [userName, setUserName] = useState('Researcher')
  const [darkMode, setDarkMode] = useState(true)
  const [sortBy, setSortBy] = useState('date')
  const [searchResults, setSearchResults] = useState<Document[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 800)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const saved = localStorage.getItem('localdoc_documents')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        if (parsed.length > 0) setDocuments(parsed)
      } catch (e) {
        console.error('Failed to load documents')
      }
    }
    const savedName = localStorage.getItem('localdoc_username')
    if (savedName) setUserName(savedName)
    const savedMode = localStorage.getItem('localdoc_darkmode')
    if (savedMode) setDarkMode(savedMode === 'true')
  }, [])

  useEffect(() => {
    localStorage.setItem('localdoc_documents', JSON.stringify(documents))
  }, [documents])

  useEffect(() => {
    localStorage.setItem('localdoc_username', userName)
  }, [userName])

  useEffect(() => {
    localStorage.setItem('localdoc_darkmode', darkMode.toString())
  }, [darkMode])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const extractPDFText = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer()
    const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise
    let text = ''
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const content = await page.getTextContent()
      text += content.items.map((item: any) => item.str).join(' ') + '\n'
    }
    return text
  }

  const handleFileUpload = async (files: FileList) => {
    setUploadLoading(true)
    const newDocs: Document[] = []
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      if (file.size > 50 * 1024 * 1024) {
        setToast({ message: `${file.name} exceeds 50MB limit`, type: 'error' })
        continue
      }
      
      try {
        let content = ''
        if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
          content = await extractPDFText(file)
        } else {
          content = await file.text()
        }
        
        newDocs.push({
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          type: file.type || 'text/plain',
          size: file.size,
          content: content,
          dateAdded: new Date().toISOString().split('T')[0],
          matches: []
        })
      } catch (error) {
        setToast({ message: `Failed to process ${file.name}`, type: 'error' })
      }
    }
    
    if (newDocs.length > 0) {
      setDocuments(prev => [...prev, ...newDocs])
      setToast({ message: `Processed ${newDocs.length} files`, type: 'success' })
    }
    setUploadLoading(false)
  }

  const performSearch = useCallback(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      setHasSearched(false)
      return
    }
    
    setHasSearched(true)
    let results: Document[] = []
    
    if (searchMode === 'regex') {
      try {
        const regex = new RegExp(searchQuery, 'gi')
        results = documents.map(doc => {
          const matches: Match[] = []
          const lines = doc.content.split('\n')
          lines.forEach((line, idx) => {
            const match = line.match(regex)
            if (match) {
              matches.push({
                text: match[0],
                lineNumber: idx + 1,
                context: line.trim().substring(0, 100)
              })
            }
          })
          return { ...doc, matches }
        }).filter(doc => doc.matches.length > 0)
      } catch (e) {
        setToast({ message: 'Invalid regex pattern', type: 'error' })
        return
      }
    } else {
      const fuse = new Fuse(documents, {
        keys: ['content', 'name'],
        threshold: 0.4,
        includeMatches: true
      })
      const fuseResults = fuse.search(searchQuery)
      results = fuseResults.map(result => ({
        ...result.item,
        matches: [{ text: searchQuery, lineNumber: 1, context: result.item.content.substring(0, 100) }]
      }))
    }
    
    if (sortBy === 'date') {
      results.sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime())
    } else if (sortBy === 'name') {
      results.sort((a, b) => a.name.localeCompare(b.name))
    } else if (sortBy === 'size') {
      results.sort((a, b) => b.size - a.size)
    }
    
    setSearchResults(results)
  }, [searchQuery, searchMode, documents, sortBy])

  const exportToCSV = () => {
    if (searchResults.length === 0) {
      setToast({ message: 'No results to export', type: 'error' })
      return
    }
    
    let csv = 'Document Name,Match Text,Context,Line Number,Date Added\n'
    searchResults.forEach(doc => {
      doc.matches?.forEach(match => {
        const escapedContext = match.context.replace(/"/g, '""')
        csv += `"${doc.name}","${match.text}","${escapedContext}",${match.lineNumber},"${doc.dateAdded}"\n`
      })
    })
    
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `search_results_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    setToast({ message: 'CSV exported successfully', type: 'success' })
  }

  const deleteDocument = (id: string) => {
    setDocuments(prev => prev.filter(d => d.id !== id))
    setSearchResults(prev => prev.filter(d => d.id !== id))
    setShowDeleteConfirm(null)
    setToast({ message: 'Document removed', type: 'success' })
  }

  const clearAllData = () => {
    setDocuments([])
    setSearchResults([])
    localStorage.removeItem('localdoc_documents')
    setToast({ message: 'All data cleared', type: 'success' })
  }

  const copyDataToClipboard = () => {
    const data = JSON.stringify(documents, null, 2)
    navigator.clipboard.writeText(data)
    setToast({ message: 'Data copied to clipboard', type: 'success' })
  }

  const handleSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setToast({ message: 'Settings saved', type: 'success' })
  }

  const totalDocs = documents.length
  const totalSize = documents.reduce((acc, doc) => acc + doc.size, 0)
  const totalMatches = searchResults.reduce((acc, doc) => acc + (doc.matches?.length || 0), 0)

  const filteredDocs = documents.filter(doc => 
    doc.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    doc.content.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <div className="w-full max-w-md space-y-4 p-6">
          <div className="h-8 w-48 skeleton rounded-4" />
          <div className="h-32 w-full skeleton rounded-8" />
          <div className="space-y-2">
            <div className="h-4 w-full skeleton rounded-4" />
            <div className="h-4 w-3/4 skeleton rounded-4" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg-base flex">
      {/* Sidebar */}
      <aside 
        className={cn(
          'bg-bg-raised border-r border-border-default flex flex-col transition-all duration-200',
          sidebarCollapsed ? 'w-12' : 'w-56'
        )}
      >
        <div className="h-12 border-b border-border-default flex items-center px-3">
          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1.5 hover:bg-bg-hover rounded-4 text-text-secondary"
          >
            <ChevronRight className={cn('w-4 h-4 transition-transform', !sidebarCollapsed && 'rotate-180')} />
          </button>
          {!sidebarCollapsed && (
            <span className="ml-2 font-semibold text-text-primary text-sm">LocalDoc</span>
          )}
        </div>
        
        <nav className="flex-1 py-2 px-2 space-y-1">
          <button
            onClick={() => setActiveTab('home')}
            className={cn(
              'w-full flex items-center gap-3 px-2 py-1.5 rounded-6 text-sm font-medium transition-all',
              activeTab === 'home' 
                ? 'bg-accent/10 text-accent' 
                : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
            )}
          >
            <Home className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Search</span>}
          </button>
          <button
            onClick={() => setActiveTab('dashboard')}
            className={cn(
              'w-full flex items-center gap-3 px-2 py-1.5 rounded-6 text-sm font-medium transition-all',
              activeTab === 'dashboard' 
                ? 'bg-accent/10 text-accent' 
                : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
            )}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Dashboard</span>}
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={cn(
              'w-full flex items-center gap-3 px-2 py-1.5 rounded-6 text-sm font-medium transition-all',
              activeTab === 'settings' 
                ? 'bg-accent/10 text-accent' 
                : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
            )}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Settings</span>}
          </button>
        </nav>
        
        {!sidebarCollapsed && (
          <div className="p-3 border-t border-border-default">
            <div className="flex items-center gap-2 text-xs text-text-tertiary">
              <Database className="w-3 h-3" />
              <span>{totalDocs} docs</span>
              <span className="mx-1">•</span>
              <span>{formatBytes(totalSize)}</span>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-12 border-b border-border-default bg-bg-base flex items-center justify-between px-4 shrink-0">
          <h1 className="text-sm font-medium text-text-primary">
            {activeTab === 'home' && 'Document Search'}
            {activeTab === 'dashboard' && 'Analytics Dashboard'}
            {activeTab === 'settings' && 'Application Settings'}
          </h1>
          <div className="flex items-center gap-3">
            <span className="text-xs text-text-secondary">{userName}</span>
            <div className="w-6 h-6 rounded-full bg-accent/20 flex items-center justify-center">
              <User className="w-3 h-3 text-accent" />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-6">
          {activeTab === 'home' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                <FileUploader onFilesSelected={handleFileUpload} isProcessing={uploadLoading} />
              </div>
              
              <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                <div className="flex items-center justify-between mb-4">
                  <SearchBar 
                    value={searchQuery}
                    onChange={setSearchQuery}
                    mode={searchMode}
                    onModeChange={setSearchMode}
                    onSearch={performSearch}
                  />
                  <div className="flex items-center gap-2 ml-4">
                    <select 
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="h-9 px-3 bg-bg-base border border-border-default rounded-6 text-sm text-text-primary focus:border-accent outline-none"
                    >
                      <option value="date">Sort by Date</option>
                      <option value="name">Sort by Name</option>
                      <option value="size">Sort by Size</option>
                    </select>
                    {hasSearched && searchResults.length > 0 && (
                      <button
                        onClick={exportToCSV}
                        className="h-9 px-3 bg-bg-base border border-border-default hover:border-accent text-text-secondary hover:text-accent rounded-6 text-sm font-medium flex items-center gap-2 transition-all"
                      >
                        <Download className="w-4 h-4" />
                        Export CSV
                      </button>
                    )}
                  </div>
                </div>
                
                {hasSearched ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-text-secondary mb-3">
                      <span>Found {searchResults.length} documents with {totalMatches} matches</span>
                      <button 
                        onClick={() => {setHasSearched(false); setSearchResults([]); setSearchQuery('')}}
                        className="text-accent hover:underline"
                      >
                        Clear search
                      </button>
                    </div>
                    {searchResults.length === 0 ? (
                      <div className="text-center py-12 text-text-secondary">
                        <Search className="w-8 h-8 mx-auto mb-3 opacity-50" />
                        <p>No matches found</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {searchResults.map(doc => (
                          <DocumentCard 
                            key={doc.id} 
                            document={doc} 
                            onDelete={() => setShowDeleteConfirm(doc.id)}
                            searchQuery={searchQuery}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-text-secondary mb-3">
                      <span>{filteredDocs.length} documents</span>
                    </div>
                    {filteredDocs.length === 0 ? (
                      <div className="text-center py-12 border border-dashed border-border-default rounded-8">
                        <FileText className="w-8 h-8 mx-auto mb-3 text-text-tertiary" />
                        <p className="text-text-secondary text-sm mb-1">No documents yet</p>
                        <p className="text-text-tertiary text-xs">Upload PDFs or text files to get started</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredDocs.map(doc => (
                          <DocumentCard 
                            key={doc.id} 
                            document={doc} 
                            onDelete={() => setShowDeleteConfirm(doc.id)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-6 bg-accent/10 flex items-center justify-center">
                      <Database className="w-4 h-4 text-accent" />
                    </div>
                    <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">Documents</span>
                  </div>
                  <p className="text-2xl font-semibold text-text-primary font-variant-numeric">{totalDocs}</p>
                </div>
                
                <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-6 bg-blue-500/10 flex items-center justify-center">
                      <HardDrive className="w-4 h-4 text-blue-500" />
                    </div>
                    <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">Total Size</span>
                  </div>
                  <p className="text-2xl font-semibold text-text-primary font-variant-numeric">{formatBytes(totalSize)}</p>
                </div>
                
                <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-6 bg-purple-500/10 flex items-center justify-center">
                      <Search className="w-4 h-4 text-purple-500" />
                    </div>
                    <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">Matches</span>
                  </div>
                  <p className="text-2xl font-semibold text-text-primary font-variant-numeric">{totalMatches}</p>
                </div>
                
                <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-6 bg-orange-500/10 flex items-center justify-center">
                      <Clock className="w-4 h-4 text-orange-500" />
                    </div>
                    <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">Last Upload</span>
                  </div>
                  <p className="text-lg font-semibold text-text-primary">
                    {documents.length > 0 ? documents[documents.length - 1].dateAdded : 'Never'}
                  </p>
                </div>
              </div>
              
              <div className="bg-bg-raised border border-border-default rounded-8 p-4">
                <h3 className="text-sm font-medium text-text-primary mb-4">Recent Activity</h3>
                {documents.length === 0 ? (
                  <div className="text-center py-8 text-text-secondary text-sm">
                    No activity yet
                  </div>
                ) : (
                  <div className="space-y-2">
                    {documents.slice(-5).reverse().map((doc, idx) => (
                      <div key={doc.id} className="flex items-center justify-between py-2 border-b border-border-default last:border-0">
                        <div className="flex items-center gap-3">
                          <FileText className="w-4 h-4 text-text-tertiary" />
                          <span className="text-sm text-text-primary">{doc.name}</span>
                        </div>
                        <span className="text-xs text-text-tertiary font-variant-numeric">{doc.dateAdded}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="max-w-2xl mx-auto space-y-6">
              <form onSubmit={handleSettingsSubmit} className="bg-bg-raised border border-border-default rounded-8 p-6 space-y-6">
                <div>
                  <h3 className="text-sm font-medium text-text-primary mb-4">User Preferences</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1.5">Display Name</label>
                      <input
                        type="text"
                        value={userName}
                        onChange={(e) => setUserName(e.target.value)}
                        placeholder="e.g., Sarah Chen"
                        className="w-full h-9 px-3 bg-bg-base border border-border-default rounded-6 text-sm text-text-primary focus:border-accent outline-none transition-all"
                        required
                      />
                    </div>
                    
                    <div className="flex items-center justify-between py-3 border-t border-border-default">
                      <div>
                        <label className="block text-sm font-medium text-text-primary">Dark Mode</label>
                        <p className="text-xs text-text-tertiary">Use dark theme throughout the application</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDarkMode(!darkMode)}
                        className={cn(
                          'w-11 h-6 rounded-full transition-colors relative',
                          darkMode ? 'bg-accent' : 'bg-bg-overlay'
                        )}
                      >
                        <span className={cn(
                          'absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform',
                          darkMode ? 'translate-x-5' : 'translate-x-0'
                        )} />
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="pt-4 border-t border-border-default">
                  <h3 className="text-sm font-medium text-text-primary mb-4">Data Management</h3>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={copyDataToClipboard}
                      className="h-9 px-4 bg-bg-base border border-border-default hover:border-accent text-text-secondary hover:text-accent rounded-6 text-sm font-medium flex items-center gap-2 transition-all"
                    >
                      <Download className="w-4 h-4" />
                      Export JSON
                    </button>
                    <button
                      type="button"
                      onClick={clearAllData}
                      className="h-9 px-4 bg-bg-base border border-border-default hover:border-error text-text-secondary hover:text-error rounded-6 text-sm font-medium flex items-center gap-2 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                      Clear All Data
                    </button>
                  </div>
                </div>
                
                <div className="pt-4 border-t border-border-default">
                  <button
                    type="submit"
                    className="h-9 px-6 bg-accent hover:bg-accent-hover text-black font-medium text-sm rounded-6 transition-colors"
                  >
                    Save Settings
                  </button>
                </div>
              </form>
              
              <div className="bg-bg-raised border border-border-default rounded-8 p-6">
                <h3 className="text-sm font-medium text-text-primary mb-2">About LocalDoc Grep</h3>
                <p className="text-xs text-text-secondary leading-relaxed mb-4">
                  A privacy-first document analysis tool that processes files locally in your browser. 
                  No data is uploaded to external servers, ensuring sensitive information remains secure.
                </p>
                <div className="flex items-center gap-2 text-xs text-text-tertiary">
                  <Activity className="w-3 h-3" />
                  <span>Inspired by community feedback</span>
                </div>
                <div className="mt-4 pt-4 border-t border-border-default space-y-2">
                  <p className="text-xs text-text-tertiary">
                    Inspired by real user needs from the community:
                  </p>
                  <a 
                    href="https://reddit.com/r/SideProject/comments/1r13lxp/i_spent_6_days_and_3k_processing_13m_documents/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-xs text-accent hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    r/SideProject: Processing 1.3M documents locally
                  </a>
                  <a 
                    href="https://reddit.com/r/opensource/comments/1r15e7h/i_built_lastsignal_a_selfhosted_endtoend/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-xs text-accent hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    r/opensource: Self-hosted encrypted solutions
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className={cn(
          'fixed bottom-4 right-4 flex items-center gap-2 px-4 py-3 rounded-8 shadow-lg border text-sm font-medium animate-slide-up z-50',
          toast.type === 'success' ? 'bg-bg-raised border-success text-success' : 'bg-bg-raised border-error text-error'
        )}>
          {toast.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {toast.message}
          <button onClick={() => setToast(null)} className="ml-2 hover:opacity-70">
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-bg-raised border border-border-default rounded-8 p-6 max-w-sm w-full animate-fade-in">
            <h3 className="text-sm font-medium text-text-primary mb-2">Delete Document?</h3>
            <p className="text-xs text-text-secondary mb-4">
              This will permanently remove the document from your local storage. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="h-8 px-3 text-text-secondary hover:text-text-primary text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteDocument(showDeleteConfirm)}
                className="h-8 px-3 bg-error/10 text-error hover:bg-error/20 rounded-6 text-sm font-medium transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}