import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  ShieldAlert, 
  Search, 
  Filter, 
  Eye, 
  CheckCircle, 
  XCircle,
  Clock,
  AlertTriangle,
  User,
  BookOpen,
  Calendar,
  MessageSquare,
  RefreshCw,
  Download,
  ExternalLink
} from 'lucide-react'
import { apiService } from '@/services/api'
import { ToxicText, ToxicTextUpdate } from '@/types'
import { formatDate, formatRelativeTime, getSeverityColor, truncateText } from '@/utils'
import toast from 'react-hot-toast'

interface ToxicTextFilters {
  search: string
  severity_level: 'low' | 'medium' | 'high' | 'critical' | 'all'
  is_resolved: boolean | null
  student_id: number | null
  class_id: number | null
}

export function ToxicTextsPage() {
  const [filters, setFilters] = useState<ToxicTextFilters>({
    search: '',
    severity_level: 'all',
    is_resolved: null,
    student_id: null,
    class_id: null
  })
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [selectedToxicText, setSelectedToxicText] = useState<ToxicText | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)

  const queryClient = useQueryClient()

  // Fetch toxic texts with filters
  const { data: toxicTextsData, isLoading, error, refetch } = useQuery({
    queryKey: ['toxicTexts', page, pageSize, filters],
    queryFn: () => apiService.getToxicTexts(page, pageSize, {
      student_id: filters.student_id || undefined,
      class_id: filters.class_id || undefined,
      is_resolved: filters.is_resolved || undefined,
      severity_level: filters.severity_level === 'all' ? undefined : filters.severity_level
    }),
  })

  // Fetch students for filtering
  const { data: studentsData } = useQuery({
    queryKey: ['students'],
    queryFn: () => apiService.getStudents(1, 100),
  })

  // Fetch classes for filtering
  const { data: classesData } = useQuery({
    queryKey: ['classes'],
    queryFn: () => apiService.getClasses(1, 100),
  })

  // Fetch all toxic texts matching current filters for accurate statistics calculation
  // This ensures statistics match the filtered results, not just the current page
  // MUST be called before any early returns to follow Rules of Hooks
  const { data: allToxicTextsData } = useQuery({
    queryKey: ['toxicTexts', 'all-for-stats', filters],
    queryFn: () => apiService.getToxicTexts(1, 100, { // Fetch up to 100 for statistics (backend limit)
      student_id: filters.student_id || undefined,
      class_id: filters.class_id || undefined,
      is_resolved: filters.is_resolved || undefined,
      severity_level: filters.severity_level === 'all' ? undefined : filters.severity_level
    }),
    enabled: true, // Always fetch for accurate statistics
  })

  // Resolve toxic text mutation
  const resolveMutation = useMutation({
    mutationFn: ({ toxicId, notes }: { toxicId: number; notes?: string }) => 
      apiService.resolveToxicText(toxicId, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['toxicTexts'] })
      toast.success('Toxic text resolved successfully')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to resolve toxic text')
    }
  })

  // Update toxic text mutation
  const updateMutation = useMutation({
    mutationFn: ({ toxicId, updateData }: { toxicId: number; updateData: ToxicTextUpdate }) => 
      apiService.updateToxicText(toxicId, updateData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['toxicTexts'] })
      toast.success('Toxic text updated successfully')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to update toxic text')
    }
  })

  const handleResolve = (toxicId: number, notes?: string) => {
    resolveMutation.mutate({ toxicId, notes })
  }

  const handleUpdate = (toxicId: number, updateData: ToxicTextUpdate) => {
    updateMutation.mutate({ toxicId, updateData })
  }

  const handleViewDetails = (toxicText: ToxicText) => {
    setSelectedToxicText(toxicText)
    setShowDetailsModal(true)
  }

  const students = studentsData || []
  const classes = classesData?.items || []

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <div className="flex">
          <XCircle className="h-5 w-5 text-red-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error loading toxic texts</h3>
            <p className="mt-1 text-sm text-red-700">
              {error.message || 'Failed to load toxic texts'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  const toxicTexts = toxicTextsData?.items || []
  const totalPages = toxicTextsData?.pages || 1
  const totalCount = toxicTextsData?.total || 0
  const searchTerm = filters.search.trim().toLowerCase()
  const matchesSearch = (toxicText: ToxicText) => {
    if (!searchTerm) return true
    const content = (toxicText.toxic_data?.text || '').toLowerCase()
    const studentName =
      toxicText.student?.username?.toLowerCase() ||
      toxicText.student?.first_name?.toLowerCase() ||
      ''
    const studentEmail = toxicText.student?.email?.toLowerCase() || ''
    const className = toxicText.class_obj?.class_name?.toLowerCase() || ''
    const severity = toxicText.severity_level?.toLowerCase() || ''

    return [content, studentName, studentEmail, className, severity].some(field =>
      field.includes(searchTerm)
    )
  }
  const filteredToxicTexts = toxicTexts.filter(matchesSearch)
  
  // Calculate statistics from all matching toxic texts (not just current page)
  const allToxicTexts = (allToxicTextsData?.items || []).filter(matchesSearch)
  const resolvedCount = allToxicTexts.filter(t => t.is_resolved).length
  const unresolvedCount = allToxicTexts.filter(t => !t.is_resolved).length
  
  // Use counts from the fetched data (which respects filters)
  // If we have data, use it; otherwise fallback to API total
  const displayTotalCount = allToxicTexts.length > 0 ? allToxicTexts.length : totalCount
  const displayResolvedCount = resolvedCount
  const displayUnresolvedCount = unresolvedCount
  
  // Debug logging
  console.log('ToxicTextsPage - Filters:', filters)
  console.log('ToxicTextsPage - Total from API:', totalCount)
  console.log('ToxicTextsPage - All matching texts:', allToxicTexts.length)
  console.log('ToxicTextsPage - Resolved:', displayResolvedCount)
  console.log('ToxicTextsPage - Unresolved:', displayUnresolvedCount)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between">
        <div className="flex items-center">
          <ShieldAlert className="h-8 w-8 text-red-600 mr-3" />
            <div>
          <h1 className="text-2xl font-bold text-gray-900">Toxic Text Monitoring</h1>
              <p className="mt-1 text-gray-600">
                Monitor and manage toxic content detected by the browser extension.
              </p>
            </div>
          </div>
          <button
            onClick={() => refetch()}
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-4">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 rounded-md bg-red-500">
                  <ShieldAlert className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Detected</dt>
                  <dd className="text-lg font-medium text-gray-900">{displayTotalCount}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 rounded-md bg-yellow-500">
                  <Clock className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Unresolved</dt>
                  <dd className="text-lg font-medium text-gray-900">{displayUnresolvedCount}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 rounded-md bg-green-500">
                  <CheckCircle className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Resolved</dt>
                  <dd className="text-lg font-medium text-gray-900">{displayResolvedCount}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 rounded-md bg-blue-500">
                  <AlertTriangle className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Resolution Rate</dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {displayTotalCount > 0 ? Math.round((displayResolvedCount / displayTotalCount) * 100) : 0}%
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search
            </label>
            <div className="relative">
              <Search className="h-5 w-5 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search content..."
                className="pl-10 pr-3 py-2 border border-gray-300 rounded-md w-full focus:outline-none focus:ring-2 focus:ring-red-500"
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Severity
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              value={filters.severity_level}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                severity_level: e.target.value as ToxicTextFilters['severity_level']
              }))}
            >
              <option value="all">All Severities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              value={filters.is_resolved === null ? '' : filters.is_resolved.toString()}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                is_resolved: e.target.value === '' ? null : e.target.value === 'true'
              }))}
            >
              <option value="">All Status</option>
              <option value="false">Unresolved</option>
              <option value="true">Resolved</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Student
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              value={filters.student_id || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                student_id: e.target.value ? parseInt(e.target.value) : null 
              }))}
            >
              <option value="">All Students</option>
              {students.map(student => (
                <option key={student.student_id} value={student.student_id}>
                  {student.user?.username || 'Unknown'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Class
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              value={filters.class_id || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                class_id: e.target.value ? parseInt(e.target.value) : null 
              }))}
            >
              <option value="">All Classes</option>
              {classes.map(classObj => (
                <option key={classObj.class_id} value={classObj.class_id}>
                  {classObj.class_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Toxic Texts Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Toxic Text Incidents ({displayTotalCount})
          </h3>
        </div>
        
        {filteredToxicTexts.length === 0 ? (
          <div className="p-8 text-center">
            <ShieldAlert className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No toxic texts found</h3>
            <p className="text-gray-500">
              {filters.is_resolved === false
                ? 'There are no unresolved toxic texts at the moment.'
                : 'No toxic texts match your current filters or search.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Content Preview
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Class
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Severity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Detected
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredToxicTexts.map((toxicText) => (
                  <tr key={toxicText.toxic_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="max-w-xs">
                        <div className="text-sm font-medium text-gray-900">
                          {truncateText(toxicText.toxic_data?.text || 'No text available', 50)}
                        </div>
                        <div className="text-sm text-gray-500">
                          ID: #{toxicText.toxic_id}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8">
                          <div className="h-8 w-8 rounded-full bg-red-300 flex items-center justify-center">
                            <User className="h-4 w-4 text-red-600" />
                          </div>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {toxicText.student?.username || 'Unknown'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {toxicText.student?.email || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center">
                        <BookOpen className="h-4 w-4 text-gray-400 mr-2" />
                        {toxicText.class_obj?.class_name || 'Not assigned'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getSeverityColor(toxicText.severity_level || 'low')}`}>
                        {toxicText.severity_level?.toUpperCase() || 'UNKNOWN'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${toxicText.is_resolved ? 'text-green-600 bg-green-100' : 'text-yellow-600 bg-yellow-100'}`}>
                        {toxicText.is_resolved ? (
                          <>
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Resolved
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3 mr-1" />
                            Unresolved
                          </>
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>
                        <div>{formatDate(toxicText.detected_at)}</div>
                        <div className="text-xs">{formatRelativeTime(toxicText.detected_at)}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleViewDetails(toxicText)}
                          className="text-blue-600 hover:text-blue-900"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {!toxicText.is_resolved && (
                          <button
                            onClick={() => handleResolve(toxicText.toxic_id)}
                            className="text-green-600 hover:text-green-900"
                            title="Resolve"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Showing page {page} of {totalPages}
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => setPage(prev => Math.max(1, prev - 1))}
                  disabled={page === 1}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Toxic Text Details Modal */}
      {showDetailsModal && selectedToxicText && (
        <ToxicTextDetailsModal
          toxicText={selectedToxicText}
          onClose={() => {
            setShowDetailsModal(false)
            setSelectedToxicText(null)
          }}
          onResolve={(notes) => handleResolve(selectedToxicText.toxic_id, notes)}
          onUpdate={(updateData) => handleUpdate(selectedToxicText.toxic_id, updateData)}
          isLoading={resolveMutation.isPending || updateMutation.isPending}
        />
      )}
    </div>
  )
}

// Toxic Text Details Modal Component
interface ToxicTextDetailsModalProps {
  toxicText: ToxicText
  onClose: () => void
  onResolve: (notes?: string) => void
  onUpdate: (updateData: ToxicTextUpdate) => void
  isLoading: boolean
}

function ToxicTextDetailsModal({ toxicText, onClose, onResolve, onUpdate, isLoading }: ToxicTextDetailsModalProps) {
  const [notes, setNotes] = useState(toxicText.notes || '')
  const [severity, setSeverity] = useState(toxicText.severity_level || 'low')

  const handleResolve = () => {
    onResolve(notes)
  }

  const handleUpdateSeverity = () => {
    onUpdate({ severity_level: severity as 'low' | 'medium' | 'high' | 'critical' })
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Toxic Text Details</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <XCircle className="h-6 w-6" />
            </button>
          </div>
          
          <div className="space-y-6">
            {/* Incident Info */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Incident Information</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Incident ID:</span>
                  <span className="ml-2 text-gray-900">#{toxicText.toxic_id}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Severity:</span>
                  <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getSeverityColor(toxicText.severity_level || 'low')}`}>
                    {toxicText.severity_level?.toUpperCase() || 'UNKNOWN'}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Status:</span>
                  <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${toxicText.is_resolved ? 'text-green-600 bg-green-100' : 'text-yellow-600 bg-yellow-100'}`}>
                    {toxicText.is_resolved ? 'Resolved' : 'Unresolved'}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Detected:</span>
                  <span className="ml-2 text-gray-900">{formatDate(toxicText.detected_at)}</span>
                </div>
              </div>
            </div>

            {/* Student Info */}
            <div className="bg-red-50 p-4 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Student Information</h4>
              <div className="flex items-center">
                <div className="flex-shrink-0 h-10 w-10">
                  <div className="h-10 w-10 rounded-full bg-red-300 flex items-center justify-center">
                    <User className="h-5 w-5 text-red-600" />
                  </div>
                </div>
                <div className="ml-4">
                  <div className="text-sm font-medium text-gray-900">
                    {toxicText.student?.username || 'Unknown'}
                  </div>
                  <div className="text-sm text-gray-500">
                    {toxicText.student?.email || 'N/A'}
                  </div>
                </div>
              </div>
            </div>

            {/* Class Info */}
            {toxicText.class_obj && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Class Information</h4>
                <div className="flex items-center">
                  <BookOpen className="h-5 w-5 text-blue-600 mr-2" />
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      {toxicText.class_obj.class_name}
                    </div>
                    <div className="text-sm text-gray-500">
                      {toxicText.class_obj.class_code} - {toxicText.class_obj.subject}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Toxic Content */}
            <div className="bg-yellow-50 p-4 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Detected Content</h4>
              <div className="bg-white p-3 rounded border">
                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                  {toxicText.toxic_data?.text || 'No text content available'}
                </p>
              </div>
              {toxicText.toxic_data?.url && (
                <div className="mt-2">
                  <a 
                    href={toxicText.toxic_data.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800"
                  >
                    <ExternalLink className="h-4 w-4 mr-1" />
                    View Source URL
                  </a>
                </div>
              )}
            </div>

            {/* Additional Data */}
            {toxicText.toxic_data && Object.keys(toxicText.toxic_data).length > 1 && (
              <div className="bg-purple-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Additional Detection Data</h4>
                <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                  {JSON.stringify(toxicText.toxic_data, null, 2)}
                </pre>
              </div>
            )}

            {/* Notes */}
            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Notes</h4>
              <textarea
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes about this incident..."
              />
            </div>

            {/* Actions */}
            {!toxicText.is_resolved && (
              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                >
                  Close
                </button>
                <button
                  onClick={handleUpdateSeverity}
                  disabled={isLoading}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
                >
                  Update Severity
                </button>
                <button
                  onClick={handleResolve}
                  disabled={isLoading}
                  className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md disabled:opacity-50"
                >
                  {isLoading ? 'Processing...' : 'Resolve Incident'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}