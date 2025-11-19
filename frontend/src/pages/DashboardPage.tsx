import React, { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { 
  Users, 
  BookOpen, 
  ShieldAlert, 
  CheckCircle, 
  TrendingUp,
  AlertTriangle,
  Clock,
  Activity,
  BarChart3,
  PieChart,
  Sparkles,
  Zap
} from 'lucide-react'
import { apiService } from '@/services/api'
import { useAuth } from '@/contexts/AuthContext'
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'
import { formatNumber } from '@/utils'

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  change?: string
  changeType?: 'positive' | 'negative' | 'neutral'
  color?: string
  delay?: number
  onClick?: () => void
  href?: string
}

function StatCard({ title, value, icon, change, changeType = 'neutral', color = 'blue', delay = 0, onClick, href }: StatCardProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delay)
    return () => clearTimeout(timer)
  }, [delay])

  const colorClasses = {
    blue: 'bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-blue-200',
    green: 'bg-gradient-to-br from-green-500 to-green-600 text-white shadow-green-200',
    yellow: 'bg-gradient-to-br from-yellow-500 to-yellow-600 text-white shadow-yellow-200',
    red: 'bg-gradient-to-br from-red-500 to-red-600 text-white shadow-red-200',
    purple: 'bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-purple-200',
    orange: 'bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-orange-200',
  }

  const changeColorClasses = {
    positive: 'text-green-600',
    negative: 'text-red-600',
    neutral: 'text-gray-600',
  }

  const handleClick = () => {
    if (href) {
      navigate(href)
    } else if (onClick) {
      onClick()
    }
  }

  return (
    <div 
      className={`bg-white overflow-hidden shadow-lg rounded-xl transform transition-all duration-700 ease-out hover:shadow-2xl hover:-translate-y-2 hover:scale-105 cursor-pointer relative group ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}
      style={{ transitionDelay: `${delay}ms` }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
    >
      <div className="p-6">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <div className={`p-4 rounded-xl ${colorClasses[color as keyof typeof colorClasses]} shadow-lg transform transition-all duration-300 ${
              isHovered ? 'scale-110 rotate-3' : 'scale-100 rotate-0'
            }`}>
              <div className={`transition-all duration-300 ${isHovered ? 'animate-pulse' : ''}`}>
                {icon}
              </div>
            </div>
          </div>
          <div className="ml-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">{title}</dt>
              <dd className="flex items-baseline">
                <div className={`text-3xl font-bold text-gray-900 transition-all duration-300 ${
                  isHovered ? 'text-blue-600' : ''
                }`}>
                  {value}
                </div>
                {change && (
                  <div className={`ml-3 flex items-baseline text-sm font-semibold transition-all duration-300 ${
                    changeColorClasses[changeType]
                  }`}>
                    <TrendingUp className={`self-center flex-shrink-0 h-4 w-4 transition-transform duration-300 ${
                      changeType === 'positive' ? 'animate-bounce' : changeType === 'negative' ? 'rotate-180 animate-bounce' : ''
                    }`} />
                    <span className="sr-only">
                      {changeType === 'positive' ? 'Increased' : changeType === 'negative' ? 'Decreased' : 'Changed'} by
                    </span>
                    {change}
                  </div>
                )}
              </dd>
            </dl>
          </div>
        </div>
      </div>
      {/* Floating sparkles effect */}
      {isHovered && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-2 right-2 animate-ping">
            <Sparkles className="h-3 w-3 text-yellow-400" />
          </div>
          <div className="absolute bottom-2 left-2 animate-ping" style={{ animationDelay: '0.5s' }}>
            <Zap className="h-2 w-2 text-blue-400" />
          </div>
        </div>
      )}
      {/* Click indicator */}
      <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-purple-500 transform transition-all duration-300 ${
        isHovered ? 'scale-x-100' : 'scale-x-0'
      }`} />
    </div>
  )
}

