import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  GraduationCap, 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Users, 
  UserPlus,
  BookOpen,
  Eye,
  MoreHorizontal,
  Calendar,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  User,
  Shield
} from 'lucide-react'
import { apiService } from '@/services/api'
import { Student, StudentCreateComplete, User as UserType, Class } from '@/types'
import { formatDate, getStatusColor, generateInitials } from '@/utils'
import { useAuth } from '@/contexts/AuthContext'
import toast from 'react-hot-toast'

interface StudentFilters {
  search: string
  grade_level: string
  class_id: number | null
}

export function StudentsPage() {
  const { user } = useAuth()
  const userRole = user?.role?.role_name
  const isTeacher = userRole === 'Teacher'
  const isAdmin = userRole === 'Super Admin' || userRole === 'Admin'
  
  const [filters, setFilters] = useState<StudentFilters>({
    search: '',
    grade_level: '',
    class_id: null
  })
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)

  const queryClient = useQueryClient()

  // Check if user is approved (required for teachers)
  const isUserApproved = user?.is_approved !== false

  // Fetch students with filters
  const { data: studentsData, isLoading, error } = useQuery({
    queryKey: ['students', page, pageSize, filters, isTeacher],
    queryFn: () => apiService.getStudents(page, pageSize),
    enabled: isUserApproved, // Only fetch if user is approved
    staleTime: 30000, // Consider data fresh for 30 seconds
    refetchOnWindowFocus: false,
    refetchOnMount: true, // Always refetch on mount to ensure fresh data
  })
  
  // Apply client-side filtering for teachers (since API doesn't support filters for teacher endpoint)
  const filteredStudents = React.useMemo(() => {
    if (!studentsData) return []
    
    let filtered = [...studentsData]
    
    // Apply search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase()
      filtered = filtered.filter(student => 
        student.user?.username?.toLowerCase().includes(searchLower) ||
        student.user?.email?.toLowerCase().includes(searchLower)
      )
    }
    
    // Apply grade level filter
    if (filters.grade_level) {
      filtered = filtered.filter(student => 
        student.grade_level?.toLowerCase().includes(filters.grade_level.toLowerCase())
      )
    }
    
    // Apply class filter
    if (filters.class_id) {
      filtered = filtered.filter(student => 
        student.class_id === filters.class_id || 
        student.class_info?.class_id === filters.class_id
      )
    }
    
    return filtered
  }, [studentsData, filters])

  // Fetch users for parent/teacher assignment
  const { data: usersData } = useQuery({
    queryKey: ['users'],
    queryFn: () => apiService.getUsers(1, 100),
  })

  // Fetch classes for assignment
  const { data: classesData } = useQuery({
    queryKey: ['classes'],
    queryFn: () => apiService.getClasses(1, 100),
  })

  // Create student mutation
  const createStudentMutation = useMutation({
    mutationFn: (studentData: StudentCreateComplete) => apiService.createStudent(studentData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] })
      setShowCreateModal(false)
      toast.success('Student created successfully')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to create student')
    }
  })

  // Update student mutation
  const updateStudentMutation = useMutation({
    mutationFn: ({ studentId, studentData }: { studentId: number; studentData: Partial<StudentCreateComplete> }) => 
      apiService.updateStudent(studentId, studentData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] })
      setShowEditModal(false)
      setSelectedStudent(null)
      toast.success('Student updated successfully')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to update student')
    }
  })

  // Delete student mutation
  const deleteStudentMutation = useMutation({
    mutationFn: (studentId: number) => apiService.deleteStudent(studentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] })
      toast.success('Student deleted successfully')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to delete student')
    }
  })

  const handleCreateStudent = (studentData: StudentCreateComplete) => {
    createStudentMutation.mutate(studentData)
  }

  const handleUpdateStudent = (studentData: Partial<StudentCreateComplete>) => {
    if (selectedStudent) {
      updateStudentMutation.mutate({ studentId: selectedStudent.student_id, studentData })
    }
  }

  const handleDeleteStudent = (studentId: number) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      deleteStudentMutation.mutate(studentId)
    }
  }

  const handleEditStudent = (student: Student) => {
    setSelectedStudent(student)
    setShowEditModal(true)
  }

  const handleViewDetails = (student: Student) => {
    setSelectedStudent(student)
    setShowDetailsModal(true)
  }

  const parents = usersData?.items?.filter(user => user.role?.role_name === 'Parent') || []
  const teachers = usersData?.items?.filter(user => user.role?.role_name === 'Teacher') || []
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
            <h3 className="text-sm font-medium text-red-800">Error loading students</h3>
            <p className="mt-1 text-sm text-red-700">
              {error.message || 'Failed to load students'}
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
              Your account is pending approval. Please wait for admin approval before you can view your students.
            </p>
            <p className="mt-2 text-sm text-red-600">
              Contact your administrator to approve your account.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const students = filteredStudents || []
  const totalPages = Math.ceil(students.length / pageSize)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between">
        <div className="flex items-center">
          <GraduationCap className="h-8 w-8 text-purple-600 mr-3" />
            <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isTeacher ? 'My Students' : 'Student Management'}
          </h1>
              <p className="mt-1 text-gray-600">
                {isTeacher 
                  ? 'View and monitor your students\' online activity.' 
                  : 'Manage student accounts and monitor their online activity.'}
              </p>
            </div>
          </div>
          {!isTeacher && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Student
            </button>
          )}
        </div>
      </div>
      
      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search
            </label>
            <div className="relative">
              <Search className="h-5 w-5 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search students..."
                className="pl-10 pr-3 py-2 border border-gray-300 rounded-md w-full focus:outline-none focus:ring-2 focus:ring-purple-500"
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Grade Level
            </label>
            <input
              type="text"
              placeholder="Grade..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={filters.grade_level}
              onChange={(e) => setFilters(prev => ({ ...prev, grade_level: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Class
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={filters.class_id || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                class_id: e.target.value ? parseInt(e.target.value) : null 
              }))}
            >
              <option value="">All Classes</option>
              {classes.map(classObj => (
                <option key={classObj.class_id} value={classObj.class_id}>
                  {classObj.class_name} ({classObj.class_code})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Students ({students.length})
          </h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Grade Level
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Class
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Parent
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Teacher
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {students.map((student) => (
                <tr key={student.student_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-purple-300 flex items-center justify-center">
                          <span className="text-sm font-medium text-purple-700">
                            {generateInitials(student.user?.username || 'S')}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {student.user?.username || 'Unknown'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {student.user?.email || 'N/A'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                      Grade {student.grade_level || 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {student.class_obj?.class_name || 'Not assigned'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {student.parent?.username || 'Not assigned'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {student.teacher?.username || 'Not assigned'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => handleViewDetails(student)}
                        className="text-blue-600 hover:text-blue-900"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {!isTeacher && (
                        <>
                          <button
                            onClick={() => handleEditStudent(student)}
                            className="text-purple-600 hover:text-purple-900"
                            title="Edit Student"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteStudent(student.student_id)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete Student"
                          >
                            <Trash2 className="h-4 w-4" />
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

      {/* Create Student Modal */}
      {showCreateModal && (
        <CreateStudentModal
          parents={parents}
          teachers={teachers}
          classes={classes}
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateStudent}
          isLoading={createStudentMutation.isPending}
        />
      )}

      {/* Edit Student Modal */}
      {showEditModal && selectedStudent && (
        <EditStudentModal
          student={selectedStudent}
          parents={parents}
          teachers={teachers}
          classes={classes}
          onClose={() => {
            setShowEditModal(false)
            setSelectedStudent(null)
          }}
          onSubmit={handleUpdateStudent}
          isLoading={updateStudentMutation.isPending}
        />
      )}

      {/* Student Details Modal */}
      {showDetailsModal && selectedStudent && (
        <StudentDetailsModal
          student={selectedStudent}
          onClose={() => {
            setShowDetailsModal(false)
            setSelectedStudent(null)
          }}
        />
      )}
    </div>
  )
}

// Create Student Modal Component
interface CreateStudentModalProps {
  parents: UserType[]
  teachers: UserType[]
  classes: Class[]
  onClose: () => void
  onSubmit: (studentData: StudentCreateComplete) => void
  isLoading: boolean
}

function CreateStudentModal({ parents, teachers, classes, onClose, onSubmit, isLoading }: CreateStudentModalProps) {
  const [formData, setFormData] = useState<StudentCreateComplete>({
    email: '',
    username: '',
    password: '',
    grade_level: '',
    parent_id: undefined,
    teacher_id: undefined,
    class_id: undefined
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
            <h3 className="text-lg font-medium text-gray-900">Create New Student</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <XCircle className="h-6 w-6" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  value={formData.username}
                  onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                value={formData.password}
                onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Grade Level
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  value={formData.grade_level}
                  onChange={(e) => setFormData(prev => ({ ...prev, grade_level: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Class
                </label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  value={formData.class_id || ''}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    class_id: e.target.value ? parseInt(e.target.value) : undefined 
                  }))}
                >
                  <option value="">Select Class</option>
                  {classes.map(classObj => (
                    <option key={classObj.class_id} value={classObj.class_id}>
                      {classObj.class_name} ({classObj.class_code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Parent
                </label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  value={formData.parent_id || ''}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    parent_id: e.target.value ? parseInt(e.target.value) : undefined 
                  }))}
                >
                  <option value="">Select Parent</option>
                  {parents.map(parent => (
                    <option key={parent.user_id} value={parent.user_id}>
                      {parent.username} ({parent.email})
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teacher
                </label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  value={formData.teacher_id || ''}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    teacher_id: e.target.value ? parseInt(e.target.value) : undefined 
                  }))}
                >
                  <option value="">Select Teacher</option>
                  {teachers.map(teacher => (
                    <option key={teacher.user_id} value={teacher.user_id}>
                      {teacher.username} ({teacher.email})
                    </option>
                  ))}
                </select>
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
                className="px-4 py-2 text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-md disabled:opacity-50"
              >
                {isLoading ? 'Creating...' : 'Create Student'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// Edit Student Modal Component
interface EditStudentModalProps {
  student: Student
  parents: UserType[]
  teachers: UserType[]
  classes: Class[]
  onClose: () => void
  onSubmit: (studentData: Partial<StudentCreateComplete>) => void
  isLoading: boolean
}

function EditStudentModal({ student, parents, teachers, classes, onClose, onSubmit, isLoading }: EditStudentModalProps) {
  const [formData, setFormData] = useState<Partial<StudentCreateComplete>>({
    grade_level: student.grade_level || '',
    parent_id: student.parent_id,
    teacher_id: student.teacher_id,
    class_id: student.class_id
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
            <h3 className="text-lg font-medium text-gray-900">Edit Student</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <XCircle className="h-6 w-6" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Grade Level
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  value={formData.grade_level}
                  onChange={(e) => setFormData(prev => ({ ...prev, grade_level: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Class
                </label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  value={formData.class_id || ''}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    class_id: e.target.value ? parseInt(e.target.value) : undefined 
                  }))}
                >
                  <option value="">Select Class</option>
                  {classes.map(classObj => (
                    <option key={classObj.class_id} value={classObj.class_id}>
                      {classObj.class_name} ({classObj.class_code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Parent
                </label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  value={formData.parent_id || ''}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    parent_id: e.target.value ? parseInt(e.target.value) : undefined 
                  }))}
                >
                  <option value="">Select Parent</option>
                  {parents.map(parent => (
                    <option key={parent.user_id} value={parent.user_id}>
                      {parent.username} ({parent.email})
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teacher
                </label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  value={formData.teacher_id || ''}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    teacher_id: e.target.value ? parseInt(e.target.value) : undefined 
                  }))}
                >
                  <option value="">Select Teacher</option>
                  {teachers.map(teacher => (
                    <option key={teacher.user_id} value={teacher.user_id}>
                      {teacher.username} ({teacher.email})
                    </option>
                  ))}
                </select>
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
                className="px-4 py-2 text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-md disabled:opacity-50"
              >
                {isLoading ? 'Updating...' : 'Update Student'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// Student Details Modal Component
interface StudentDetailsModalProps {
  student: Student
  onClose: () => void
}

function StudentDetailsModal({ student, onClose }: StudentDetailsModalProps) {
  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Student Details</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <XCircle className="h-6 w-6" />
            </button>
          </div>
          
          <div className="space-y-6">
            {/* Student Info */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Student Information</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Name:</span>
                  <span className="ml-2 text-gray-900">{student.user?.username || 'Unknown'}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Email:</span>
                  <span className="ml-2 text-gray-900">{student.user?.email || 'N/A'}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Grade Level:</span>
                  <span className="ml-2 text-gray-900">{student.grade_level || 'N/A'}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Student ID:</span>
                  <span className="ml-2 text-gray-900">#{student.student_id}</span>
                </div>
              </div>
            </div>

            {/* Class Assignment */}
            {student.class_obj && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Class Assignment</h4>
                <div className="flex items-center">
                  <BookOpen className="h-5 w-5 text-blue-600 mr-2" />
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      {student.class_obj.class_name}
                    </div>
                    <div className="text-sm text-gray-500">
                      {student.class_obj.class_code} - {student.class_obj.subject}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Parent Information */}
            {student.parent && (
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Parent Information</h4>
                <div className="flex items-center">
                  <User className="h-5 w-5 text-green-600 mr-2" />
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      {student.parent.username}
                    </div>
                    <div className="text-sm text-gray-500">
                      {student.parent.email}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Teacher Information */}
            {student.teacher && (
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Teacher Information</h4>
                <div className="flex items-center">
                  <UserPlus className="h-5 w-5 text-yellow-600 mr-2" />
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      {student.teacher.username}
                    </div>
                    <div className="text-sm text-gray-500">
                      {student.teacher.email}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Additional Info */}
            {student.additional_info && Object.keys(student.additional_info).length > 0 && (
              <div className="bg-purple-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Additional Information</h4>
                <div className="space-y-2">
                  {Object.entries(student.additional_info).map(([key, value]) => (
                    <div key={key} className="flex items-start">
                      <span className="font-medium text-gray-700 min-w-[120px] capitalize">
                        {key.replace(/_/g, ' ')}:
                      </span>
                      <span className="text-gray-900 ml-2">
                        {typeof value === 'object' && value !== null
                          ? JSON.stringify(value, null, 2)
                          : String(value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}