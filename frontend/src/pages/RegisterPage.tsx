import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { apiService } from '@/services/api'
import { RegistrationPayload } from '@/types'

const registerSchema = z
  .object({
    role: z.enum(['Admin', 'Teacher']),
    firstName: z.string().max(50).optional(),
    lastName: z.string().max(50).optional(),
    phone: z.string().max(20).optional(),
    email: z.string().email('Please enter a valid email address'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    password: z.string().min(8, 'Password must be at least 8 characters long'),
    confirmPassword: z.string(),
    schoolName: z.string().optional(),
    schoolCode: z.string().optional(),
    schoolAddress: z.string().optional(),
    schoolPhone: z.string().optional(),
    schoolEmail: z.string().email('Please enter a valid school email').optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
  .superRefine((data, ctx) => {
    if (data.role === 'Admin') {
      if (!data.schoolName?.trim()) {
        ctx.addIssue({
          path: ['schoolName'],
          code: z.ZodIssueCode.custom,
          message: 'School name is required for school admins',
        })
      }
      if (!data.schoolCode?.trim()) {
        ctx.addIssue({
          path: ['schoolCode'],
          code: z.ZodIssueCode.custom,
          message: 'School code is required for school admins',
        })
      }
    } else if (data.role === 'Teacher') {
      if (!data.schoolCode?.trim()) {
        ctx.addIssue({
          path: ['schoolCode'],
          code: z.ZodIssueCode.custom,
          message: 'School code is required for teachers',
        })
      }
    }
  })

type RegisterFormValues = z.infer<typeof registerSchema>

export function RegisterPage() {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'Teacher',
    },
  })

  const selectedRole = watch('role')

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      setIsSubmitting(true)
      const payload: RegistrationPayload = {
        email: values.email.trim(),
        username: values.username.trim(),
        password: values.password,
        role: values.role,
        first_name: values.firstName?.trim() || undefined,
        last_name: values.lastName?.trim() || undefined,
        phone: values.phone?.trim() || undefined,
      }

      if (values.role === 'Admin') {
        payload.school_name = values.schoolName?.trim()
        payload.school_code = values.schoolCode?.trim().toUpperCase()
        payload.school_address = values.schoolAddress?.trim()
        payload.school_phone = values.schoolPhone?.trim()
        payload.school_email = values.schoolEmail?.trim()
      } else {
        payload.school_code = values.schoolCode?.trim().toUpperCase()
      }

      const response = await apiService.registerUser(payload)
      toast.success(response.message || 'Registration submitted for approval.')
      navigate('/login')
    } catch (error: any) {
      const message =
        error?.response?.data?.detail ||
        error?.message ||
        'Unable to submit registration. Please try again.'
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #6d83f2 0%, #7b5ce7 35%, #f472b6 70%, #facc15 100%)',
        backgroundSize: '300% 300%',
        animation: 'gradient 18s ease infinite',
      }}
    >
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-black/10 backdrop-blur-[100px]" />
      </div>

      <style>
        {`
          @keyframes gradient {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
        `}
      </style>

      <div className="max-w-3xl w-full space-y-8 bg-white/95 backdrop-blur-xl p-8 rounded-2xl shadow-2xl relative z-10 border border-white/30">
        <div className="text-center space-y-3">
          <p className="text-sm uppercase tracking-[0.4em] text-purple-500 font-semibold">
            Join SafeText Guardian
          </p>
          <h1 className="text-4xl font-extrabold text-slate-900">Create Your Account</h1>
          <p className="text-slate-600">
            School admins can request a new school. Teachers can join an existing school using its
            unique code.
          </p>
        </div>

        <form className="space-y-8" onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Register as</label>
              <select
                {...register('role')}
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/80"
              >
                <option value="Teacher">Teacher</option>
                <option value="Admin">School Admin</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">First name</label>
                <input
                  {...register('firstName')}
                  type="text"
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/80"
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Last name</label>
                <input
                  {...register('lastName')}
                  type="text"
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/80"
                  placeholder="Optional"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                {...register('email')}
                type="email"
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/80"
                placeholder="you@example.com"
              />
              {errors.email && <p className="text-sm text-red-500 mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
              <input
                {...register('phone')}
                type="tel"
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/80"
                placeholder="Optional"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
              <input
                {...register('username')}
                type="text"
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/80"
                placeholder="your-username"
              />
              {errors.username && (
                <p className="text-sm text-red-500 mt-1">{errors.username.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">School code</label>
              <input
                {...register('schoolCode')}
                type="text"
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/80 uppercase tracking-wide"
                placeholder={
                  selectedRole === 'Admin'
                    ? 'Choose a unique code (e.g., LHS001)'
                    : 'Enter existing school code'
                }
              />
              {errors.schoolCode && (
                <p className="text-sm text-red-500 mt-1">{errors.schoolCode.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                {...register('password')}
                type="password"
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/80"
                placeholder="••••••••"
              />
              {errors.password && (
                <p className="text-sm text-red-500 mt-1">{errors.password.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Confirm password
              </label>
              <input
                {...register('confirmPassword')}
                type="password"
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/80"
                placeholder="••••••••"
              />
              {errors.confirmPassword && (
                <p className="text-sm text-red-500 mt-1">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          {selectedRole === 'Admin' && (
            <div className="border border-purple-100 rounded-2xl p-6 bg-purple-50/50 space-y-6">
              <h3 className="text-lg font-semibold text-purple-700">School Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    School name
                  </label>
                  <input
                    {...register('schoolName')}
                    type="text"
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/90"
                    placeholder="Example Middle School"
                  />
                  {errors.schoolName && (
                    <p className="text-sm text-red-500 mt-1">{errors.schoolName.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    School contact email
                  </label>
                  <input
                    {...register('schoolEmail')}
                    type="email"
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/90"
                    placeholder="Optional"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    School phone
                  </label>
                  <input
                    {...register('schoolPhone')}
                    type="tel"
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/90"
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    School address
                  </label>
                  <input
                    {...register('schoolAddress')}
                    type="text"
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/90"
                    placeholder="Optional"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 hover:from-purple-700 hover:via-pink-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Submitting...' : 'Submit registration'}
            </button>
            <p className="text-sm text-center text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-purple-600 hover:text-purple-500">
                Back to login
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}