export function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const userRole = user?.role?.role_name
  const isSuperAdmin = userRole === 'Super Admin'
  const isSchoolAdmin = userRole === 'Admin'  // School Admin
  const isAdmin = isSuperAdmin || isSchoolAdmin  // Both Super Admin and School Admin
  const isTeacher = userRole === 'Teacher'
  const isParent = userRole === 'Parent'
  const isStudent = userRole === 'Student'

  // Redirect non-admin roles to their specific dashboards
  // Role Hierarchy: Super Admin > School Admin > Teacher/Parent > Student
  React.useEffect(() => {
    if (userRole && !isAdmin) {
      if (isTeacher) {
        navigate('/teacher-dashboard', { replace: true })
      } else if (isParent) {
        navigate('/parent-dashboard', { replace: true })
      } else if (isStudent) {
        navigate('/profile', { replace: true })
      }
    }
  }, [userRole, isAdmin, isTeacher, isParent, isStudent, navigate])

  // Only fetch admin-level statistics if user is Super Admin or Admin
  const { data: userStats, error: userStatsError } = useQuery({
    queryKey: ['userStatistics'],
    queryFn: () => {
      console.log('Fetching user statistics...')
      return apiService.getUserStatistics()
    },
    enabled: isAdmin, // Only fetch if admin
  })

  const { data: classStats, error: classStatsError } = useQuery({
    queryKey: ['classStatistics'],
    queryFn: () => {
      console.log('Fetching class statistics...')
      return apiService.getClassStatistics()
    },
    enabled: isAdmin, // Only fetch if admin
  })

  const { data: toxicTextStats, error: toxicTextStatsError } = useQuery({
    queryKey: ['toxicTextStatistics'],
    queryFn: () => {
      console.log('Fetching toxic text statistics...')
      return apiService.getToxicTextStatistics()
    },
    enabled: isAdmin, // Only fetch if admin
  })

  // Log errors for debugging
  if (userStatsError) console.error('User stats error:', userStatsError)
  if (classStatsError) console.error('Class stats error:', classStatsError)
  if (toxicTextStatsError) console.error('Toxic text stats error:', toxicTextStatsError)

  // Get pending approvals count from user statistics (more efficient than fetching all approvals)
  const pendingApprovals = userStats?.pending_approvals || 0
  
  // Debug logging
  console.log('Dashboard - User Stats:', userStats)
  console.log('Dashboard - Pending Approvals Count:', pendingApprovals)
  console.log('Dashboard - Class Stats:', classStats)
  console.log('Dashboard - Active Classes:', classStats?.active_classes)
  console.log('Dashboard - Total Classes:', classStats?.total_classes)

  // Chart data processing
  const toxicityData = toxicTextStats?.severity_breakdown ? Object.entries(toxicTextStats.severity_breakdown).map(([severity, count]) => ({
    name: severity.charAt(0).toUpperCase() + severity.slice(1),
    value: count as number,
    color: severity === 'low' ? '#10B981' : severity === 'medium' ? '#F59E0B' : severity === 'high' ? '#EF4444' : '#DC2626'
  })) : []

  const userRoleData = userStats?.role_distribution ? Object.entries(userStats.role_distribution).map(([role, count]) => ({
    name: role,
    value: count as number,
    color: role === 'Admin' ? '#3B82F6' : role === 'Teacher' ? '#10B981' : role === 'Student' ? '#8B5CF6' : '#F59E0B'
  })) : []

  const classSubjectData = classStats?.subject_distribution ? Object.entries(classStats.subject_distribution).map(([subject, count]) => ({
    subject,
    classes: count as number
  })) : []

  // Mock data for time-based charts (since we don't have historical data)
  const toxicityOverTime = [
    { date: '2024-10-20', count: 2 },
    { date: '2024-10-21', count: 5 },
    { date: '2024-10-22', count: 3 },
    { date: '2024-10-23', count: 7 },
    { date: '2024-10-24', count: 4 },
    { date: '2024-10-25', count: 6 },
    { date: '2024-10-26', count: 3 }
  ]

  const recentActivity = [
    { time: '09:00', activity: 2 },
    { time: '10:00', activity: 5 },
    { time: '11:00', activity: 3 },
    { time: '12:00', activity: 8 },
    { time: '13:00', activity: 4 },
    { time: '14:00', activity: 6 },
    { time: '15:00', activity: 7 }
  ]

  return (
    <div className="space-y-6">
      {/* Error Display */}
      {Boolean(userStatsError || classStatsError || toxicTextStatsError) && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Dashboard Errors</h3>
              <div className="mt-1 text-sm text-red-700">
                {userStatsError ? <p>• User Statistics: Error loading data</p> : null}
                {classStatsError ? <p>• Class Statistics: Error loading data</p> : null}
                {toxicTextStatsError ? <p>• Toxic Text Statistics: Error loading data</p> : null}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Welcome Section */}
      <div className="bg-white shadow rounded-lg p-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.first_name && user?.last_name 
            ? `${user.first_name} ${user.last_name}`.trim().toUpperCase()
            : user?.username}!
        </h1>
        <p className="mt-2 text-gray-600">
          {isSuperAdmin
            ? 'Here\'s what\'s happening across all schools in SafeText Guardian today.'
            : isSchoolAdmin
            ? 'Here\'s what\'s happening in your school today.'
            : userRole === 'Teacher'
            ? 'Here\'s an overview of your classes and students.'
            : userRole === 'Parent'
            ? 'Here\'s an overview of your children\'s activity.'
            : 'Welcome to SafeText Guardian.'}
        </p>
        {userRole && (
          <p className="mt-1 text-sm text-gray-500">
            Role: <span className="font-medium">
              {isSuperAdmin ? 'Super Admin' : isSchoolAdmin ? 'School Admin' : userRole}
            </span>
            {isSchoolAdmin && user?.school?.school_name && (
              <span className="ml-2">• {user.school.school_name}</span>
            )}
          </p>
        )}
      </div>

      {/* Stats Grid - Only show admin stats for Super Admin/Admin */}
      {isAdmin && (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Users"
            value={formatNumber(userStats?.total_users || 0)}
            icon={<Users className="h-6 w-6" />}
            color="blue"
            delay={100}
            change="+12%"
            changeType="positive"
            href="/users"
          />
          <StatCard
            title="Active Classes"
            value={formatNumber(classStats?.active_classes ?? classStats?.total_classes ?? 0)}
            icon={<BookOpen className="h-6 w-6" />}
            color="green"
            delay={200}
            change="+8%"
            changeType="positive"
            href="/classes"
          />
          <StatCard
            title="Toxic Texts Detected"
            value={formatNumber(toxicTextStats?.total_toxic_texts || 0)}
            icon={<ShieldAlert className="h-6 w-6" />}
            color="red"
            delay={300}
            change="-5%"
            changeType="negative"
            href="/toxic-texts"
          />
          <StatCard
            title="Pending Approvals"
            value={formatNumber(pendingApprovals)}
            icon={<CheckCircle className="h-6 w-6" />}
            color="yellow"
            delay={400}
            change="+3%"
            changeType="positive"
            href="/approvals"
          />
        </div>
      )}

      {/* Additional Stats - Only show for Super Admin/Admin */}
      {isAdmin && (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Unresolved Issues"
            value={formatNumber(toxicTextStats?.unresolved_count || 0)}
            icon={<AlertTriangle className="h-6 w-6" />}
            color="red"
            delay={500}
            change="-15%"
            changeType="negative"
            href="/toxic-texts"
          />
          <StatCard
            title="Resolution Rate"
            value={`${Math.round(((toxicTextStats?.resolved_count || 0) / Math.max(toxicTextStats?.total_toxic_texts || 1, 1)) * 100)}%`}
            icon={<TrendingUp className="h-6 w-6" />}
            color="green"
            delay={600}
            change="+18%"
            changeType="positive"
            href="/toxic-texts"
          />
          <StatCard
            title="Total Students"
            value={formatNumber(userStats?.role_distribution?.['Student'] || 0)}
            icon={<Users className="h-6 w-6" />}
            color="purple"
            delay={700}
            change="+25%"
            changeType="positive"
            href="/students"
          />
        </div>
      )}

      {/* Charts Section - Only show for Super Admin/Admin */}
      {isAdmin && (
      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-2">
        {/* Toxicity Severity Distribution */}
        <div 
          className="bg-white shadow-lg rounded-xl p-4 sm:p-6 transform transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-pointer"
          onClick={() => navigate('/toxic-texts')}
        >
          <div className="flex items-center mb-3 sm:mb-4">
            <PieChart className="h-4 w-4 sm:h-5 sm:w-5 text-red-500 mr-2" />
            <h3 className="text-base sm:text-lg font-medium text-gray-900">Toxicity Severity Distribution</h3>
          </div>
          <div className="h-48 sm:h-56 md:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={toxicityData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={window.innerWidth < 640 ? 60 : window.innerWidth < 1024 ? 70 : 80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {toxicityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* User Role Distribution */}
        <div 
          className="bg-white shadow-lg rounded-xl p-4 sm:p-6 transform transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-pointer"
          onClick={() => navigate('/users')}
        >
          <div className="flex items-center mb-3 sm:mb-4">
            <Users className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500 mr-2" />
            <h3 className="text-base sm:text-lg font-medium text-gray-900">User Role Distribution</h3>
          </div>
          <div className="h-48 sm:h-56 md:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={userRoleData}
                  cx="50%"
                  cy="50%"
                  innerRadius={window.innerWidth < 640 ? 40 : window.innerWidth < 1024 ? 50 : 60}
                  outerRadius={window.innerWidth < 640 ? 80 : window.innerWidth < 1024 ? 95 : 115}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {userRoleData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      )}

      {/* Time-based Charts - Only show for Super Admin/Admin */}
      {isAdmin && (
      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-2">
        {/* Toxic Texts Over Time */}
        <div 
          className="bg-white shadow-lg rounded-xl p-4 sm:p-6 transform transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-pointer"
          onClick={() => navigate('/toxic-texts')}
        >
          <div className="flex items-center mb-3 sm:mb-4">
            <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500 mr-2" />
            <h3 className="text-base sm:text-lg font-medium text-gray-900">Toxic Texts Over Time</h3>
          </div>
          <div className="h-48 sm:h-56 md:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={toxicityOverTime}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: window.innerWidth < 640 ? 10 : 12 }}
                  interval={window.innerWidth < 640 ? 1 : 0}
                />
                <YAxis tick={{ fontSize: window.innerWidth < 640 ? 10 : 12 }} />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="count" 
                  stroke="#EF4444" 
                  strokeWidth={window.innerWidth < 640 ? 1.5 : 2} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activity */}
        <div 
          className="bg-white shadow-lg rounded-xl p-4 sm:p-6 transform transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-pointer"
          onClick={() => navigate('/dashboard')}
        >
          <div className="flex items-center mb-3 sm:mb-4">
            <Activity className="h-4 w-4 sm:h-5 sm:w-5 text-green-500 mr-2" />
            <h3 className="text-base sm:text-lg font-medium text-gray-900">Recent Activity</h3>
          </div>
          <div className="h-48 sm:h-56 md:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={recentActivity}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="time" 
                  tick={{ fontSize: window.innerWidth < 640 ? 10 : 12 }}
                  interval={window.innerWidth < 640 ? 1 : 0}
                />
                <YAxis tick={{ fontSize: window.innerWidth < 640 ? 10 : 12 }} />
                <Tooltip />
                <Area 
                  type="monotone" 
                  dataKey="activity" 
                  stroke="#10B981" 
                  fill="#10B981" 
                  fillOpacity={0.3} 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      )}

      {/* Class Subject Distribution - Only show for Super Admin/Admin */}
      {isAdmin && classSubjectData.length > 0 && (
        <div 
          className="bg-white shadow-lg rounded-xl p-4 sm:p-6 transform transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-pointer"
          onClick={() => navigate('/classes')}
        >
          <div className="flex items-center mb-3 sm:mb-4">
            <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 text-purple-500 mr-2" />
            <h3 className="text-base sm:text-lg font-medium text-gray-900">Classes by Subject</h3>
          </div>
          <div className="h-48 sm:h-56 md:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classSubjectData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="subject" 
                  tick={{ fontSize: window.innerWidth < 640 ? 10 : 12 }}
                  angle={window.innerWidth < 640 ? -45 : 0}
                  textAnchor={window.innerWidth < 640 ? "end" : "middle"}
                  height={window.innerWidth < 640 ? 60 : 40}
                />
                <YAxis tick={{ fontSize: window.innerWidth < 640 ? 10 : 12 }} />
                <Tooltip />
                <Bar dataKey="classes" fill="#8B5CF6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Recent Activity - Only show for Super Admin/Admin */}
      {isAdmin && (
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {toxicTextStats && toxicTextStats.total_toxic_texts > 0 ? (
              <div className="flex items-center">
                <ShieldAlert className="h-5 w-5 text-red-500 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {toxicTextStats.total_toxic_texts} toxic texts detected
                  </p>
                  <p className="text-sm text-gray-500">
                    {toxicTextStats.unresolved_count} still need attention
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center">
                <ShieldAlert className="h-5 w-5 text-green-500 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    No toxic texts detected
                  </p>
                  <p className="text-sm text-gray-500">
                    System is monitoring students effectively
                  </p>
                </div>
              </div>
            )}
            
            {pendingApprovals > 0 && (
              <div className="flex items-center">
                <Clock className="h-5 w-5 text-yellow-500 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {pendingApprovals} approval requests pending review
                  </p>
                  <p className="text-sm text-gray-500">
                    Review and approve user requests
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center">
              <BookOpen className="h-5 w-5 text-green-500 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {classStats?.active_classes || 0} active classes monitoring students
                </p>
                <p className="text-sm text-gray-500">
                  Real-time toxic content detection enabled
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Quick Actions - Only show for Super Admin/Admin */}
      {isAdmin && (
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Quick Actions</h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <a
              href="/users"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200"
            >
              <Users className="h-4 w-4 mr-2" />
              Manage Users
            </a>
            <a
              href="/classes"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-green-700 bg-green-100 hover:bg-green-200"
            >
              <BookOpen className="h-4 w-4 mr-2" />
              Manage Classes
            </a>
            <a
              href="/toxic-texts"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200"
            >
              <ShieldAlert className="h-4 w-4 mr-2" />
              Review Toxic Texts
            </a>
            <a
              href="/approvals"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-yellow-700 bg-yellow-100 hover:bg-yellow-200"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Review Approvals
            </a>
          </div>
        </div>
      </div>
      )}
    </div>
  )
}
