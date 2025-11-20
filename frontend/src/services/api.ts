import axios, { AxiosInstance, AxiosResponse } from 'axios'
import toast from 'react-hot-toast'
import {
  User,
  UserCreate,
  UserUpdate,
  LoginRequest,
  LoginResponse,
  Role,
  Class,
  ClassCreate,
  ClassUpdate,
  Student,
  StudentCreate,
  StudentCreateComplete,
  ToxicText,
  ToxicTextCreate,
  ToxicTextUpdate,
  ToxicTextBrowserSubmission,
  ApprovalRequest,
  ApprovalUpdate,
  UserStatistics,
  ToxicTextStatistics,
  ClassStatistics,
  PaginatedResponse,
  MessageResponse,
  NotificationListResponse,
  School,
  SchoolCreate,
  SchoolUpdate,
  SchoolListResponse,
  RegistrationPayload,
} from '@/types'

class ApiService {
  private api: AxiosInstance

  // Helper function to ensure integer parameters are numbers
  private ensureInt(value: any, defaultValue: number): number {
    if (value === null || value === undefined) return defaultValue
    if (typeof value === 'number') return value
    if (typeof value === 'string') {
      const parsed = parseInt(value, 10)
      return isNaN(parsed) ? defaultValue : parsed
    }
    return defaultValue
  }

  constructor() {
    this.api = axios.create({
      baseURL: '/api',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Request interceptor to add auth token and handle FormData
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token')
        if (token) {
          // Check if token is expired before making request
          if (this.isTokenExpired(token)) {
            console.log('Token expired, clearing storage')
            localStorage.removeItem('token')
            localStorage.removeItem('user')
            window.location.href = '/login'
            return Promise.reject(new Error('Token expired'))
          }
          config.headers.Authorization = `Bearer ${token}`
        }
        
        // If data is FormData, remove Content-Type header to let browser set it with boundary
        if (config.data instanceof FormData) {
          if (config.headers) {
            delete config.headers['Content-Type']
            // Also try common header name variations
            delete (config.headers as any)['content-type']
          }
        }
        
        return config
      },
      (error) => {
        return Promise.reject(error)
      }
    )

    // Response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          console.log('Unauthorized access - token expired or invalid')
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          
          // Only redirect if not already on login page
          if (window.location.pathname !== '/login') {
            window.location.href = '/login'
          }
        }
        
        // Don't show toast for expected errors that are handled gracefully
        // 403 = Forbidden (Admin access required) - handled in components
        // 404 = Not Found - handled in components
        // 400 = Bad Request (validation errors) - only show if not handled
        const status = error.response?.status
        const shouldShowToast = status !== 403 && status !== 404
        
        if (shouldShowToast) {
          // Handle different error response formats safely
          let message = 'An error occurred'
          
          if (error.response?.data) {
            const data = error.response.data
            
            if (typeof data.detail === 'string') {
              message = data.detail
            } else if (Array.isArray(data.detail)) {
              // Handle validation errors array
              message = data.detail.map((err: any) => 
                typeof err === 'object' && 'msg' in err ? err.msg : String(err)
              ).join(', ')
            } else if (typeof data.message === 'string') {
              message = data.message
            } else if (typeof data.error === 'string') {
              message = data.error
            }
          } else if (error.message) {
            message = error.message
          }
          
          toast.error(message)
        } else {
          // Log expected errors to console instead of showing toast
          console.warn(`API Error (${status}):`, error.response?.data?.detail || error.message)
        }
        
