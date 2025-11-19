import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';
import { 
  BookOpen, 
  Users, 
  ShieldAlert, 
  AlertTriangle,
  TrendingUp,
  Activity,
  BarChart3,
  PieChart,
  Sparkles,
  Zap,
  CheckCircle,
  Clock
} from 'lucide-react';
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
} from 'recharts';
import { formatNumber } from '../utils';
import { 
  Class, 
  Student, 
  ToxicText
} from '../types';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  color?: string;
  delay?: number;
  onClick?: () => void;
  href?: string;
}

function StatCard({ title, value, icon, change, changeType = 'neutral', color = 'blue', delay = 0, onClick, href }: StatCardProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  const colorClasses = {
    blue: 'bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-blue-200',
    green: 'bg-gradient-to-br from-green-500 to-green-600 text-white shadow-green-200',
    yellow: 'bg-gradient-to-br from-yellow-500 to-yellow-600 text-white shadow-yellow-200',
    red: 'bg-gradient-to-br from-red-500 to-red-600 text-white shadow-red-200',
    purple: 'bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-purple-200',
    orange: 'bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-orange-200',
  };

  const changeColorClasses = {
    positive: 'text-green-600',
    negative: 'text-red-600',
    neutral: 'text-gray-600',
  };

  const handleClick = () => {
    if (href) {
      navigate(href);
    } else if (onClick) {
      onClick();
    }
  };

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
  );
}

const TeacherDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [toxicTexts, setToxicTexts] = useState<ToxicText[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Redirect Super Admin and Admin to their own dashboard
  useEffect(() => {
    if (user?.role?.role_name) {
      const role = user.role.role_name;
      if (role === 'Super Admin' || role === 'Admin') {
        navigate('/dashboard', { replace: true });
        return;
      }
      if (role !== 'Teacher') {
        navigate('/dashboard', { replace: true });
        return;
      }
    }
  }, [user, navigate]);

  useEffect(() => {
    const fetchTeacherData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Check if user is approved
        if (user && !user.is_approved) {
          setError('Your account is pending approval. Please wait for admin approval before accessing the dashboard.');
          setLoading(false);
          return;
        }
        
        // Check if user is a teacher
        if (user?.role?.role_name !== 'Teacher') {
          setError('Access denied. This page is only available for teachers.');
          setLoading(false);
          return;
        }
        
        // Fetch teacher's classes using teacher-specific endpoint
        try {
          const teacherClasses = await apiService.getTeacherClasses();
          setClasses(teacherClasses || []);

          // Fetch students from teacher's classes
          if (teacherClasses && teacherClasses.length > 0) {
            try {
              const allStudents: Student[] = [];
              for (const cls of teacherClasses) {
                try {
                  // Ensure class_id is a number
                  const classId = typeof cls.class_id === 'string' ? parseInt(cls.class_id, 10) : cls.class_id;
                  if (isNaN(classId)) {
                    console.warn(`Invalid class_id for class ${cls.class_name}:`, cls.class_id);
                    continue;
                  }
                  const classStudents = await apiService.getStudentsByClass(classId);
                  if (Array.isArray(classStudents)) {
                    allStudents.push(...classStudents);
                  }
                } catch (err: any) {
                  console.warn(`Error fetching students for class ${cls.class_id}:`, err?.response?.data?.detail || err.message);
                }
              }
              // Remove duplicates by student_id
              const uniqueStudents = Array.from(
                new Map(allStudents.map(s => [s.student_id, s])).values()
              );
              setStudents(uniqueStudents);
            } catch (err) {
              console.warn('Error fetching students:', err);
              setStudents([]);
            }
          } else {
            setStudents([]);
          }

          // Fetch toxic texts for teacher's classes using teacher-specific endpoint
          try {
            const teacherToxicTexts = await apiService.getTeacherToxicTexts(100);
            setToxicTexts(Array.isArray(teacherToxicTexts) ? teacherToxicTexts : []);
          } catch (err) {
            console.warn('Error fetching teacher toxic texts:', err);
            setToxicTexts([]);
          }

        } catch (err: any) {
          console.error('Error fetching teacher classes:', err);
          setClasses([]);
          setStudents([]);
          setToxicTexts([]);
          
          // Provide more specific error messages
          if (err?.response?.status === 403) {
            const detail = err?.response?.data?.detail || '';
            if (detail.includes('not approved')) {
              setError('Your account is pending approval. Please wait for admin approval.');
            } else if (detail.includes('Teacher access required')) {
              setError('Access denied. This page is only available for teachers.');
            } else {
              setError(detail || 'Access denied. Please ensure you are logged in as a teacher.');
            }
          } else if (err?.response?.status === 401) {
            setError('Authentication failed. Please log in again.');
          } else {
            setError(err?.response?.data?.detail || 'Failed to load dashboard data. Some features may not be available.');
          }
        }

      } catch (err: any) {
        console.error('Error fetching teacher data:', err);
        const errorMessage = err?.response?.data?.detail || err?.message || 'Failed to load dashboard data';
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchTeacherData();
    } else {
      setError('Please log in to access the dashboard.');
      setLoading(false);
    }
  }, [user]);

  // Calculate statistics
  const unresolvedCount = toxicTexts.filter(tt => !tt.is_resolved).length;
  const resolvedCount = toxicTexts.filter(tt => tt.is_resolved).length;
  const resolutionRate = toxicTexts.length > 0 ? Math.round((resolvedCount / toxicTexts.length) * 100) : 0;

  // Chart data processing
  const severityBreakdown = toxicTexts.reduce((acc, tt) => {
    const severity = tt.severity_level || 'low';
    acc[severity] = (acc[severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const toxicityData = Object.entries(severityBreakdown).map(([severity, count]) => ({
    name: severity.charAt(0).toUpperCase() + severity.slice(1),
    value: count,
    color: severity === 'low' ? '#10B981' : severity === 'medium' ? '#F59E0B' : severity === 'high' ? '#EF4444' : '#DC2626'
  }));

  // Class distribution by subject
  const classSubjectData = classes.reduce((acc, cls) => {
    const subject = cls.subject || 'Other';
    acc[subject] = (acc[subject] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const subjectChartData = Object.entries(classSubjectData).map(([subject, count]) => ({
    subject,
    classes: count
  }));

  // Toxic texts over time (last 7 days)
  const getToxicTextsByDate = () => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return date.toISOString().split('T')[0];
    });

    return last7Days.map(date => {
      const count = toxicTexts.filter(tt => {
        const detectedDate = new Date(tt.detected_at).toISOString().split('T')[0];
        return detectedDate === date;
      }).length;
      return { date: date.split('-')[2], count };
    });
  };

  const toxicityOverTime = getToxicTextsByDate();

  // Recent activity data
  const recentActivity = Array.from({ length: 7 }, (_, i) => {
    const hour = 9 + i;
    return { time: `${hour}:00`, activity: Math.floor(Math.random() * 5) + 1 };
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">⚠️ Error</div>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-white shadow rounded-lg p-6 transform transition-all duration-300 hover:shadow-lg">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.first_name && user?.last_name 
            ? `${user.first_name} ${user.last_name}`.trim().toUpperCase()
            : user?.username}!
        </h1>
        <p className="mt-2 text-gray-600">
          Here's an overview of your classes and students.
        </p>
        {user?.role?.role_name && (
          <p className="mt-1 text-sm text-gray-500">
            Role: <span className="font-medium">{user.role.role_name}</span>
          </p>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="My Classes"
          value={formatNumber(classes.length)}
          icon={<BookOpen className="h-6 w-6" />}
          color="blue"
          delay={100}
          change={classes.length > 0 ? "+0%" : undefined}
          changeType="neutral"
          onClick={() => navigate('/classes')}
        />
        <StatCard
          title="My Students"
          value={formatNumber(students.length)}
          icon={<Users className="h-6 w-6" />}
          color="green"
          delay={200}
          change={students.length > 0 ? "+0%" : undefined}
          changeType="neutral"
          onClick={() => navigate('/students')}
        />
        <StatCard
          title="Toxic Texts"
          value={formatNumber(toxicTexts.length)}
          icon={<ShieldAlert className="h-6 w-6" />}
          color="red"
          delay={300}
          change={toxicTexts.length > 0 ? undefined : "-100%"}
          changeType={toxicTexts.length > 0 ? "positive" : "negative"}
          onClick={() => navigate('/toxic-texts')}
        />
        <StatCard
          title="Unresolved"
          value={formatNumber(unresolvedCount)}
          icon={<AlertTriangle className="h-6 w-6" />}
          color="orange"
          delay={400}
          change={unresolvedCount > 0 ? undefined : "-100%"}
          changeType={unresolvedCount > 0 ? "negative" : "positive"}
          onClick={() => navigate('/toxic-texts')}
        />
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Resolution Rate"
          value={`${resolutionRate}%`}
          icon={<TrendingUp className="h-6 w-6" />}
          color="green"
          delay={500}
          change={resolutionRate > 0 ? "+0%" : undefined}
          changeType="positive"
          onClick={() => navigate('/toxic-texts')}
        />
        <StatCard
          title="Resolved Issues"
          value={formatNumber(resolvedCount)}
          icon={<CheckCircle className="h-6 w-6" />}
          color="green"
          delay={600}
          change={resolvedCount > 0 ? "+0%" : undefined}
          changeType="positive"
          onClick={() => navigate('/toxic-texts')}
        />
        <StatCard
          title="Active Classes"
          value={formatNumber(classes.filter(c => c.is_active !== false).length)}
          icon={<Activity className="h-6 w-6" />}
          color="purple"
          delay={700}
          change={classes.length > 0 ? "+0%" : undefined}
          changeType="neutral"
          onClick={() => navigate('/classes')}
        />
      </div>

      {/* Charts Section */}
      {toxicTexts.length > 0 && (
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
              {toxicityData.length > 0 ? (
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
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400">
                  No data available
                </div>
              )}
            </div>
          </div>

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
        </div>
      )}

      {/* Class Subject Distribution */}
      {subjectChartData.length > 0 && (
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
              <BarChart data={subjectChartData}>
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

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Classes */}
        <div className="bg-white shadow-lg rounded-xl overflow-hidden transform transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
          <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100">
            <h2 className="text-lg font-medium text-gray-900 flex items-center">
              <BookOpen className="h-5 w-5 mr-2 text-blue-600" />
              My Classes
            </h2>
          </div>
          <div className="p-6">
            {classes.length > 0 ? (
              <div className="space-y-4">
                {classes.map((cls, index) => {
                  const classStudents = students.filter(s => s.class_id === cls.class_id);
                  const classIncidents = toxicTexts.filter(tt => tt.class_id === cls.class_id);
                  return (
                    <div 
                      key={cls.class_id} 
                      className="border border-gray-200 rounded-lg p-4 transform transition-all duration-300 hover:shadow-md hover:border-blue-300 cursor-pointer"
                      style={{ animationDelay: `${index * 100}ms` }}
                      onClick={() => navigate(`/classes/${cls.class_id}`)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-medium text-gray-900">
                            {cls.class_name}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {cls.class_code} • {cls.subject} • Grade {cls.grade_level}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-gray-900">
                            {classStudents.length} students
                          </p>
                          <p className="text-sm text-gray-500">
                            {classIncidents.length} incidents
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 text-4xl mb-4 animate-pulse">📚</div>
                <p className="text-gray-500">No classes assigned yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Toxic Text Incidents */}
        <div className="bg-white shadow-lg rounded-xl overflow-hidden transform transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
          <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-red-50 to-red-100">
            <h2 className="text-lg font-medium text-gray-900 flex items-center">
              <ShieldAlert className="h-5 w-5 mr-2 text-red-600" />
              Recent Toxic Text Incidents
            </h2>
          </div>
          <div className="p-6">
            {toxicTexts.length > 0 ? (
              <div className="space-y-4">
                {toxicTexts.slice(0, 5).map((toxicText, index) => {
                  const severity = toxicText.severity_level || 'low';
                  const severityColors = {
                    low: 'bg-green-100 text-green-800',
                    medium: 'bg-yellow-100 text-yellow-800',
                    high: 'bg-orange-100 text-orange-800',
                    critical: 'bg-red-100 text-red-800'
                  };
                  return (
                    <div 
                      key={toxicText.toxic_id || toxicText.toxic_text_id || Math.random()} 
                      className="border border-gray-200 rounded-lg p-4 transform transition-all duration-300 hover:shadow-md hover:border-red-300 cursor-pointer"
                      style={{ animationDelay: `${index * 100}ms` }}
                      onClick={() => navigate(`/toxic-texts/${toxicText.toxic_id || toxicText.toxic_text_id}`)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center mb-2">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${severityColors[severity as keyof typeof severityColors] || severityColors.low}`}>
                              {severity.toUpperCase()}
                            </span>
                            {toxicText.is_resolved && (
                              <span className="ml-2 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                RESOLVED
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-900 mb-1">
                            Student: {toxicText.student?.username || toxicText.student_info?.username || 'Unknown'}
                          </p>
                          <p className="text-sm text-gray-500">
                            Class: {toxicText.class_obj?.class_name || toxicText.class_info?.class_name || toxicText.class_id || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            Detected: {new Date(toxicText.detected_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-green-400 text-4xl mb-4 animate-bounce">✅</div>
                <p className="text-gray-500">No toxic texts detected in your classes</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white shadow-lg rounded-xl overflow-hidden transform transition-all duration-300 hover:shadow-xl">
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">
          <h3 className="text-lg font-medium text-gray-900 flex items-center">
            <Activity className="h-5 w-5 mr-2 text-green-600" />
            Recent Activity
          </h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {toxicTexts.length > 0 ? (
              <div className="flex items-center">
                <ShieldAlert className="h-5 w-5 text-red-500 mr-3 animate-pulse" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {toxicTexts.length} toxic texts detected
                  </p>
                  <p className="text-sm text-gray-500">
                    {unresolvedCount} still need attention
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
            
            <div className="flex items-center">
              <BookOpen className="h-5 w-5 text-green-500 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {classes.length} active classes monitoring students
                </p>
                <p className="text-sm text-gray-500">
                  Real-time toxic content detection enabled
                </p>
              </div>
            </div>

            {resolvedCount > 0 && (
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {resolvedCount} incidents resolved
                  </p>
                  <p className="text-sm text-gray-500">
                    {resolutionRate}% resolution rate
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white shadow-lg rounded-xl overflow-hidden transform transition-all duration-300 hover:shadow-xl">
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-purple-100">
          <h3 className="text-lg font-medium text-gray-900 flex items-center">
            <Zap className="h-5 w-5 mr-2 text-purple-600" />
            Quick Actions
          </h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              onClick={() => navigate('/classes')}
              className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 transform transition-all duration-300 hover:scale-105"
            >
              <BookOpen className="h-4 w-4 mr-2" />
              My Classes
            </button>
            <button
              onClick={() => navigate('/students')}
              className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-green-700 bg-green-100 hover:bg-green-200 transform transition-all duration-300 hover:scale-105"
            >
              <Users className="h-4 w-4 mr-2" />
              My Students
            </button>
            <button
              onClick={() => navigate('/toxic-texts')}
              className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 transform transition-all duration-300 hover:scale-105"
            >
              <ShieldAlert className="h-4 w-4 mr-2" />
              Review Toxic Texts
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-purple-700 bg-purple-100 hover:bg-purple-200 transform transition-all duration-300 hover:scale-105"
            >
              <Users className="h-4 w-4 mr-2" />
              My Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboardPage;
