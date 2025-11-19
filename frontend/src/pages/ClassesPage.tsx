import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  BookOpen, 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Users, 
  UserPlus,
  GraduationCap,
  Eye,
  MoreHorizontal,
  Calendar,
  MapPin,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { apiService } from '@/services/api'
import { Class, ClassCreate, ClassUpdate, User } from '@/types'
import { formatDate, getStatusColor } from '@/utils'
import { useAuth } from '@/contexts/AuthContext'
import toast from 'react-hot-toast'

interface ClassFilters {
  search: string
  subject: string
  grade_level: string
  is_active: boolean | null
}

export function ClassesPage() {
  const { user } = useAuth()
  const userRole = user?.role?.role_name
  const isTeacher = userRole === 'Teacher'
  const isAdmin = userRole === 'Super Admin' || userRole === 'Admin'
  
  const [filters, setFilters] = useState<ClassFilters>({
    search: '',
    subject: '',
    grade_level: '',
    is_active: null
  })
  const [debouncedFilters, setDebouncedFilters] = useState<ClassFilters>(filters)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [selectedClass, setSelectedClass] = useState<Class | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)

  const queryClient = useQueryClient()

  // Debug user info
  console.log('ClassesPage - Current user:', user)
  console.log('ClassesPage - User role:', user?.role?.role_name)
  console.log('ClassesPage - Is authenticated:', !!user)
  console.log('ClassesPage - Local storage token:', localStorage.getItem('token'))
  console.log('ClassesPage - Local storage user:', localStorage.getItem('user'))

  // Debounce search filters
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters)
      setPage(1) // Reset to first page when filters change
    }, 500) // Increased debounce time to 500ms

    return () => clearTimeout(timer)
  }, [filters])

  // Check if user is approved (required for teachers)
  const isUserApproved = user?.is_approved !== false
  
  // Fetch classes with filters
  const { data: classesData, isLoading, error } = useQuery({
    queryKey: ['classes', page, pageSize, debouncedFilters],
    queryFn: () => {
      console.log('Fetching classes with params:', { page, pageSize, debouncedFilters })
      return apiService.getClasses(
        page, 
        pageSize, 
        debouncedFilters.search, 
        debouncedFilters.subject, 
        debouncedFilters.grade_level, 
        debouncedFilters.is_active
      )
    },
    enabled: isUserApproved, // Only fetch if user is approved
    staleTime: 30000, // Consider data fresh for 30 seconds
    refetchOnWindowFocus: false, // Don't refetch when window gains focus
    refetchOnMount: false, // Don't refetch on component mount if data exists
    retry: 1 // Only retry once on failure
  })

  // Log results separately
  useEffect(() => {
    if (classesData) {
      console.log('Classes fetched successfully:', classesData)
    }
  }, [classesData])

  useEffect(() => {
    if (error) {
      console.error('Error fetching classes:', error)
    }
  }, [error])

  // Fetch users for teacher assignment
  const { data: usersData } = useQuery({
    queryKey: ['users'],
    queryFn: () => apiService.getUsers(1, 100),
  })

  // Create class mutation
  const createClassMutation = useMutation({
    mutationFn: (classData: ClassCreate) => apiService.createClass(classData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] })
      queryClient.invalidateQueries({ queryKey: ['classStatistics'] })
      setShowCreateModal(false)
      toast.success('Class created successfully')
    },
    onError: (error: any) => {
      console.error('Create class error:', error)
      let errorMessage = 'Failed to create class'
      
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

  // Update class mutation
  const updateClassMutation = useMutation({
    mutationFn: ({ classId, classData }: { classId: number; classData: ClassUpdate }) => 
      apiService.updateClass(classId, classData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] })
      queryClient.invalidateQueries({ queryKey: ['classStatistics'] })
      setShowEditModal(false)
      setSelectedClass(null)
      toast.success('Class updated successfully')
    },
    onError: (error: any) => {
      console.error('Update class error:', error)
      let errorMessage = 'Failed to update class'
      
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

  // Delete class mutation
  const deleteClassMutation = useMutation({
    mutationFn: (classId: number) => apiService.deleteClass(classId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] })
      queryClient.invalidateQueries({ queryKey: ['classStatistics'] })
      toast.success('Class deleted successfully')
    },
    onError: (error: any) => {
      console.error('Delete class error:', error)
      let errorMessage = 'Failed to delete class'
      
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

  const handleCreateClass = (classData: ClassCreate) => {
    createClassMutation.mutate(classData)
  }

  const handleUpdateClass = (classData: ClassUpdate) => {
    if (selectedClass) {
      updateClassMutation.mutate({ classId: selectedClass.class_id, classData })
    }
  }

  const handleDeleteClass = (classId: number) => {
    if (window.confirm('Are you sure you want to delete this class?')) {
      deleteClassMutation.mutate(classId)
    }
  }

  const handleEditClass = (classObj: Class) => {
    setSelectedClass(classObj)
    setShowEditModal(true)
  }

  const handleViewDetails = (classObj: Class) => {
    setSelectedClass(classObj)
    setShowDetailsModal(true)
  }

  const teachers = usersData?.items?.filter(user => user.role?.role_name === 'Teacher') || []

  // Show authentication status
  if (!user) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
        <div className="flex">
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">Authentication Required</h3>
            <p className="mt-1 text-sm text-yellow-700">
              You need to be logged in to view classes. Please login with admin credentials.
            </p>
            <p className="mt-1 text-sm text-yellow-600">
              Admin: admin@lhs001.edu / Admin123!
            </p>
          </div>
        </div>
      </div>
    )
  }

  // Show approval status for teachers
  if (isTeacher && !isUserApproved) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <div className="flex">
          <XCircle className="h-5 w-5 text-red-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Account Pending Approval</h3>
            <p className="mt-1 text-sm text-red-700">
              Your account is pending approval. Please wait for admin approval before you can view your classes.
            </p>
            <p className="mt-2 text-sm text-red-600">
              Contact your administrator to approve your account.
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
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <div className="flex">
          <XCircle className="h-5 w-5 text-red-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error loading classes</h3>
            <p className="mt-1 text-sm text-red-700">
              {(error as any)?.message || 'Failed to load classes'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  const classes = classesData?.items || []
  const totalPages = classesData?.pages || 1

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between">
        <div className="flex items-center">
          <BookOpen className="h-8 w-8 text-green-600 mr-3" />
            <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isTeacher ? 'My Classes' : 'Class Management'}
          </h1>
              <p className="mt-1 text-gray-600">
                {isTeacher 
                  ? 'View your assigned classes and their students.' 
                  : 'Create and manage classes, assign teachers and students.'}
              </p>
            </div>
          </div>
          {!isTeacher && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Class
            </button>
          )}
        </div>
      </div>
      
      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search
            </label>
            <div className="relative">
              <Search className="h-5 w-5 absolute left-3 top-3 text-gray-400" />
              <input
                key="search-input"
                type="text"
                placeholder="Search classes..."
                className="pl-10 pr-3 py-2 border border-gray-300 rounded-md w-full focus:outline-none focus:ring-2 focus:ring-green-500"
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Subject
            </label>
            <input
              type="text"
              placeholder="Subject..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              value={filters.subject}
              onChange={(e) => setFilters(prev => ({ ...prev, subject: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Grade Level
            </label>
            <input
              type="text"
              placeholder="Grade..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              value={filters.grade_level}
              onChange={(e) => setFilters(prev => ({ ...prev, grade_level: e.target.value }))}
            />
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

      {/* Classes Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {classes.map((classObj) => (
          <div key={classObj.class_id} className="bg-white shadow rounded-lg overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <BookOpen className="h-6 w-6 text-green-600" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-medium text-gray-900">
                      {classObj.class_name}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {classObj.class_code}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleViewDetails(classObj)}
                        className="text-blue-600 hover:text-blue-900"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {!isTeacher && (
                        <>
                          <button
                            onClick={() => handleEditClass(classObj)}
                            className="text-green-600 hover:text-green-900"
                            title="Edit Class"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteClass(classObj.class_id)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete Class"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center text-sm text-gray-600">
                  <MapPin className="h-4 w-4 mr-2" />
                  <span>{classObj.subject || 'No subject'}</span>
                </div>
                
                <div className="flex items-center text-sm text-gray-600">
                  <GraduationCap className="h-4 w-4 mr-2" />
                  <span>Grade {classObj.grade_level || 'N/A'}</span>
                </div>

                <div className="flex items-center text-sm text-gray-600">
                  <Users className="h-4 w-4 mr-2" />
                  <span>{classObj.class_students?.length || 0} students</span>
                </div>

                <div className="flex items-center text-sm text-gray-600">
                  <UserPlus className="h-4 w-4 mr-2" />
                  <span>{classObj.class_teachers?.length || 0} teachers</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center text-sm text-gray-600">
                    <Clock className="h-4 w-4 mr-2" />
                    <span>{formatDate(classObj.created_at)}</span>
                  </div>
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(classObj.is_active ? 'active' : 'inactive')}`}>
                    {classObj.is_active ? (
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
                </div>
              </div>

              {classObj.description && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {classObj.description}
                  </p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="bg-white shadow rounded-lg p-6">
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

      {/* Create Class Modal */}
      {showCreateModal && (
        <CreateClassModal
          teachers={teachers}
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateClass}
          isLoading={createClassMutation.isPending}
        />
      )}

      {/* Edit Class Modal */}
      {showEditModal && selectedClass && (
        <EditClassModal
          classObj={selectedClass}
          teachers={teachers}
          onClose={() => {
            setShowEditModal(false)
            setSelectedClass(null)
          }}
          onSubmit={handleUpdateClass}
          isLoading={updateClassMutation.isPending}
        />
      )}

      {/* Class Details Modal */}
      {showDetailsModal && selectedClass && (
        <ClassDetailsModal
          classObj={selectedClass}
          onClose={() => {
            setShowDetailsModal(false)
            setSelectedClass(null)
          }}
        />
      )}
    </div>
  )
}

// Create Class Modal Component
interface CreateClassModalProps {
  teachers: User[]
  onClose: () => void
  onSubmit: (classData: ClassCreate) => void
  isLoading: boolean
}

function CreateClassModal({ teachers, onClose, onSubmit, isLoading }: CreateClassModalProps) {
  const [formData, setFormData] = useState<ClassCreate>({
    class_name: '',
    class_code: '',
    description: '',
    subject: '',
    grade_level: '',
    teacher_ids: []
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  const handleTeacherToggle = (teacherId: number) => {
    setFormData(prev => ({
      ...prev,
      teacher_ids: prev.teacher_ids?.includes(teacherId)
        ? prev.teacher_ids.filter(id => id !== teacherId)
        : [...(prev.teacher_ids || []), teacherId]
    }))
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Create New Class</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <XCircle className="h-6 w-6" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Class Name
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={formData.class_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, class_name: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Class Code
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={formData.class_code}
                  onChange={(e) => setFormData(prev => ({ ...prev, class_code: e.target.value }))}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={formData.subject}
                  onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Grade Level
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={formData.grade_level}
                  onChange={(e) => setFormData(prev => ({ ...prev, grade_level: e.target.value }))}
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Assign Teachers
              </label>
              <div className="space-y-2 max-h-32 overflow-y-auto border border-gray-300 rounded-md p-3">
                {teachers.map(teacher => (
                  <label key={teacher.user_id} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.teacher_ids?.includes(teacher.user_id) || false}
                      onChange={() => handleTeacherToggle(teacher.user_id)}
                      className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700">
                      {teacher.username} ({teacher.email})
                    </span>
                  </label>
                ))}
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md disabled:opacity-50"
              >
                {isLoading ? 'Creating...' : 'Create Class'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// Edit Class Modal Component
interface EditClassModalProps {
  classObj: Class
  teachers: User[]
  onClose: () => void
  onSubmit: (classData: ClassUpdate) => void
  isLoading: boolean
}

function EditClassModal({ classObj, teachers, onClose, onSubmit, isLoading }: EditClassModalProps) {
  const [formData, setFormData] = useState<ClassUpdate>({
    class_name: classObj.class_name,
    class_code: classObj.class_code,
    description: classObj.description || '',
    subject: classObj.subject || '',
    grade_level: classObj.grade_level || '',
    is_active: classObj.is_active
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Edit Class</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <XCircle className="h-6 w-6" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Class Name
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={formData.class_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, class_name: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Class Code
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={formData.class_code}
                  onChange={(e) => setFormData(prev => ({ ...prev, class_code: e.target.value }))}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={formData.subject}
                  onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Grade Level
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={formData.grade_level}
                  onChange={(e) => setFormData(prev => ({ ...prev, grade_level: e.target.value }))}
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
            
            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                  className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                />
                <span className="ml-2 text-sm text-gray-700">Active</span>
              </label>
            </div>
            
            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md disabled:opacity-50"
              >
                {isLoading ? 'Updating...' : 'Update Class'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// Class Details Modal Component
interface ClassDetailsModalProps {
  classObj: Class
  onClose: () => void
}

function ClassDetailsModal({ classObj, onClose }: ClassDetailsModalProps) {
  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Class Details</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <XCircle className="h-6 w-6" />
            </button>
          </div>
          
          <div className="space-y-6">
            {/* Class Info */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Class Information</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Name:</span>
                  <span className="ml-2 text-gray-900">{classObj.class_name}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Code:</span>
                  <span className="ml-2 text-gray-900">{classObj.class_code}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Subject:</span>
                  <span className="ml-2 text-gray-900">{classObj.subject || 'N/A'}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Grade Level:</span>
                  <span className="ml-2 text-gray-900">{classObj.grade_level || 'N/A'}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Status:</span>
                  <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(classObj.is_active ? 'active' : 'inactive')}`}>
                    {classObj.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Created:</span>
                  <span className="ml-2 text-gray-900">{formatDate(classObj.created_at)}</span>
                </div>
              </div>
            </div>

            {/* Teachers */}
            {classObj.class_teachers && classObj.class_teachers.length > 0 && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Teachers ({classObj.class_teachers.length})</h4>
                <div className="space-y-2">
                  {classObj.class_teachers.map((ct, index) => (
                    <div key={index} className="flex items-center">
                      <UserPlus className="h-4 w-4 text-blue-600 mr-2" />
                      <span className="text-sm text-gray-700">
                        {ct.teacher?.username || 'Unknown Teacher'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Students */}
            {classObj.class_students && classObj.class_students.length > 0 && (
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Students ({classObj.class_students.length})</h4>
                <div className="space-y-2">
                  {classObj.class_students.map((cs, index) => (
                    <div key={index} className="flex items-center">
                      <GraduationCap className="h-4 w-4 text-green-600 mr-2" />
                      <span className="text-sm text-gray-700">
                        {cs.student?.username || 'Unknown Student'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            {classObj.description && (
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Description</h4>
                <p className="text-sm text-gray-700">{classObj.description}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}