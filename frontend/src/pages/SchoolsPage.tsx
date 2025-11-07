import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  Building2, 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  CheckCircle, 
  XCircle,
  Eye,
  Mail,
  Phone,
  MapPin
} from 'lucide-react'
import { apiService } from '@/services/api'
import { School, SchoolCreate, SchoolUpdate } from '@/types'
import { formatDate } from '@/utils'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'

interface SchoolFilters {
  search: string
  is_active: boolean | null
}

export function SchoolsPage() {
  const { user } = useAuth()
  const [filters, setFilters] = useState<SchoolFilters>({
    search: '',
    is_active: null
  })
  const [debouncedFilters, setDebouncedFilters] = useState<SchoolFilters>(filters)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)

  const queryClient = useQueryClient()

  // Check if user is Super Admin
  const isSuperAdmin = user?.role?.role_name === 'Super Admin'

  // Debounce search filters
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters)
      setPage(1) // Reset to first page when filters change
    }, 300)

    return () => clearTimeout(timer)
  }, [filters])

  // Fetch schools with filters
  const { data: schoolsData, isLoading, error } = useQuery({
    queryKey: ['schools', page, pageSize, debouncedFilters],
    queryFn: async () => {
      console.log('Fetching schools with params:', { page, pageSize, filters: debouncedFilters })
      const result = await apiService.getSchools(page, pageSize, debouncedFilters.search, debouncedFilters.is_active)
      console.log('Schools data received:', result)
      return result
    },
  })

  // Create school mutation
  const createSchoolMutation = useMutation({
    mutationFn: (schoolData: SchoolCreate) => apiService.createSchool(schoolData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schools'] })
      setShowCreateModal(false)
      toast.success('School created successfully')
    },
    onError: (error: any) => {
      console.error('Create school error:', error)
      let errorMessage = 'Failed to create school'
      
      if (error.response?.data) {
        const data = error.response.data
        if (typeof data.detail === 'string') {
          errorMessage = data.detail
        } else if (Array.isArray(data.detail)) {
          errorMessage = data.detail.map((err: any) => 
            typeof err === 'object' && 'msg' in err ? err.msg : String(err)
          ).join(', ')
        }
      }
      
      toast.error(errorMessage)
    }
  })

  // Update school mutation
  const updateSchoolMutation = useMutation({
    mutationFn: ({ schoolId, schoolData }: { schoolId: number; schoolData: SchoolUpdate }) => 
      apiService.updateSchool(schoolId, schoolData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schools'] })
      setShowEditModal(false)
      setSelectedSchool(null)
      toast.success('School updated successfully')
    },
    onError: (error: any) => {
      console.error('Update school error:', error)
      let errorMessage = 'Failed to update school'
      
      if (error.response?.data) {
        const data = error.response.data
        if (typeof data.detail === 'string') {
          errorMessage = data.detail
        } else if (Array.isArray(data.detail)) {
          errorMessage = data.detail.map((err: any) => 
            typeof err === 'object' && 'msg' in err ? err.msg : String(err)
          ).join(', ')
        }
      }
      
      toast.error(errorMessage)
    }
  })

  // Delete school mutation
  const deleteSchoolMutation = useMutation({
    mutationFn: (schoolId: number) => apiService.deleteSchool(schoolId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schools'] })
      toast.success('School deactivated successfully')
    },
    onError: (error: any) => {
      console.error('Delete school error:', error)
      let errorMessage = 'Failed to delete school'
      
      if (error.response?.data) {
        const data = error.response.data
        if (typeof data.detail === 'string') {
          errorMessage = data.detail
        } else if (Array.isArray(data.detail)) {
          errorMessage = data.detail.map((err: any) => 
            typeof err === 'object' && 'msg' in err ? err.msg : String(err)
          ).join(', ')
        }
      }
      
      toast.error(errorMessage)
    }
  })

  const handleCreateSchool = (schoolData: SchoolCreate) => {
    createSchoolMutation.mutate(schoolData)
  }

  const handleUpdateSchool = (schoolData: SchoolUpdate) => {
    if (selectedSchool) {
      updateSchoolMutation.mutate({ schoolId: selectedSchool.school_id, schoolData })
    }
  }

  const handleDeleteSchool = (schoolId: number) => {
    if (window.confirm('Are you sure you want to deactivate this school? This will mark it as inactive.')) {
      deleteSchoolMutation.mutate(schoolId)
    }
  }

  const handleEditSchool = (school: School) => {
    setSelectedSchool(school)
    setShowEditModal(true)
  }

  const handleViewDetails = (school: School) => {
    setSelectedSchool(school)
    setShowDetailsModal(true)
  }

  // Show authentication status
  if (!user) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
        <div className="flex">
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">Authentication Required</h3>
            <p className="mt-1 text-sm text-yellow-700">
              You need to be logged in to view schools.
            </p>
          </div>
        </div>
      </div>
    )
  }

  // Check if user has permission
  if (!isSuperAdmin) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <div className="flex">
          <XCircle className="h-5 w-5 text-red-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Access Denied</h3>
            <p className="mt-1 text-sm text-red-700">
              Only Super Admin can manage schools.
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error) {
    let errorMessage = 'Failed to load schools'
    
    if (error && typeof error === 'object') {
      if ('message' in error && typeof error.message === 'string') {
        errorMessage = error.message
      } else if ('detail' in error && typeof error.detail === 'string') {
        errorMessage = error.detail
      }
    } else if (typeof error === 'string') {
      errorMessage = error
    }

    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <div className="flex">
          <XCircle className="h-5 w-5 text-red-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error loading schools</h3>
            <p className="mt-1 text-sm text-red-700">
              {errorMessage}
            </p>
          </div>
        </div>
      </div>
    )
  }

  const schools = schoolsData?.schools || []
  const totalPages = schoolsData?.pages || 1

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <Building2 className="h-8 w-8 text-green-600 mr-3" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">School Management</h1>
              <p className="mt-1 text-gray-600">
                Manage schools in the SafeText Guardian system. Schools act as tenants in the multi-tenant architecture.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add School
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search
            </label>
            <div className="relative">
              <Search className="h-5 w-5 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or code..."
                className="pl-10 pr-3 py-2 border border-gray-300 rounded-md w-full focus:outline-none focus:ring-2 focus:ring-green-500"
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              value={filters.is_active === null ? '' : filters.is_active.toString()}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                is_active: e.target.value === '' ? null : e.target.value === 'true'
              }))}
            >
              <option value="">All Status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Schools Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Schools ({schoolsData?.total || 0})
          </h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  School
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Code
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {schools.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    No schools found. Create your first school to get started.
                  </td>
                </tr>
              ) : (
                schools.map((school) => (
                  <tr key={school.school_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Building2 className="h-8 w-8 text-green-600 mr-3" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {school.school_name}
                          </div>
                          {school.address && (
                            <div className="text-sm text-gray-500 flex items-center mt-1">
                              <MapPin className="h-3 w-3 mr-1" />
                              {school.address}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                        {school.school_code}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {school.email && (
                          <div className="flex items-center mb-1">
                            <Mail className="h-3 w-3 mr-1 text-gray-400" />
                            {school.email}
                          </div>
                        )}
                        {school.phone && (
                          <div className="flex items-center">
                            <Phone className="h-3 w-3 mr-1 text-gray-400" />
                            {school.phone}
                          </div>
                        )}
                        {!school.email && !school.phone && (
                          <span className="text-gray-400">No contact info</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        school.is_active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {school.is_active ? (
                          <>
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Active
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3 w-3 mr-1" />
                            Inactive
                          </>
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(school.created_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleViewDetails(school)}
                          className="text-blue-600 hover:text-blue-900"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleEditSchool(school)}
                          className="text-green-600 hover:text-green-900"
                          title="Edit School"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteSchool(school.school_id)}
                          className="text-red-600 hover:text-red-900"
                          title="Deactivate School"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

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

      {/* Create School Modal */}
      {showCreateModal && (
        <CreateSchoolModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateSchool}
          isLoading={createSchoolMutation.isPending}
        />
      )}

      {/* Edit School Modal */}
      {showEditModal && selectedSchool && (
        <EditSchoolModal
          school={selectedSchool}
          onClose={() => {
            setShowEditModal(false)
            setSelectedSchool(null)
          }}
          onSubmit={handleUpdateSchool}
          isLoading={updateSchoolMutation.isPending}
        />
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedSchool && (
        <SchoolDetailsModal
          school={selectedSchool}
          onClose={() => {
            setShowDetailsModal(false)
            setSelectedSchool(null)
          }}
        />
      )}
    </div>
  )
}

// Create School Modal Component
interface CreateSchoolModalProps {
  onClose: () => void
  onSubmit: (schoolData: SchoolCreate) => void
  isLoading: boolean
}

function CreateSchoolModal({ onClose, onSubmit, isLoading }: CreateSchoolModalProps) {
  const [formData, setFormData] = useState<SchoolCreate>({
    school_name: '',
    school_code: '',
    address: '',
    phone: '',
    email: ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Create New School</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
            >
              <XCircle className="h-5 w-5" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                School Name *
              </label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.school_name}
                onChange={(e) => setFormData(prev => ({ ...prev, school_name: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                School Code *
              </label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 uppercase"
                value={formData.school_code}
                onChange={(e) => setFormData(prev => ({ ...prev, school_code: e.target.value.toUpperCase() }))}
                placeholder="e.g., LHS, RMS"
              />
              <p className="mt-1 text-xs text-gray-500">Letters, numbers, hyphens, and underscores only</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.address}
                onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone
              </label>
              <input
                type="tel"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50"
              >
                {isLoading ? 'Creating...' : 'Create School'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// Edit School Modal Component
interface EditSchoolModalProps {
  school: School
  onClose: () => void
  onSubmit: (schoolData: SchoolUpdate) => void
  isLoading: boolean
}

function EditSchoolModal({ school, onClose, onSubmit, isLoading }: EditSchoolModalProps) {
  const [formData, setFormData] = useState<SchoolUpdate>({
    school_name: school.school_name,
    address: school.address || '',
    phone: school.phone || '',
    email: school.email || '',
    is_active: school.is_active
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Edit School</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
            >
              <XCircle className="h-5 w-5" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                School Name *
              </label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.school_name}
                onChange={(e) => setFormData(prev => ({ ...prev, school_name: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                School Code
              </label>
              <input
                type="text"
                disabled
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-500"
                value={school.school_code}
              />
              <p className="mt-1 text-xs text-gray-500">School code cannot be changed</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.address}
                onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone
              </label>
              <input
                type="tel"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              />
            </div>

            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                  checked={formData.is_active ?? true}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                />
                <span className="ml-2 text-sm text-gray-700">Active</span>
              </label>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50"
              >
                {isLoading ? 'Updating...' : 'Update School'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// School Details Modal Component
interface SchoolDetailsModalProps {
  school: School
  onClose: () => void
}

function SchoolDetailsModal({ school, onClose }: SchoolDetailsModalProps) {
  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">School Details</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
            >
              <XCircle className="h-5 w-5" />
            </button>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">School Name</label>
              <p className="mt-1 text-sm text-gray-900">{school.school_name}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">School Code</label>
              <p className="mt-1 text-sm text-gray-900">
                <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                  {school.school_code}
                </span>
              </p>
            </div>

            {school.address && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Address</label>
                <p className="mt-1 text-sm text-gray-900">{school.address}</p>
              </div>
            )}

            {school.phone && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Phone</label>
                <p className="mt-1 text-sm text-gray-900">{school.phone}</p>
              </div>
            )}

            {school.email && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <p className="mt-1 text-sm text-gray-900">{school.email}</p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700">Status</label>
              <p className="mt-1">
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                  school.is_active 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {school.is_active ? 'Active' : 'Inactive'}
                </span>
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Created At</label>
              <p className="mt-1 text-sm text-gray-900">{formatDate(school.created_at)}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Last Updated</label>
              <p className="mt-1 text-sm text-gray-900">{formatDate(school.updated_at)}</p>
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

