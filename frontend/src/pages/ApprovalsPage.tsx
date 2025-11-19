import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  User as UserIcon, 
  Eye, 
  Check, 
  X,
  AlertCircle,
  Calendar,
  Filter,
  Search,
  RefreshCw
} from 'lucide-react'
import { apiService } from '@/services/api'
import { ApprovalRequest, User } from '@/types'
import { formatDate, formatRelativeTime, getStatusColor } from '@/utils'
import toast from 'react-hot-toast'

interface ApprovalFilters {
  status: 'pending' | 'approved' | 'rejected' | 'all'
  search: string
}

export function ApprovalsPage() {
  const [filters, setFilters] = useState<ApprovalFilters>({
    status: 'pending',
    search: ''
  })
  const [selectedApproval, setSelectedApproval] = useState<ApprovalRequest | null>(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)

  const queryClient = useQueryClient()

  // Fetch pending approvals
  const { data: approvals, isLoading, error, refetch } = useQuery({
    queryKey: ['approvals'],
    queryFn: () => apiService.getApprovals(1, 100), // Get more approvals for filtering
  })

  // Approve request mutation
  const approveMutation = useMutation({
    mutationFn: (requestId: number) => apiService.updateApproval(requestId, { status: 'approved' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('Request approved successfully')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to approve request')
    }
  })

  // Reject request mutation
  const rejectMutation = useMutation({
    mutationFn: (requestId: number) => apiService.updateApproval(requestId, { status: 'rejected' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('Request rejected successfully')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to reject request')
    }
  })

  const handleApprove = (requestId: number) => {
    if (window.confirm('Are you sure you want to approve this request?')) {
      approveMutation.mutate(requestId)
    }
  }

  const handleReject = (requestId: number) => {
    if (window.confirm('Are you sure you want to reject this request?')) {
      rejectMutation.mutate(requestId)
    }
  }

  const handleViewDetails = (approval: ApprovalRequest) => {
    setSelectedApproval(approval)
    setShowDetailsModal(true)
  }

  const filteredApprovals = approvals?.filter(approval => {
    const matchesStatus = filters.status === 'all' || approval.status === filters.status
    const matchesSearch = filters.search === '' || 
      approval.requester?.username.toLowerCase().includes(filters.search.toLowerCase()) ||
      approval.target_user?.username.toLowerCase().includes(filters.search.toLowerCase())
    return matchesStatus && matchesSearch
  }) || []

  const pendingCount = approvals?.filter(a => a.status === 'pending').length || 0
  const approvedCount = approvals?.filter(a => a.status === 'approved').length || 0
  const rejectedCount = approvals?.filter(a => a.status === 'rejected').length || 0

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
            <h3 className="text-sm font-medium text-red-800">Error loading approvals</h3>
            <p className="mt-1 text-sm text-red-700">
              {error.message || 'Failed to load approval requests'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between">
        <div className="flex items-center">
          <CheckCircle className="h-8 w-8 text-yellow-600 mr-3" />
            <div>
          <h1 className="text-2xl font-bold text-gray-900">Approval Requests</h1>
              <p className="mt-1 text-gray-600">
                Review and manage user approval requests.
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
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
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
                  <dt className="text-sm font-medium text-gray-500 truncate">Pending</dt>
                  <dd className="text-lg font-medium text-gray-900">{pendingCount}</dd>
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
                  <Check className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Approved</dt>
                  <dd className="text-lg font-medium text-gray-900">{approvedCount}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 rounded-md bg-red-500">
                  <X className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Rejected</dt>
                  <dd className="text-lg font-medium text-gray-900">{rejectedCount}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status Filter
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                status: e.target.value as ApprovalFilters['status']
              }))}
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="all">All</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search
            </label>
            <div className="relative">
              <Search className="h-5 w-5 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search by username..."
                className="pl-10 pr-3 py-2 border border-gray-300 rounded-md w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Approvals Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Approval Requests ({filteredApprovals.length})
          </h3>
        </div>
        
        {filteredApprovals.length === 0 ? (
          <div className="p-8 text-center">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No approval requests found</h3>
            <p className="text-gray-500">
              {filters.status === 'pending' 
                ? 'There are no pending approval requests at the moment.'
                : 'No approval requests match your current filters.'
              }
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Request Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Requester
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Target User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredApprovals.map((approval) => (
                  <tr key={approval.request_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {(approval.request_type || 'create').charAt(0).toUpperCase() + (approval.request_type || 'create').slice(1)} Request
                        </div>
                        <div className="text-sm text-gray-500">
                          Request ID: #{approval.request_id}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8">
                          <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                            <UserIcon className="h-4 w-4 text-gray-600" />
                          </div>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {approval.requester?.username || 'Unknown'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {approval.requester?.email || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8">
                          <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                            <UserIcon className="h-4 w-4 text-gray-600" />
                          </div>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {approval.target_user?.username || 'Unknown'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {approval.target_user?.email || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(approval.status || 'pending')}`}>
                        {approval.status === 'pending' && <Clock className="h-3 w-3 mr-1" />}
                        {approval.status === 'approved' && <Check className="h-3 w-3 mr-1" />}
                        {approval.status === 'rejected' && <X className="h-3 w-3 mr-1" />}
                        {(approval.status || 'pending').charAt(0).toUpperCase() + (approval.status || 'pending').slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>
                        <div>{formatDate(approval.requested_at)}</div>
                        <div className="text-xs">{formatRelativeTime(approval.requested_at)}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleViewDetails(approval)}
                          className="text-blue-600 hover:text-blue-900"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {approval.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(approval.request_id)}
                              className="text-green-600 hover:text-green-900"
                              title="Approve"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleReject(approval.request_id)}
                              className="text-red-600 hover:text-red-900"
                              title="Reject"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Approval Details Modal */}
      {showDetailsModal && selectedApproval && (
        <ApprovalDetailsModal
          approval={selectedApproval}
          onClose={() => {
            setShowDetailsModal(false)
            setSelectedApproval(null)
          }}
          onApprove={() => handleApprove(selectedApproval.request_id)}
          onReject={() => handleReject(selectedApproval.request_id)}
          isLoading={approveMutation.isPending || rejectMutation.isPending}
        />
      )}
    </div>
  )
}

// Approval Details Modal Component
interface ApprovalDetailsModalProps {
  approval: ApprovalRequest
  onClose: () => void
  onApprove: () => void
  onReject: () => void
  isLoading: boolean
}

function ApprovalDetailsModal({ approval, onClose, onApprove, onReject, isLoading }: ApprovalDetailsModalProps) {
  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Approval Request Details</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <XCircle className="h-6 w-6" />
            </button>
          </div>
          
          <div className="space-y-6">
            {/* Request Info */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Request Information</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Request ID:</span>
                  <span className="ml-2 text-gray-900">#{approval.request_id}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Type:</span>
                  <span className="ml-2 text-gray-900 capitalize">{approval.request_type || 'create'}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Status:</span>
                  <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(approval.status || 'pending')}`}>
                    {(approval.status || 'pending').charAt(0).toUpperCase() + (approval.status || 'pending').slice(1)}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Date:</span>
                  <span className="ml-2 text-gray-900">{formatDate(approval.requested_at)}</span>
                </div>
              </div>
            </div>

            {/* Requester Info */}
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Requester</h4>
              <div className="flex items-center">
                <div className="flex-shrink-0 h-10 w-10">
                  <div className="h-10 w-10 rounded-full bg-blue-300 flex items-center justify-center">
                    <UserIcon className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
                <div className="ml-4">
                  <div className="text-sm font-medium text-gray-900">
                    {approval.requester?.username || 'Unknown'}
                  </div>
                  <div className="text-sm text-gray-500">
                    {approval.requester?.email || 'N/A'}
                  </div>
                </div>
              </div>
            </div>

            {/* Target User Info */}
            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Target User</h4>
              <div className="flex items-center">
                <div className="flex-shrink-0 h-10 w-10">
                  <div className="h-10 w-10 rounded-full bg-green-300 flex items-center justify-center">
                    <UserIcon className="h-5 w-5 text-green-600" />
                  </div>
                </div>
                <div className="ml-4">
                  <div className="text-sm font-medium text-gray-900">
                    {approval.target_user?.username || 'Unknown'}
                  </div>
                  <div className="text-sm text-gray-500">
                    {approval.target_user?.email || 'N/A'}
                  </div>
                </div>
              </div>
            </div>

            {/* Details */}
            {approval.details && (
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Additional Details</h4>
                <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                  {JSON.stringify(approval.details, null, 2)}
                </pre>
              </div>
            )}

            {/* Actions */}
            {approval.status === 'pending' && (
              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                >
                  Close
                </button>
                <button
                  onClick={onReject}
                  disabled={isLoading}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md disabled:opacity-50"
                >
                  {isLoading ? 'Processing...' : 'Reject'}
                </button>
                <button
                  onClick={onApprove}
                  disabled={isLoading}
                  className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md disabled:opacity-50"
                >
                  {isLoading ? 'Processing...' : 'Approve'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}