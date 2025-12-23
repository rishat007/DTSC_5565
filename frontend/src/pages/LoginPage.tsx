import { useState, useEffect, useRef } from 'react'
import { Navigate, useLocation, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ShieldAlert, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { LoginRequest } from '@/types'
import toast from 'react-hot-toast'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

type LoginFormData = z.infer<typeof loginSchema>

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [eyePosition, setEyePosition] = useState({ x: 0, y: 0 })
  const [isTyping, setIsTyping] = useState(false)
  const [activeField, setActiveField] = useState<'email' | 'password' | null>(null)
  const [mouthState, setMouthState] = useState<'happy' | 'neutral' | 'sad'>('neutral')
  const characterRef = useRef<HTMLDivElement>(null)
  const emailInputRef = useRef<HTMLInputElement | null>(null)
  const passwordInputRef = useRef<HTMLInputElement | null>(null)
  const { login, isAuthenticated, isLoading } = useAuth()
  const location = useLocation()
  
  const from = location.state?.from?.pathname || '/dashboard'

  // Calculate cursor position in input field - more accurate method
  const getCursorPosition = (input: HTMLInputElement) => {
    if (!input) return null
    
    try {
      const rect = input.getBoundingClientRect()
      const style = getComputedStyle(input)
      
      // Get padding values
      const paddingLeft = parseInt(style.paddingLeft) || 0
      
      // Create a temporary div to measure text
      const measureDiv = document.createElement('div')
      measureDiv.style.position = 'absolute'
      measureDiv.style.visibility = 'hidden'
      measureDiv.style.height = 'auto'
      measureDiv.style.width = 'auto'
      measureDiv.style.whiteSpace = 'pre'
      measureDiv.style.font = style.font
      measureDiv.style.fontSize = style.fontSize
      measureDiv.style.fontFamily = style.fontFamily
      measureDiv.style.fontWeight = style.fontWeight
      measureDiv.style.letterSpacing = style.letterSpacing
      measureDiv.style.textTransform = style.textTransform
      measureDiv.style.padding = '0'
      measureDiv.style.margin = '0'
      measureDiv.style.border = 'none'
      
      // Get text up to cursor position
      const selectionStart = input.selectionStart || input.value.length
      const textBeforeCursor = input.value.substring(0, selectionStart)
      measureDiv.textContent = textBeforeCursor || 'M' // Use 'M' as placeholder if empty
      
      document.body.appendChild(measureDiv)
      const textWidth = measureDiv.offsetWidth
      document.body.removeChild(measureDiv)
      
      // Calculate cursor position
      const cursorX = rect.left + paddingLeft + textWidth
      const cursorY = rect.top + rect.height / 2
      
      return { x: cursorX, y: cursorY }
    } catch (e) {
      // Fallback to input center
      const rect = input.getBoundingClientRect()
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    }
  }

  // Track mouse movement and input cursor for eye tracking - improved real-time tracking
  useEffect(() => {
    const updateEyePosition = () => {
      if (!characterRef.current) return
      
      const rect = characterRef.current.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      
      let targetX = mousePosition.x
      let targetY = mousePosition.y
      
      // If typing in email field, track the cursor position
      if (activeField === 'email' && emailInputRef.current) {
        const cursorPos = getCursorPosition(emailInputRef.current)
        if (cursorPos) {
          targetX = cursorPos.x
          targetY = cursorPos.y
        }
      }
      // If typing in password field and password is visible, track cursor
      else if (activeField === 'password' && passwordInputRef.current && showPassword) {
        const cursorPos = getCursorPosition(passwordInputRef.current)
        if (cursorPos) {
          targetX = cursorPos.x
          targetY = cursorPos.y
        }
      }
      
      // Calculate eye movement - smoother and more responsive
      const maxEyeMove = 12
      const deltaX = (targetX - centerX) / 25
      const deltaY = (targetY - centerY) / 25
      
      setEyePosition({
        x: Math.max(-maxEyeMove, Math.min(maxEyeMove, deltaX)),
        y: Math.max(-maxEyeMove, Math.min(maxEyeMove, deltaY))
      })

      // Update mouth mood based on vertical cursor position relative to character
      const verticalOffset = targetY - centerY
      let mood: 'happy' | 'neutral' | 'sad' = 'neutral'
      if (verticalOffset < -20) {
        mood = 'happy'   // cursor above character → happy/open mouth
      } else if (verticalOffset > 20) {
        mood = 'sad'     // cursor below character → sad/closed mouth
      }
      setMouthState(mood)
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (activeField === null) {
        setMousePosition({ x: e.clientX, y: e.clientY })
        updateEyePosition()
      }
    }

    // Track all input events for real-time cursor tracking
    const handleInput = (e: Event) => {
      const target = e.target as HTMLInputElement
      if (target === emailInputRef.current || target === passwordInputRef.current) {
        // Use requestAnimationFrame for smooth updates
        requestAnimationFrame(() => {
          updateEyePosition()
        })
      }
    }

    // Track key events for immediate response
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLInputElement
      if (target === emailInputRef.current || target === passwordInputRef.current) {
        requestAnimationFrame(() => {
          updateEyePosition()
        })
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      const target = e.target as HTMLInputElement
      if (target === emailInputRef.current || target === passwordInputRef.current) {
        requestAnimationFrame(() => {
          updateEyePosition()
        })
      }
    }

    // Track cursor movement with mouse
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLInputElement
      if (target === emailInputRef.current || target === passwordInputRef.current) {
        requestAnimationFrame(() => {
          updateEyePosition()
        })
      }
    }

    window.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('input', handleInput, true)
    document.addEventListener('keydown', handleKeyDown, true)
    document.addEventListener('keyup', handleKeyUp, true)
    document.addEventListener('click', handleClick, true)
    
    // Update more frequently for smooth eye movement
    const interval = setInterval(updateEyePosition, 16) // ~60fps

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('input', handleInput, true)
      document.removeEventListener('keydown', handleKeyDown, true)
      document.removeEventListener('keyup', handleKeyUp, true)
      document.removeEventListener('click', handleClick, true)
      clearInterval(interval)
    }
  }, [mousePosition, activeField, showPassword])

  // Track focus on input fields
  useEffect(() => {
    const emailInput = document.querySelector('input[type="email"]') as HTMLInputElement
    
    if (emailInput) {
      emailInputRef.current = emailInput
      const handleEmailFocus = () => {
        setActiveField('email')
        setIsTyping(false)
      }
      const handleEmailBlur = () => {
        if (activeField === 'email') setActiveField(null)
      }
      emailInput.addEventListener('focus', handleEmailFocus)
      emailInput.addEventListener('blur', handleEmailBlur)
      
      return () => {
        emailInput.removeEventListener('focus', handleEmailFocus)
        emailInput.removeEventListener('blur', handleEmailBlur)
      }
    }
  }, [activeField])

  // Track typing in password field
  useEffect(() => {
    const passwordInput = document.querySelector('input[type="password"], input[type="text"][placeholder="Password"]') as HTMLInputElement
    if (!passwordInput) return

    passwordInputRef.current = passwordInput

    const handleFocus = () => {
      setActiveField('password')
      setIsTyping(true)
    }
    const handleBlur = () => {
      if (activeField === 'password') setActiveField(null)
      setIsTyping(false)
    }

    passwordInput.addEventListener('focus', handleFocus)
    passwordInput.addEventListener('blur', handleBlur)

    return () => {
      passwordInput.removeEventListener('focus', handleFocus)
      passwordInput.removeEventListener('blur', handleBlur)
    }
  }, [showPassword, activeField])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(data as LoginRequest)
      toast.success('Login successful!')
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Login failed')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-500 via-pink-500 to-red-500">
        <div className="animate-spin rounded-full h-32 w-32 border-4 border-white border-t-transparent"></div>
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to={from} replace />
  }

  return (
    <div 
      className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 25%, #f093fb 50%, #4facfe 75%, #00f2fe 100%)',
        backgroundSize: '400% 400%',
        animation: 'gradient 15s ease infinite'
      }}
    >
      {/* Animated background circles */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-blue-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      <style>{`
        @keyframes gradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        @keyframes peek {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-5px) scale(1.1); }
        }
        @keyframes hide-eyes {
          0% { 
            transform: translateX(0) translateY(-20px) scale(0.5) rotate(0deg);
            opacity: 0;
          }
          30% {
            transform: translateX(0) translateY(-5px) scale(0.9) rotate(0deg);
            opacity: 0.7;
          }
          60% {
            transform: translateX(0) translateY(2px) scale(1.05) rotate(0deg);
            opacity: 1;
          }
          100% { 
            transform: translateX(0) translateY(0px) scale(1) rotate(0deg);
            opacity: 1;
          }
        }
        .animate-hide-eyes {
          animation: hide-eyes 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        @keyframes peek-eyes {
          0% { 
            transform: scale(0) rotate(180deg);
            opacity: 0;
          }
          50% { 
            transform: scale(1.2) rotate(0deg);
            opacity: 1;
          }
          100% { 
            transform: scale(1) rotate(0deg);
            opacity: 1;
          }
        }
        .animate-peek-eyes {
          animation: peek-eyes 0.5s ease-out forwards;
        }
      `}</style>

      <div className="max-w-md w-full space-y-8 bg-white/95 backdrop-blur-lg p-8 rounded-2xl shadow-[0_25px_70px_rgba(15,23,42,0.25)] relative z-10 border border-white/20 overflow-visible">
        {/* Animated Blob Character - Natural and simple, peeking over the card */}
        <div 
          ref={characterRef}
          className="absolute -top-16 left-1/2 w-32 h-32 z-20 transition-all duration-300 pointer-events-none"
          style={{
            transform: `translate(calc(-50% + ${(mousePosition.x - window.innerWidth / 2) / 60}px), ${(mousePosition.y - window.innerHeight / 2) / 80}px)`
          }}
        >
          <div className="relative w-full h-full">
            {/* Main Blob Body - More detailed and realistic */}
            <div 
              className="absolute top-2 left-1/2 transform -translate-x-1/2 w-32 h-32 rounded-full shadow-2xl"
              style={{
                background: 'radial-gradient(circle at 30% 30%, #fbbf24, #f59e0b 40%, #d97706 70%, #b45309)',
                border: '3px solid #92400e',
                boxShadow: 'inset 0 -10px 20px rgba(0,0,0,0.2), 0 8px 16px rgba(0,0,0,0.3), 0 0 0 2px rgba(251, 191, 36, 0.3)'
              }}
            >
              {/* Highlight/Shine on top */}
              <div 
                className="absolute top-2 left-1/4 w-16 h-16 rounded-full opacity-60"
                style={{
                  background: 'radial-gradient(circle, rgba(255,255,255,0.4), transparent 70%)',
                  filter: 'blur(8px)'
                }}
              ></div>
              
              {/* Shadow on bottom */}
              <div 
                className="absolute bottom-2 left-1/3 w-20 h-12 rounded-full opacity-40"
                style={{
                  background: 'radial-gradient(ellipse, rgba(0,0,0,0.3), transparent 80%)',
                  filter: 'blur(6px)'
                }}
              ></div>
              
              {/* Detailed texture spots - varied sizes and opacities */}
              <div className="absolute top-10 left-8 w-4 h-4 bg-amber-800/50 rounded-full blur-[1px]"></div>
              <div className="absolute top-14 right-10 w-2.5 h-2.5 bg-amber-900/60 rounded-full blur-[0.5px]"></div>
              <div className="absolute top-18 left-14 w-3 h-3 bg-amber-800/45 rounded-full blur-[1px]"></div>
              <div className="absolute top-22 right-12 w-2 h-2 bg-amber-900/55 rounded-full"></div>
              <div className="absolute top-26 left-10 w-2.5 h-2.5 bg-amber-800/50 rounded-full blur-[0.5px]"></div>
              <div className="absolute bottom-14 left-12 w-3 h-3 bg-amber-900/50 rounded-full blur-[1px]"></div>
              <div className="absolute bottom-10 right-8 w-2 h-2 bg-amber-800/55 rounded-full"></div>
              <div className="absolute top-12 left-20 w-1.5 h-1.5 bg-amber-900/60 rounded-full"></div>
              <div className="absolute bottom-16 right-14 w-2 h-2 bg-amber-800/50 rounded-full blur-[0.5px]"></div>
              
              {/* Subtle wrinkles/texture lines */}
              <div className="absolute top-16 left-1/2 transform -translate-x-1/2 w-20 h-1 bg-amber-800/20 rounded-full blur-[2px]"></div>
              <div className="absolute top-20 left-1/3 w-12 h-0.5 bg-amber-900/25 rounded-full blur-[1px]"></div>
            </div>
            
            {/* Top Appendages (Horns/Antennae) - More detailed and natural */}
            <div 
              className="absolute -top-2 left-7 w-4 h-8 rounded-full transform rotate-12 shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #d97706, #b45309, #92400e)',
                border: '2px solid #78350f',
                boxShadow: 'inset 0 -2px 4px rgba(0,0,0,0.3), 0 2px 4px rgba(0,0,0,0.2)'
              }}
            >
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-amber-400/40 rounded-full blur-[1px]"></div>
            </div>
            <div 
              className="absolute -top-1 left-13 w-3 h-7 rounded-full transform rotate-8 shadow-md"
              style={{
                background: 'linear-gradient(135deg, #d97706, #b45309)',
                border: '1.5px solid #78350f',
                boxShadow: 'inset 0 -2px 3px rgba(0,0,0,0.2)'
              }}
            ></div>
            <div 
              className="absolute -top-2 right-7 w-4 h-8 rounded-full transform -rotate-12 shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #d97706, #b45309, #92400e)',
                border: '2px solid #78350f',
                boxShadow: 'inset 0 -2px 4px rgba(0,0,0,0.3), 0 2px 4px rgba(0,0,0,0.2)'
              }}
            >
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-amber-400/40 rounded-full blur-[1px]"></div>
            </div>
            <div 
              className="absolute -top-1 right-13 w-3 h-7 rounded-full transform -rotate-8 shadow-md"
              style={{
                background: 'linear-gradient(135deg, #d97706, #b45309)',
                border: '1.5px solid #78350f',
                boxShadow: 'inset 0 -2px 3px rgba(0,0,0,0.2)'
              }}
            ></div>
            
            {/* Side Appendages (Arms/Hands) - More detailed and natural */}
            <div 
              className="absolute top-14 -left-3 w-6 h-10 rounded-full transform rotate-40 shadow-xl"
              style={{
                background: 'linear-gradient(135deg, #d97706, #b45309, #92400e)',
                border: '2px solid #78350f',
                boxShadow: 'inset 0 -3px 6px rgba(0,0,0,0.3), 0 3px 6px rgba(0,0,0,0.2)'
              }}
            >
              <div className="absolute top-1 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-amber-400/30 rounded-full blur-[1px]"></div>
            </div>
            <div 
              className="absolute top-18 -left-2 w-5 h-8 rounded-full transform rotate-25 shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #d97706, #b45309)',
                border: '1.5px solid #78350f',
                boxShadow: 'inset 0 -2px 4px rgba(0,0,0,0.25)'
              }}
            ></div>
            <div 
              className="absolute top-14 -right-3 w-6 h-10 rounded-full transform -rotate-40 shadow-xl"
              style={{
                background: 'linear-gradient(135deg, #d97706, #b45309, #92400e)',
                border: '2px solid #78350f',
                boxShadow: 'inset 0 -3px 6px rgba(0,0,0,0.3), 0 3px 6px rgba(0,0,0,0.2)'
              }}
            >
              <div className="absolute top-1 right-1/2 transform translate-x-1/2 w-3 h-3 bg-amber-400/30 rounded-full blur-[1px]"></div>
            </div>
            <div 
              className="absolute top-18 -right-2 w-5 h-8 rounded-full transform -rotate-25 shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #d97706, #b45309)',
                border: '1.5px solid #78350f',
                boxShadow: 'inset 0 -2px 4px rgba(0,0,0,0.25)'
              }}
            ></div>
            
            {/* Eyes Container - More detailed and realistic */}
            <div className="absolute top-12 left-1/2 transform -translate-x-1/2 flex gap-8 z-10">
              {/* Left Eye - More detailed and realistic */}
              <div className="relative w-14 h-14">
                {/* Eye socket shadow for depth */}
                <div 
                  className="absolute inset-0 rounded-full opacity-30"
                  style={{
                    background: 'radial-gradient(circle, rgba(146,64,14,0.4), transparent 70%)',
                    filter: 'blur(4px)',
                    transform: 'scale(1.1)'
                  }}
                ></div>
                
                {/* Large white eye - more realistic with better shading */}
                <div 
                  className={`absolute inset-0 bg-white rounded-full border-3 transition-all duration-200 ${!showPassword && isTyping ? 'opacity-0 scale-0' : 'opacity-100 scale-100'}`}
                  style={{
                    borderColor: '#92400e',
                    transform: `translate(${eyePosition.x * 0.3}px, ${eyePosition.y * 0.3}px) ${!showPassword && isTyping ? 'scale(0)' : 'scale(1)'}`,
                    boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.15), inset 0 -1px 3px rgba(255,255,255,0.3), 0 2px 8px rgba(0,0,0,0.2), 0 0 0 1px rgba(146,64,14,0.2)'
                  }}
                >
                  {/* Inner eye glow/iris hint */}
                  <div 
                    className="absolute inset-2 rounded-full opacity-20"
                    style={{
                      background: 'radial-gradient(circle, rgba(59,130,246,0.3), transparent 60%)'
                    }}
                  ></div>
                  
                  {/* Black pupil that follows typing cursor - smooth movement */}
                  <div 
                    className="absolute top-1/2 left-1/2 w-8 h-8 bg-black rounded-full transform -translate-x-1/2 -translate-y-1/2 transition-all duration-100 ease-out"
                    style={{
                      transform: `translate(calc(-50% + ${eyePosition.x * 0.8}px), calc(-50% + ${eyePosition.y * 0.8}px))`,
                      boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.1), 0 1px 3px rgba(0,0,0,0.5)'
                    }}
                  >
                    {/* Primary eye shine/reflection */}
                    <div 
                      className="absolute top-2 left-2.5 w-3 h-3 bg-white rounded-full"
                      style={{
                        opacity: 0.9,
                        boxShadow: '0 0 2px rgba(255,255,255,0.8)'
                      }}
                    ></div>
                    {/* Secondary smaller shine */}
                    <div className="absolute top-1 left-1 w-1 h-1 bg-white rounded-full opacity-70"></div>
                  </div>
                </div>
                
                {/* Left Hand covering eye - natural blob appendage */}
                {!showPassword && isTyping && (
                  <div 
                    className="absolute -left-6 -top-1 w-12 h-12 transition-all duration-400 animate-hide-eyes z-30"
                    style={{
                      transform: `translateX(${-eyePosition.x * 0.15}px) translateY(${-eyePosition.y * 0.15}px) rotate(-30deg)`
                    }}
                  >
                    {/* Simple hand shape - natural blob appendage */}
                    <div className="relative w-full h-full">
                      {/* Arm/Wrist */}
                      <div className="absolute top-5 left-1 w-4 h-7 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full transform rotate-10 border border-orange-700"></div>
                      {/* Palm - simple rounded blob */}
                      <div className="absolute top-2 left-1 w-9 h-10 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full shadow-lg border-2 border-orange-700"></div>
                      {/* Thumb */}
                      <div className="absolute top-1 left-0 w-4 h-6 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full transform rotate-15 border border-orange-700"></div>
                      {/* Fingers - simple rounded blobs */}
                      <div className="absolute top-0 right-2 w-2.5 h-5 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full border border-orange-700"></div>
                      <div className="absolute top-1 right-1 w-2.5 h-6 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full border border-orange-700"></div>
                      <div className="absolute top-2 right-0 w-2 h-5 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full border border-orange-700"></div>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Right Eye - More detailed and realistic */}
              <div className="relative w-14 h-14">
                {/* Eye socket shadow for depth */}
                <div 
                  className="absolute inset-0 rounded-full opacity-30"
                  style={{
                    background: 'radial-gradient(circle, rgba(146,64,14,0.4), transparent 70%)',
                    filter: 'blur(4px)',
                    transform: 'scale(1.1)'
                  }}
                ></div>
                
                {/* Large white eye - more realistic with better shading */}
                <div 
                  className={`absolute inset-0 bg-white rounded-full border-3 transition-all duration-200 ${!showPassword && isTyping ? 'opacity-0 scale-0' : 'opacity-100 scale-100'}`}
                  style={{
                    borderColor: '#92400e',
                    transform: `translate(${eyePosition.x * 0.3}px, ${eyePosition.y * 0.3}px) ${!showPassword && isTyping ? 'scale(0)' : 'scale(1)'}`,
                    boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.15), inset 0 -1px 3px rgba(255,255,255,0.3), 0 2px 8px rgba(0,0,0,0.2), 0 0 0 1px rgba(146,64,14,0.2)'
                  }}
                >
                  {/* Inner eye glow/iris hint */}
                  <div 
                    className="absolute inset-2 rounded-full opacity-20"
                    style={{
                      background: 'radial-gradient(circle, rgba(59,130,246,0.3), transparent 60%)'
                    }}
                  ></div>
                  
                  {/* Black pupil that follows typing cursor - smooth movement */}
                  <div 
                    className="absolute top-1/2 left-1/2 w-8 h-8 bg-black rounded-full transform -translate-x-1/2 -translate-y-1/2 transition-all duration-100 ease-out"
                    style={{
                      transform: `translate(calc(-50% + ${eyePosition.x * 0.8}px), calc(-50% + ${eyePosition.y * 0.8}px))`,
                      boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.1), 0 1px 3px rgba(0,0,0,0.5)'
                    }}
                  >
                    {/* Primary eye shine/reflection */}
                    <div 
                      className="absolute top-2 right-2.5 w-3 h-3 bg-white rounded-full"
                      style={{
                        opacity: 0.9,
                        boxShadow: '0 0 2px rgba(255,255,255,0.8)'
                      }}
                    ></div>
                    {/* Secondary smaller shine */}
                    <div className="absolute top-1 right-1 w-1 h-1 bg-white rounded-full opacity-70"></div>
                  </div>
                </div>
                
                {/* Right Hand covering eye - natural blob appendage */}
                {!showPassword && isTyping && (
                  <div 
                    className="absolute -right-6 -top-1 w-12 h-12 transition-all duration-400 animate-hide-eyes z-30"
                    style={{
                      transform: `translateX(${eyePosition.x * 0.15}px) translateY(${-eyePosition.y * 0.15}px) rotate(30deg)`
                    }}
                  >
                    {/* Simple hand shape - natural blob appendage */}
                    <div className="relative w-full h-full">
                      {/* Arm/Wrist */}
                      <div className="absolute top-5 right-1 w-4 h-7 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full transform -rotate-10 border border-orange-700"></div>
                      {/* Palm - simple rounded blob */}
                      <div className="absolute top-2 right-1 w-9 h-10 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full shadow-lg border-2 border-orange-700"></div>
                      {/* Thumb */}
                      <div className="absolute top-1 right-0 w-4 h-6 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full transform -rotate-15 border border-orange-700"></div>
                      {/* Fingers - simple rounded blobs */}
                      <div className="absolute top-0 left-2 w-2.5 h-5 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full border border-orange-700"></div>
                      <div className="absolute top-1 left-1 w-2.5 h-6 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full border border-orange-700"></div>
                      <div className="absolute top-2 left-0 w-2 h-5 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full border border-orange-700"></div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* Mouth - Simple and expressive */}
            <div className="absolute top-28 left-1/2 transform -translate-x-1/2 z-10">
              {/* Mouth shadow for depth */}
              <div 
                className="absolute top-1 left-1/2 transform -translate-x-1/2 w-12 h-3 rounded-full opacity-15"
                style={{
                  background: 'radial-gradient(ellipse, rgba(146,64,14,0.3), transparent 80%)',
                  filter: 'blur(2px)',
                  transform: 'translateX(-50%) scale(1.1)'
                }}
              ></div>
              
              {/* Mouth - dynamic curve based on mood */}
              <div 
                className="absolute top-0 left-1/2 transform -translate-x-1/2 w-10 h-5"
                style={{
                  border: '2px solid #92400e',
                  borderTop: mouthState === 'sad' ? '2px solid #92400e' : 'none',
                  borderBottom: mouthState === 'sad' ? 'none' : '2px solid #92400e',
                  borderRadius: mouthState === 'sad' ? '50px 50px 0 0' : '0 0 50px 50px',
                  height: mouthState === 'happy' ? 18 : mouthState === 'sad' ? 8 : 12,
                  width: mouthState === 'happy' ? 48 : 40,
                  background: mouthState === 'happy'
                    ? 'radial-gradient(ellipse at 50% 70%, rgba(239,68,68,0.9), rgba(127,29,29,0.95))'
                    : 'linear-gradient(to bottom, rgba(146,64,14,0.1), rgba(146,64,14,0.3))',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2), 0 1px 2px rgba(0,0,0,0.1)'
                }}
              >
                {/* Inner mouth shadow */}
                <div 
                  className="absolute inset-x-0 bottom-0 h-2 rounded-b-full"
                  style={{
                    background: mouthState === 'happy'
                      ? 'radial-gradient(ellipse, rgba(0,0,0,0.6), transparent 70%)'
                      : 'radial-gradient(ellipse, rgba(0,0,0,0.25), transparent 70%)',
                    opacity: mouthState === 'sad' ? 0.4 : 1
                  }}
                ></div>
              </div>
              
              {/* Mouth corners - small details */}
              <div 
                className="absolute top-4 w-1 h-1 bg-amber-800/60 rounded-full"
                style={{ left: 'calc(50% - 20px)' }}
              ></div>
              <div 
                className="absolute top-4 w-1 h-1 bg-amber-800/60 rounded-full"
                style={{ left: 'calc(50% + 20px)' }}
              ></div>
            </div>
            
            {/* No legs/feet for a cleaner floating blob look */}
          </div>
        </div>

        <div>
          <div className="flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full blur-lg opacity-75 animate-pulse"></div>
              <ShieldAlert className="h-16 w-16 text-purple-600 relative z-10 drop-shadow-lg" />
            </div>
          </div>
          <h2 className="mt-6 text-center text-4xl font-extrabold bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent">
            SafeText Guardian
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600 font-medium">
            Sign in to your account to continue
          </p>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div className="rounded-xl shadow-lg -space-y-px overflow-hidden">
            <div>
              <label htmlFor="email" className="sr-only">
                Email address
              </label>
              <input
                {...register('email')}
                type="email"
                autoComplete="email"
                className="appearance-none relative block w-full px-4 py-3 border-2 border-purple-200 placeholder-gray-400 text-gray-900 rounded-t-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 focus:z-10 sm:text-sm transition-all duration-200 bg-white/80 hover:bg-white"
                placeholder="Email address"
                onFocus={() => setActiveField('email')}
                onBlur={() => {
                  if (activeField === 'email') setActiveField(null)
                }}
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-500 font-medium">{errors.email.message}</p>
              )}
            </div>
            
            <div className="relative">
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                {...register('password')}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="appearance-none relative block w-full px-4 py-3 pr-12 border-2 border-purple-200 placeholder-gray-400 text-gray-900 rounded-b-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 focus:z-10 sm:text-sm transition-all duration-200 bg-white/80 hover:bg-white"
                placeholder="Password"
                onFocus={() => setActiveField('password')}
                onBlur={() => {
                  if (activeField === 'password') setActiveField(null)
                }}
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-4 flex items-center hover:scale-110 transition-transform z-20"
                onClick={() => {
                  setShowPassword(!showPassword)
                  // Trigger a small animation when toggling
                  if (characterRef.current) {
                    characterRef.current.style.transform = 'scale(1.2)'
                    setTimeout(() => {
                      if (characterRef.current) {
                        characterRef.current.style.transform = ''
                      }
                    }, 200)
                  }
                }}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5 text-purple-500 hover:text-purple-700" />
                ) : (
                  <Eye className="h-5 w-5 text-purple-500 hover:text-purple-700" />
                )}
              </button>
              {errors.password && (
                <p className="mt-1 text-sm text-red-500 font-medium">{errors.password.message}</p>
              )}
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 hover:from-purple-700 hover:via-pink-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transform transition-all duration-200 hover:scale-105 hover:shadow-xl shadow-lg"
            >
              {isSubmitting ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              ) : (
                <span className="flex items-center">
                  Sign in
                  <svg className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </span>
              )}
            </button>
          </div>

          {/* <div className="text-center space-y-2 bg-gradient-to-r from-purple-50 via-pink-50 to-blue-50 p-4 rounded-xl border border-purple-100"> */}
            {/* <p className="text-sm font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600"> */}
              {/* Testing Credentials: */}
            {/* </p> */}
            {/* <div className="text-xs text-gray-700 space-y-1.5"> */}
              {/* <p className="hover:text-purple-600 transition-colors"> */}
                {/* <span className="font-bold text-purple-600">Super Admin:</span> superadmin@safetext.edu / SuperAdmin123! */}
              {/* </p> */}
              {/* <p className="hover:text-pink-600 transition-colors"> */}
                {/* <span className="font-bold text-pink-600">Admin:</span> admin@lhs001.edu / Admin123! */}
              {/* </p> */}
              {/* <p className="hover:text-blue-600 transition-colors"> */}
                {/* <span className="font-bold text-blue-600">Teacher:</span> teacher1@lhs001.edu / Teacher123! */}
              {/* </p> */}
              {/* <p className="hover:text-indigo-600 transition-colors"> */}
                {/* <span className="font-bold text-indigo-600">Parent:</span> parent1@lhs001.edu / Parent123! */}
              {/* </p> */}
              {/* <p className="hover:text-cyan-600 transition-colors"> */}
                {/* <span className="font-bold text-cyan-600">Student:</span> student1@lhs001.edu / Student123! */}
              {/* </p> */}
            {/* </div> */}
          {/* </div> */}

        <div className="text-center text-sm text-slate-600">
          <span>Need an account? </span>
          <Link to="/register" className="font-semibold text-purple-600 hover:text-purple-500">
            Request access
          </Link>
        </div>
        </form>
      </div>
    </div>
  )
}