        return Promise.reject(error)
      }
    )
  }

  // Auth endpoints
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response: AxiosResponse<LoginResponse> = await this.api.post('/auth/login', credentials)
    return response.data
  }

  async logout(): Promise<void> {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  // Helper method to check if token is expired
  private isTokenExpired(token: string): boolean {
    try {
      const tokenPayload = JSON.parse(atob(token.split('.')[1]))
      const currentTime = Math.floor(Date.now() / 1000)
      return tokenPayload.exp && tokenPayload.exp < currentTime
    } catch (error) {
      console.error('Error parsing token:', error)
      return true // Consider invalid token as expired
    }
  }

  // User endpoints
  async getUsers(page = 1, size = 10, search = '', role = '', is_approved: boolean | null = null): Promise<PaginatedResponse<User>> {
    // Ensure page and size are numbers
    const pageNum = this.ensureInt(page, 1)
    const sizeNum = this.ensureInt(size, 10)
    const params: any = { page: pageNum, size: sizeNum }
    
    if (search) params.search = search
    if (role) params.role = role
    if (is_approved !== null) params.is_approved = is_approved
    
    const response: AxiosResponse<any> = await this.api.get('/users/', { params })
    
    // Transform backend response to match frontend expectations
    const backendData = response.data
    return {
      items: backendData.users || [],
      total: backendData.total || 0,
      page: backendData.page || page,
      size: backendData.size || size,
      pages: backendData.pages || 1
    }
  }

  async getUser(userId: number): Promise<User> {
    const response: AxiosResponse<User> = await this.api.get(`/users/${userId}`)
    return response.data
  }

  async getCurrentUserProfile(): Promise<User> {
    try {
      const response: AxiosResponse<User> = await this.api.get('/users/me/profile')
      // Ensure we return a valid User object, not an error object
      if (response.data && typeof response.data === 'object' && 'user_id' in response.data) {
        return response.data
      }
      throw new Error('Invalid user data received')
    } catch (error: any) {
      // If we get a validation error, extract the message
      if (error.response?.data?.detail) {
        const detail = error.response.data.detail
        if (Array.isArray(detail)) {
          const messages = detail.map((err: any) => 
            typeof err === 'object' && 'msg' in err ? err.msg : String(err)
          ).join(', ')
          throw new Error(messages)
        } else if (typeof detail === 'string') {
          throw new Error(detail)
        }
      }
      throw error
    }
  }

  async createUser(userData: UserCreate): Promise<User> {
    const response: AxiosResponse<User> = await this.api.post('/users/', userData)
    return response.data
  }

  async updateUser(userId: number, userData: UserUpdate): Promise<User> {
    const response: AxiosResponse<User> = await this.api.put(`/users/${userId}`, userData)
    return response.data
  }

  async deleteUser(userId: number): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.delete(`/users/${userId}`)
    return response.data
  }

  async getUserStatistics(): Promise<UserStatistics> {
    const response: AxiosResponse<UserStatistics> = await this.api.get('/users/statistics/overview')
    return response.data
  }

  async registerUser(payload: RegistrationPayload): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.post('/auth/register', payload)
    return response.data
  }

  // Role endpoints
  async getRoles(): Promise<Role[]> {
    const response: AxiosResponse<Role[]> = await this.api.get('/roles/')
    return response.data
  }

  // Class endpoints
  async getClasses(page = 1, size = 10, search = '', subject = '', grade_level = '', is_active: boolean | null = null): Promise<PaginatedResponse<Class>> {
    // Ensure page and size are numbers
    const pageNum = this.ensureInt(page, 1)
    const sizeNum = this.ensureInt(size, 10)
    const params: any = { page: pageNum, size: sizeNum }
    
    if (search) params.search = search
    if (subject) params.subject = subject
    if (grade_level) params.grade_level = grade_level
    if (is_active !== null) params.is_active = is_active
    
    // Check user role to determine which endpoint to use
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const userRole = user?.role?.role_name
    
    let endpoint = '/classes/'
    let useTeacherEndpoint = false
    if (userRole === 'Teacher') {
      endpoint = '/teacher/classes'
      useTeacherEndpoint = true
    }
    
    console.log('API Service - User role:', userRole)
    console.log('API Service - Using endpoint:', endpoint)
    console.log('API Service - Params:', params)
    
    const response: AxiosResponse<any> = await this.api.get(endpoint, { 
      params: useTeacherEndpoint ? {} : params 
    })
    console.log('API Service - Response:', response.data)
    
    // Transform backend response to match frontend expectations
    const backendData = response.data
    
    // Handle teacher endpoint response (returns array directly)
    if (useTeacherEndpoint && Array.isArray(backendData)) {
      return {
        items: backendData,
        total: backendData.length,
        page: 1,
        size: backendData.length,
        pages: 1
      }
    }
    
    // Handle admin endpoint response (paginated)
    return {
      items: backendData.classes || backendData.items || [],
      total: backendData.total || 0,
      page: backendData.page || pageNum,
      size: backendData.size || sizeNum,
      pages: backendData.pages || 1
    }
  }

  async getClass(classId: number): Promise<Class> {
    const response: AxiosResponse<Class> = await this.api.get(`/classes/${classId}`)
    return response.data
  }

  async createClass(classData: ClassCreate): Promise<Class> {
    const response: AxiosResponse<Class> = await this.api.post('/classes/', classData)
    return response.data
  }

  async updateClass(classId: number, classData: ClassUpdate): Promise<Class> {
    const response: AxiosResponse<Class> = await this.api.put(`/classes/${classId}`, classData)
    return response.data
  }

  async deleteClass(classId: number): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.delete(`/classes/${classId}`)
    return response.data
  }

  async assignTeacherToClass(classId: number, teacherId: number): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.post(`/classes/${classId}/teachers/${teacherId}`)
    return response.data
  }

  async removeTeacherFromClass(classId: number, teacherId: number): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.delete(`/classes/${classId}/teachers/${teacherId}`)
    return response.data
  }

  async assignStudentToClass(classId: number, studentId: number): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.post(`/classes/${classId}/students/${studentId}`)
    return response.data
  }

  async removeStudentFromClass(classId: number, studentId: number): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.delete(`/classes/${classId}/students/${studentId}`)
    return response.data
  }

  async getClassStatistics(): Promise<ClassStatistics> {
    const response: AxiosResponse<ClassStatistics> = await this.api.get('/classes/statistics/overview')
    return response.data
  }

  // Teacher-specific endpoints
  async getTeacherClasses(): Promise<Class[]> {
    const response: AxiosResponse<Class[]> = await this.api.get('/teacher/classes')
    return response.data
  }

  async getTeacherStatistics(): Promise<any> {
    const response: AxiosResponse<any> = await this.api.get('/teacher/statistics')
    return response.data
  }

  async getTeacherToxicTexts(limit = 100): Promise<ToxicText[]> {
    // Ensure limit is always a number to avoid FastAPI validation errors
    const limitNum = typeof limit === 'string' ? parseInt(limit, 10) : Number(limit)
    const response: AxiosResponse<ToxicText[]> = await this.api.get('/toxic-texts/teacher', {
      params: { limit: limitNum || 100 }
    })
    return response.data
  }

  // Student endpoints
  async getStudents(page = 1, size = 10): Promise<Student[]> {
    // Ensure page and size are numbers
    const pageNum = this.ensureInt(page, 1)
    const sizeNum = this.ensureInt(size, 10)
    
    // Check user role to determine which endpoint to use
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const userRole = user?.role?.role_name
    
    let endpoint = '/students/'
    if (userRole === 'Teacher') {
      endpoint = '/teacher/students'
    }
    
    const response: AxiosResponse<any> = await this.api.get(endpoint, {
      params: userRole === 'Teacher' ? {} : { page: pageNum, size: sizeNum }
    })
    
    // Transform teacher students response to match Student type
    if (userRole === 'Teacher' && Array.isArray(response.data)) {
      // Remove duplicates by student_id (students can be in multiple classes)
      const uniqueStudentsMap = new Map<number, any>()
      
      response.data.forEach((teacherStudent: any) => {
        const studentId = teacherStudent.student_id
        if (!uniqueStudentsMap.has(studentId)) {
          // Transform TeacherClassStudentResponse to Student format
          uniqueStudentsMap.set(studentId, {
            student_id: studentId,
            grade_level: teacherStudent.grade_level,
            parent_id: null, // Not available in teacher response
            teacher_id: null, // Not available in teacher response
            class_id: teacherStudent.class_info?.class_id || null,
            additional_info: null,
            user: {
              user_id: studentId,
              username: teacherStudent.username,
              email: teacherStudent.email,
              is_approved: true // Assume approved if in classes
            },
            class_info: teacherStudent.class_info || null
          })
        }
      })
      
      return Array.from(uniqueStudentsMap.values())
    }
    
    return response.data
  }

  async getStudent(studentId: number): Promise<Student> {
    const response: AxiosResponse<Student> = await this.api.get(`/students/${studentId}`)
    return response.data
  }

  async createStudent(studentData: StudentCreateComplete): Promise<Student> {
    const response: AxiosResponse<Student> = await this.api.post('/students/create', studentData)
    return response.data
  }

  async updateStudent(studentId: number, studentData: Partial<StudentCreate>): Promise<Student> {
    const response: AxiosResponse<Student> = await this.api.put(`/students/${studentId}`, studentData)
    return response.data
  }

  async deleteStudent(studentId: number): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.delete(`/students/${studentId}`)
    return response.data
  }

  async getStudentsByClass(classId: number): Promise<Student[]> {
    const response: AxiosResponse<Student[]> = await this.api.get(`/students/class/${classId}`)
    return response.data
  }

  async getStudentsByTeacher(teacherId: number): Promise<Student[]> {
    const response: AxiosResponse<Student[]> = await this.api.get(`/students/teacher/${teacherId}`)
    return response.data
  }

  async getStudentsByParent(parentId: number): Promise<Student[]> {
    const response: AxiosResponse<Student[]> = await this.api.get(`/students/parent/${parentId}`)
    return response.data
  }

  // Toxic Text endpoints
  async getToxicTexts(
    page = 1,
    size = 10,
    filters?: {
      student_id?: number
      class_id?: number
      is_resolved?: boolean
      severity_level?: string
      search?: string
    }
  ): Promise<PaginatedResponse<ToxicText>> {
    // Ensure page and size are numbers
    const pageNum = this.ensureInt(page, 1)
    const sizeNum = this.ensureInt(size, 10)
    // Ensure filter IDs are numbers if provided
    const cleanFilters = filters
      ? {
          ...filters,
          student_id: filters.student_id !== undefined ? this.ensureInt(filters.student_id, 0) : undefined,
          class_id: filters.class_id !== undefined ? this.ensureInt(filters.class_id, 0) : undefined,
          search: filters.search?.trim() || undefined
        }
      : {}

    const response: AxiosResponse<any> = await this.api.get('/toxic-texts/', {
      params: { page: pageNum, size: sizeNum, ...cleanFilters }
    })

    const backendData = response.data || {}
    const backendItems = backendData.items || backendData.toxic_texts || []

    const normalizedItems: ToxicText[] = backendItems.map((item: any) => ({
      ...item,
      student: item.student || item.student_info || item.student_data || item.student_details,
      class_obj: item.class_obj || item.class_info || item.class || item.class_details
    }))

    const totalItems = backendData.total ?? normalizedItems.length
    const responsePage = backendData.page ?? pageNum
    const responseSize = backendData.size ?? sizeNum
    const responsePages =
      backendData.pages ?? (totalItems > 0 ? Math.ceil(totalItems / responseSize) : 1)

    return {
      items: normalizedItems,
      total: totalItems,
      page: responsePage,
      size: responseSize,
      pages: responsePages
    }
  }

  async getToxicText(toxicId: number): Promise<ToxicText> {
    const response: AxiosResponse<ToxicText> = await this.api.get(`/toxic-texts/${toxicId}`)
    return response.data
  }

  async createToxicText(toxicData: ToxicTextCreate): Promise<ToxicText> {
    const response: AxiosResponse<ToxicText> = await this.api.post('/toxic-texts/', toxicData)
    return response.data
  }

  async submitToxicTextFromBrowser(toxicData: ToxicTextBrowserSubmission): Promise<ToxicText> {
    const response: AxiosResponse<ToxicText> = await this.api.post('/toxic-texts/browser-extension', toxicData)
    return response.data
  }

  async updateToxicText(toxicId: number, toxicData: ToxicTextUpdate): Promise<ToxicText> {
    const response: AxiosResponse<ToxicText> = await this.api.put(`/toxic-texts/${toxicId}`, toxicData)
    return response.data
  }

  async resolveToxicText(toxicId: number, notes?: string): Promise<ToxicText> {
    const response: AxiosResponse<ToxicText> = await this.api.put(`/toxic-texts/${toxicId}/resolve`, {
      is_resolved: true,
      notes
    })
    return response.data
  }

  async deleteToxicText(toxicId: number): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.delete(`/toxic-texts/${toxicId}`)
    return response.data
  }

  async getToxicTextStatistics(): Promise<ToxicTextStatistics> {
    const response: AxiosResponse<ToxicTextStatistics> = await this.api.get('/toxic-texts/statistics/overview')
    return response.data
  }

  async getStudentToxicTextSummary(studentId: number): Promise<any> {
    const response: AxiosResponse<any> = await this.api.get(`/toxic-texts/student/${studentId}/summary`)
    return response.data
  }

  async getClassToxicTextSummary(classId: number): Promise<any> {
    const response: AxiosResponse<any> = await this.api.get(`/toxic-texts/class/${classId}/summary`)
    return response.data
  }

  // Approval endpoints
  async getApprovals(page = 1, size = 10): Promise<ApprovalRequest[]> {
    // Ensure page and size are numbers
    const pageNum = this.ensureInt(page, 1)
    const sizeNum = this.ensureInt(size, 10)
    const response: AxiosResponse<any[]> = await this.api.get('/approvals/pending', {
      params: { skip: (pageNum - 1) * sizeNum, limit: sizeNum }
    })
    
    // Transform backend response to match frontend type
    return response.data.map((item: any) => ({
      request_id: item.request_id,
      request_type: item.requested_action || 'create', // Backend uses requested_action
      target_user_id: item.user_id, // Backend uses user_id
      requested_by: item.requested_by,
      requested_at: item.created_at || new Date().toISOString(), // Backend uses created_at
      reviewed_by: item.reviewed_by,
      reviewed_at: item.reviewed_at,
      status: item.status || 'pending',
      details: item.details,
      requester: item.requester,
      reviewer: item.reviewer,
      target_user: item.user || item.target_user
    }))
  }

  async getApproval(approvalId: number): Promise<ApprovalRequest> {
    const response: AxiosResponse<any> = await this.api.get(`/approvals/${approvalId}`)
    const item = response.data
    // Transform backend response to match frontend type
    return {
      request_id: item.request_id,
      request_type: item.requested_action || 'create',
      target_user_id: item.user_id,
      requested_by: item.requested_by,
      requested_at: item.created_at || new Date().toISOString(),
      reviewed_by: item.reviewed_by,
      reviewed_at: item.reviewed_at,
      status: item.status || 'pending',
      details: item.details,
      requester: item.requester,
      reviewer: item.reviewer,
      target_user: item.user || item.target_user
    }
  }

  async updateApproval(approvalId: number, approvalData: ApprovalUpdate): Promise<ApprovalRequest> {
    const response: AxiosResponse<any> = await this.api.put(`/approvals/${approvalId}`, approvalData)
    const item = response.data
    // Transform backend response to match frontend type
    return {
      request_id: item.request_id,
      request_type: item.requested_action || 'create',
      target_user_id: item.user_id,
      requested_by: item.requested_by,
      requested_at: item.created_at || new Date().toISOString(),
      reviewed_by: item.reviewed_by,
      reviewed_at: item.reviewed_at,
      status: item.status || 'pending',
      details: item.details,
      requester: item.requester,
      reviewer: item.reviewer,
      target_user: item.user || item.target_user
    }
  }

  async deleteApproval(approvalId: number): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.delete(`/approvals/${approvalId}`)
    return response.data
  }

  // Profile picture endpoints
  async uploadProfilePicture(file: File): Promise<MessageResponse> {
    const formData = new FormData()
    formData.append('file', file, file.name) // Include filename for better compatibility
    
    // The request interceptor will automatically remove Content-Type for FormData
    // Axios/browser will set multipart/form-data with boundary automatically
    const response: AxiosResponse<MessageResponse> = await this.api.post('/profile/profile-picture', formData, {
      timeout: 30000, // Increase timeout for file uploads
    })
    return response.data
  }

  async deleteProfilePicture(): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.delete('/profile/profile-picture', {
      timeout: 30000 // Increase timeout to 30 seconds for file operations
    })
    return response.data
  }

  // Notification endpoints
  async getNotifications(unreadOnly = false, limit = 50): Promise<NotificationListResponse> {
    // Ensure limit is a number
    const limitNum = this.ensureInt(limit, 50)
    const response: AxiosResponse<NotificationListResponse> = await this.api.get('/notifications/', {
      params: { unread_only: unreadOnly, limit: limitNum }
    })
    return response.data
  }

  async getUnreadNotificationCount(): Promise<number> {
    const response: AxiosResponse<{ unread_count: number }> = await this.api.get('/notifications/unread-count')
    return response.data.unread_count
  }

  async markNotificationAsRead(notificationId: number): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.put(`/notifications/${notificationId}/read`)
    return response.data
  }

  async markAllNotificationsAsRead(): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.put('/notifications/mark-all-read')
    return response.data
  }

  // School endpoints
  async getSchools(page = 1, size = 10, search = '', is_active: boolean | null = null): Promise<SchoolListResponse> {
    // Ensure page and size are numbers
    const pageNum = this.ensureInt(page, 1)
    const sizeNum = this.ensureInt(size, 10)
    const params: any = { page: pageNum, size: sizeNum }
    
    if (search) params.search = search
    if (is_active !== null) params.is_active = is_active
    
    const response: AxiosResponse<SchoolListResponse> = await this.api.get('/schools/', { params })
    return response.data
  }

  async getSchool(schoolId: number): Promise<School> {
    const response: AxiosResponse<School> = await this.api.get(`/schools/${schoolId}`)
    return response.data
  }

  async createSchool(schoolData: SchoolCreate): Promise<School> {
    const response: AxiosResponse<School> = await this.api.post('/schools/', schoolData)
    return response.data
  }

  async updateSchool(schoolId: number, schoolData: SchoolUpdate): Promise<School> {
    const response: AxiosResponse<School> = await this.api.put(`/schools/${schoolId}`, schoolData)
    return response.data
  }

  async deleteSchool(schoolId: number): Promise<MessageResponse> {
    const response: AxiosResponse<MessageResponse> = await this.api.delete(`/schools/${schoolId}`)
    return response.data
  }
}

export const apiService = new ApiService()
