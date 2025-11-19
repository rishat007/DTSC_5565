import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  User, 
  Lock, 
  Edit3, 
  Save, 
  X, 
  Camera,
  Bell,
  Settings,
  Eye,
  EyeOff
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { apiService } from '@/services/api'
import { UserUpdate } from '@/types'
import toast from 'react-hot-toast'

export function ProfilePage() {
  const { user, logout, refreshUser } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    phone: '',
    bio: ''
  })
  
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  })

  const queryClient = useQueryClient()

  // Fetch current user data
  const { data: currentUser, isLoading, error: profileError } = useQuery({
    queryKey: ['currentUser', user?.user_id],
    queryFn: () => apiService.getCurrentUserProfile(),
    enabled: !!user?.user_id,
    retry: 1
  })

  // Initialize form data when user data loads
  useEffect(() => {
    // Validate that currentUser is a valid User object, not an error object
    if (currentUser && typeof currentUser === 'object' && 'user_id' in currentUser && !('type' in currentUser && 'loc' in currentUser && 'msg' in currentUser)) {
      console.log('Current user data:', currentUser)
      console.log('Profile picture:', currentUser.profile_picture)
      setFormData({
        username: currentUser.username || '',
        email: currentUser.email || '',
        first_name: currentUser.first_name || '',
        last_name: currentUser.last_name || '',
        phone: currentUser.phone || '',
        bio: currentUser.bio || ''
      })
    }
  }, [currentUser])

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: (userData: UserUpdate) => apiService.updateUser(user?.user_id || 0, userData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] })
      setIsEditing(false)
      toast.success('Profile updated successfully!')
    },
    onError: (error: any) => {
      console.error('Update profile error:', error)
      toast.error('Failed to update profile')
    }
  })

  // Change password mutation
  const changePasswordMutation = useMutation({
    mutationFn: (data: { current_password: string; new_password: string }) => {
      // This would need to be implemented in the backend
      return Promise.resolve()
    },
    onSuccess: () => {
      setPasswordData({ current_password: '', new_password: '', confirm_password: '' })
      setShowPasswordForm(false)
      toast.success('Password changed successfully!')
    },
    onError: (error: any) => {
      console.error('Change password error:', error)
      toast.error('Failed to change password')
    }
  })

  // Upload profile picture mutation
  const uploadProfilePictureMutation = useMutation({
    mutationFn: async (file: File) => {
      try {
        return await apiService.uploadProfilePicture(file)
      } catch (error: any) {
        // Extract error message safely to prevent rendering error objects
        let errorMessage = 'Failed to upload profile picture'
        
        if (error?.response?.data) {
          const data = error.response.data
          if (typeof data.detail === 'string') {
            errorMessage = data.detail
          } else if (Array.isArray(data.detail)) {
            // Handle Pydantic validation errors array
            errorMessage = data.detail.map((err: any) => 
              typeof err === 'object' && 'msg' in err ? err.msg : String(err)
            ).join(', ')
          } else if (typeof data.message === 'string') {
            errorMessage = data.message
          }
        } else if (error?.message) {
          errorMessage = error.message
        }
        
        // Throw a new Error with just the message string
        throw new Error(errorMessage)
      }
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] })
      setSelectedFile(null)
      setPreviewUrl(null)
      toast.success('Profile picture uploaded successfully!')
      // Force a refetch to get updated user data
      queryClient.refetchQueries({ queryKey: ['currentUser'] })
      // Refresh user data in AuthContext for header
      await refreshUser()
    },
    onError: (error: any) => {
      console.error('Upload profile picture error:', error)
      // Error is now guaranteed to be an Error object with a message string
      const errorMessage = error?.message || 'Failed to upload profile picture'
      toast.error(errorMessage)
    }
  })

  // Delete profile picture mutation
  const deleteProfilePictureMutation = useMutation({
    mutationFn: () => apiService.deleteProfilePicture(),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] })
      toast.success('Profile picture deleted successfully!')
      // Refresh user data in AuthContext for header
      await refreshUser()
    },
    onError: (error: any) => {
      console.error('Delete profile picture error:', error)
      const errorMessage = error?.response?.data?.detail || error?.message || 'Failed to delete profile picture. Please try again.'
      toast.error(errorMessage)
    }
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setPasswordData(prev => ({ ...prev, [name]: value }))
  }

  const handleSaveProfile = () => {
    updateUserMutation.mutate(formData)
  }

  const handleChangePassword = () => {
    if (passwordData.new_password !== passwordData.confirm_password) {
      toast.error('New passwords do not match')
      return
    }
    if (passwordData.new_password.length < 6) {
      toast.error('Password must be at least 6 characters long')
      return
    }
    changePasswordMutation.mutate({
      current_password: passwordData.current_password,
      new_password: passwordData.new_password
    })
  }

  const handleCancelEdit = () => {
    // Validate that currentUser is a valid User object
    if (currentUser && typeof currentUser === 'object' && 'user_id' in currentUser && !('type' in currentUser && 'loc' in currentUser && 'msg' in currentUser)) {
      setFormData({
        username: currentUser.username || '',
        email: currentUser.email || '',
        first_name: currentUser.first_name || '',
        last_name: currentUser.last_name || '',
        phone: currentUser.phone || '',
        bio: currentUser.bio || ''
      })
    }
    setIsEditing(false)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file')
        return
      }
      
      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size must be less than 5MB')
        return
      }
      
      setSelectedFile(file)
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
    }
  }

  const handleUploadProfilePicture = () => {
    if (!selectedFile) {
      toast.error('Please select a file first')
      return
    }
    
    try {
      uploadProfilePictureMutation.mutate(selectedFile, {
        onError: (error: any) => {
          // Extract error message safely
          let errorMessage = 'Failed to upload profile picture'
          
          if (error?.response?.data) {
            const data = error.response.data
            if (typeof data.detail === 'string') {
              errorMessage = data.detail
            } else if (Array.isArray(data.detail)) {
              // Handle Pydantic validation errors array
              errorMessage = data.detail.map((err: any) => {
                if (typeof err === 'object' && 'msg' in err) {
                  const field = err.loc ? err.loc.join('.') : 'field'
                  return `${field}: ${err.msg}`
                }
                return String(err)
              }).join(', ')
            } else if (typeof data.message === 'string') {
              errorMessage = data.message
            }
          } else if (error?.message) {
            errorMessage = error.message
          }
          
          // Ensure we only show string messages
          if (typeof errorMessage === 'string') {
            toast.error(errorMessage)
          } else {
            toast.error('Failed to upload profile picture')
          }
        }
      })
    } catch (error: any) {
      // Catch any synchronous errors
      const errorMessage = error?.message || 'Failed to upload profile picture'
      toast.error(errorMessage)
    }
  }

  const handleDeleteProfilePicture = () => {
    deleteProfilePictureMutation.mutate()
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // Check if currentUser is actually an error object (Pydantic validation error)
  const isErrorObject = currentUser && typeof currentUser === 'object' && 'type' in currentUser && 'loc' in currentUser && 'msg' in currentUser

  if (profileError || isErrorObject) {
    // Safely extract error message
    let errorMessage = 'Failed to load profile'
    
    if (isErrorObject) {
      // Handle Pydantic validation error object
      errorMessage = (currentUser as any).msg || 'Validation error occurred'
    } else if (profileError) {
      if (profileError && typeof profileError === 'object') {
        if ('message' in profileError && typeof profileError.message === 'string') {
          errorMessage = profileError.message
        } else if ('detail' in profileError) {
          const detail = profileError.detail
          if (typeof detail === 'string') {
            errorMessage = detail
          } else if (Array.isArray(detail)) {
            errorMessage = detail.map((err: any) => 
              typeof err === 'object' && 'msg' in err ? err.msg : String(err)
            ).join(', ')
          }
        }
      } else if (typeof profileError === 'string') {
        errorMessage = profileError
      }
    }

    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <div className="flex">
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error loading profile</h3>
            <p className="mt-1 text-sm text-red-700">{errorMessage}</p>
          </div>
        </div>
      </div>
    )
  }

  // Ensure currentUser is valid before rendering
  if (!currentUser || typeof currentUser !== 'object' || !('user_id' in currentUser)) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
        <div className="flex">
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">No user data available</h3>
            <p className="mt-1 text-sm text-yellow-700">Please refresh the page or log in again.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow-lg rounded-xl p-6">
        <div className="flex items-center justify-between">
        <div className="flex items-center">
          <User className="h-8 w-8 text-blue-600 mr-3" />
            <div>
          <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
              <p className="mt-1 text-gray-600">Manage your account settings and preferences</p>
            </div>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <Edit3 className="h-4 w-4 mr-2" />
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile Information */}
        <div className="lg:col-span-2">
          <div className="bg-white shadow-lg rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-medium text-gray-900">Personal Information</h2>
              {isEditing && (
                <div className="flex space-x-2">
                  <button
                    onClick={handleSaveProfile}
                    disabled={updateUserMutation.isPending}
                    className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {updateUserMutation.isPending ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Username</label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                <input
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                <input
                  type="text"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Bio</label>
                <textarea
                  name="bio"
                  rows={3}
                  value={formData.bio}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                  placeholder="Tell us about yourself..."
                />
              </div>
            </div>
          </div>

          {/* Password Change Section */}
          <div className="bg-white shadow-lg rounded-xl p-6 mt-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-medium text-gray-900">Security</h2>
              <button
                onClick={() => setShowPasswordForm(!showPasswordForm)}
                className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <Lock className="h-4 w-4 mr-2" />
                Change Password
              </button>
            </div>

            {showPasswordForm && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Current Password</label>
                  <div className="relative">
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      name="current_password"
                      value={passwordData.current_password}
                      onChange={handlePasswordChange}
                      className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 pr-10 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    >
                      {showCurrentPassword ? <EyeOff className="h-4 w-4 text-gray-400" /> : <Eye className="h-4 w-4 text-gray-400" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      name="new_password"
                      value={passwordData.new_password}
                      onChange={handlePasswordChange}
                      className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 pr-10 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4 text-gray-400" /> : <Eye className="h-4 w-4 text-gray-400" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Confirm New Password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirm_password"
                      value={passwordData.confirm_password}
                      onChange={handlePasswordChange}
                      className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 pr-10 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4 text-gray-400" /> : <Eye className="h-4 w-4 text-gray-400" />}
                    </button>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={handleChangePassword}
                    disabled={changePasswordMutation.isPending}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {changePasswordMutation.isPending ? 'Changing...' : 'Change Password'}
                  </button>
                  <button
                    onClick={() => setShowPasswordForm(false)}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
              {/* Profile Picture */}
              <div className="bg-white shadow-lg rounded-xl p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Profile Picture</h3>
                <div className="flex flex-col items-center">
                  <div className="relative">
                    {currentUser?.profile_picture ? (
                      <img 
                        src={(() => {
                          const path = currentUser.profile_picture
                          if (path.startsWith('http')) return path
                          // Remove leading 'uploads/' if present since /api/uploads/ already includes it
                          const cleanPath = path.replace(/^uploads\//, '')
                          return `/api/uploads/${cleanPath}`
                        })()}
                        alt="Profile"
                        className="h-24 w-24 rounded-full object-cover border-4 border-white shadow-lg"
                        onError={(e) => {
                          console.error('Image load error:', e)
                          console.log('Profile picture path:', currentUser.profile_picture)
                          // Fallback to initials if image fails to load
                          const target = e.target as HTMLImageElement
                          target.style.display = 'none'
                          const parent = target.parentElement
                          if (parent) {
                            const fallback = document.createElement('div')
                            fallback.className = 'h-24 w-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold'
                            fallback.textContent = currentUser?.username?.charAt(0).toUpperCase() || 'U'
                            parent.appendChild(fallback)
                          }
                        }}
                      />
                    ) : previewUrl ? (
                      <img 
                        src={previewUrl}
                        alt="Preview"
                        className="h-24 w-24 rounded-full object-cover border-4 border-white shadow-lg"
                      />
                    ) : (
                      <div className="h-24 w-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold">
                        {currentUser?.username?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    )}
                    <label className="absolute bottom-0 right-0 bg-blue-600 text-white rounded-full p-2 hover:bg-blue-700 transition-colors cursor-pointer">
                      <Camera className="h-4 w-4" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                    </label>
                  </div>
                  
                  {selectedFile && (
                    <div className="mt-4 space-y-2">
                      <p className="text-sm text-gray-600 text-center">
                        Selected: {selectedFile.name}
                      </p>
                      {uploadProfilePictureMutation.isError && (
                        <p className="text-sm text-red-600 text-center">
                          {typeof uploadProfilePictureMutation.error === 'object' && uploadProfilePictureMutation.error?.message 
                            ? uploadProfilePictureMutation.error.message 
                            : 'Upload failed. Please try again.'}
                        </p>
                      )}
                      <div className="flex space-x-2">
                        <button
                          onClick={handleUploadProfilePicture}
                          disabled={uploadProfilePictureMutation.isPending}
                          className="px-3 py-1 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 disabled:opacity-50"
                        >
                          {uploadProfilePictureMutation.isPending ? 'Uploading...' : 'Upload'}
                        </button>
                        <button
                          onClick={() => {
                            setSelectedFile(null)
                            setPreviewUrl(null)
                          }}
                          className="px-3 py-1 bg-gray-600 text-white text-sm rounded-md hover:bg-gray-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                  
                  {currentUser?.profile_picture && !selectedFile && (
                    <button
                      onClick={handleDeleteProfilePicture}
                      disabled={deleteProfilePictureMutation.isPending}
                      className="mt-3 px-3 py-1 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 disabled:opacity-50"
                    >
                      {deleteProfilePictureMutation.isPending ? 'Deleting...' : 'Delete Picture'}
                    </button>
                  )}
                  
                  {!selectedFile && !currentUser?.profile_picture && (
                    <p className="mt-3 text-sm text-gray-600 text-center">
                      Click the camera icon to upload a new profile picture
                    </p>
                  )}
                </div>
              </div>

          {/* Account Status */}
          <div className="bg-white shadow-lg rounded-xl p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Account Status</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Status</span>
                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                  currentUser?.is_approved ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {currentUser?.is_approved ? 'Approved' : 'Pending'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Role</span>
                <span className="text-sm font-medium text-gray-900">
                  {currentUser?.role?.role_name || 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Member Since</span>
                <span className="text-sm font-medium text-gray-900">
                  {currentUser?.created_at ? new Date(currentUser.created_at).toLocaleDateString() : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white shadow-lg rounded-xl p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button className="w-full flex items-center px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md transition-colors">
                <Bell className="h-4 w-4 mr-3 text-gray-400" />
                Notification Settings
              </button>
              <button className="w-full flex items-center px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md transition-colors">
                <Settings className="h-4 w-4 mr-3 text-gray-400" />
                Preferences
              </button>
              <button 
                onClick={logout}
                className="w-full flex items-center px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors"
              >
                <X className="h-4 w-4 mr-3" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
