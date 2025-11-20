// User Types
export interface User {
  user_id: number
  email: string
  username: string
  role_id: number
  is_approved: boolean
  created_by?: number
  profile_picture?: string
  first_name?: string
  last_name?: string
  phone?: string
  bio?: string
  school_id?: number
  created_at: string
  updated_at: string
  role?: {
    role_id: number
    role_name: string
  }
  school?: {
    school_id: number
    school_name: string
    school_code: string
  }
}

export interface UserCreate {
  email: string
  username: string
  password: string
  role_id: number
  school_id?: number
  first_name?: string
  last_name?: string
  phone?: string
}

export interface UserUpdate {
  email?: string
  username?: string
  role_id?: number
  profile_picture?: string
  first_name?: string
  last_name?: string
  phone?: string
  bio?: string
}

export interface RegistrationPayload {
  email: string
  username: string
  password: string
  role: 'Admin' | 'Teacher'
  school_name?: string
  school_code?: string
  school_address?: string
  school_phone?: string
  school_email?: string
  first_name?: string
  last_name?: string
  phone?: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  access_token: string
  token_type: string
  user: User
}

// Role Types
export interface Role {
  role_id: number
  role_name: string
  description?: string
}

// Class Types
export interface Class {
  class_id: number
  class_name: string
  class_code: string
  description?: string
  subject?: string
  grade_level?: string
  is_active: boolean
  created_by: number
  created_at: string
  updated_at: string
  creator?: User
  class_teachers?: ClassTeacher[]
  class_students?: ClassStudent[]
  toxic_texts?: ToxicText[]
}

export interface ClassCreate {
  class_name: string
  class_code: string
  description?: string
  subject?: string
  grade_level?: string
  teacher_ids?: number[]
  student_ids?: number[]
}

export interface ClassUpdate {
  class_name?: string
  class_code?: string
  description?: string
  subject?: string
  grade_level?: string
  is_active?: boolean
}

export interface ClassTeacher {
  class_id: number
  teacher_id: number
  assigned_at: string
  teacher?: User
}

export interface ClassStudent {
  class_id: number
  student_id: number
  enrolled_at: string
  student?: User
}

// Student Types
export interface Student {
  student_id: number
  grade_level?: string
  parent_id?: number
  teacher_id?: number
  class_id?: number
  additional_info?: Record<string, any>
  user?: User
  class_obj?: Class
}

export interface StudentCreate {
  student_id: number
  grade_level?: string
  parent_id?: number
  teacher_id?: number
  class_id?: number
  additional_info?: Record<string, any>
}

export interface StudentCreateComplete {
  email: string
  username: string
  password: string
  grade_level?: string
  parent_id?: number
  teacher_id?: number
  class_id?: number
  additional_info?: Record<string, any>
}

// Toxic Text Types
export interface ToxicText {
  toxic_id: number
  student_id: number
  class_id: number
  toxic_data: Record<string, any>
  severity_level?: 'low' | 'medium' | 'high' | 'critical'
  detected_at: string
  is_resolved: boolean
  resolved_at?: string
  resolved_by?: number
  notes?: string
  student?: User
  class_obj?: Class
  resolver?: User
}

export interface ToxicTextCreate {
  student_id: number
  class_id: number
  toxic_data: Record<string, any>
  severity_level?: 'low' | 'medium' | 'high' | 'critical'
}

export interface ToxicTextUpdate {
  severity_level?: 'low' | 'medium' | 'high' | 'critical'
  is_resolved?: boolean
  notes?: string
}

export interface ToxicTextBrowserSubmission {
  student_id: number
  class_id: number
  toxic_data: {
    text: string
    url?: string
    timestamp?: string
    context?: string
    detected_by?: string
    confidence_score?: number
    detection_method?: string
    [key: string]: any
  }
  severity_level?: 'low' | 'medium' | 'high' | 'critical'
}

// Approval Types
export interface ApprovalRequest {
  request_id: number
  request_type: 'create' | 'edit' | 'delete'
  target_user_id: number
  requested_by: number
  requested_at: string
  reviewed_by?: number
  reviewed_at?: string
  status: 'pending' | 'approved' | 'rejected'
  details?: Record<string, any>
  requester?: User
  reviewer?: User
  target_user?: User
}

export interface ApprovalUpdate {
  status: 'approved' | 'rejected'
  details?: Record<string, any>
}

// Statistics Types
export interface UserStatistics {
  total_users: number
  approved_users: number
  pending_approvals: number
  role_distribution: Record<string, number>
}

export interface ToxicTextStatistics {
  total_toxic_texts: number
  resolved_count: number
  unresolved_count: number
  severity_breakdown: Record<string, number>
  recent_detections: number
  average_resolution_time?: number
}

export interface ClassStatistics {
  total_classes: number
  active_classes: number
  subject_distribution: Record<string, number>
  grade_distribution: Record<string, number>
}

// API Response Types
export interface ApiResponse<T> {
  data: T
  message?: string
  success: boolean
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  size: number
  pages: number
}

export interface MessageResponse {
  message: string
  success: boolean
}

// Navigation Types
export interface NavItem {
  name: string
  href: string
  icon: string
  roles?: string[]
}

// Form Types
export interface FormError {
  field: string
  message: string
}

export interface SelectOption {
  value: string | number
  label: string
}

// Notification Types
export interface Notification {
  notification_id: number
  user_id: number
  title: string
  message: string
  type: 'approval' | 'toxic_text' | 'system' | 'user'
  related_id?: number
  is_read: boolean
  created_at: string
  read_at?: string
}

export interface NotificationListResponse {
  notifications: Notification[]
  unread_count: number
  total_count: number
}

// School Types
export interface School {
  school_id: number
  school_name: string
  school_code: string
  address?: string
  phone?: string
  email?: string
  is_active: boolean
  created_by: number
  created_at: string
  updated_at: string
}

export interface SchoolCreate {
  school_name: string
  school_code: string
  address?: string
  phone?: string
  email?: string
}

export interface SchoolUpdate {
  school_name?: string
  address?: string
  phone?: string
  email?: string
  is_active?: boolean
}

export interface SchoolListResponse {
  schools: School[]
  total: number
  page: number
  size: number
  pages: number
}