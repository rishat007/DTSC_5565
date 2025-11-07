import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';
import { 
  Class, 
  Student, 
  ToxicText, 
  ToxicTextStatistics,
  ClassStatistics 
} from '../types';

const TeacherDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [toxicTexts, setToxicTexts] = useState<ToxicText[]>([]);
  const [toxicTextStats, setToxicTextStats] = useState<ToxicTextStatistics | null>(null);
  const [classStats, setClassStats] = useState<ClassStatistics | null>(null);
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
                  // Silently handle errors - don't show toast (already handled by interceptor)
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

          // Fetch teacher statistics (optional, don't fail if it errors)
          try {
            const teacherStats = await apiService.getTeacherStatistics();
            if (teacherStats) {
              // Teacher stats might have different structure, handle it
              setClassStats(teacherStats as any);
            }
          } catch (statsError) {
            console.warn('Could not fetch teacher statistics:', statsError);
            // Don't set error, this is optional
          }

        } catch (err: any) {
          console.error('Error fetching teacher classes:', err);
          // If teacher classes fail, try to continue with empty data
          setClasses([]);
          setStudents([]);
          setToxicTexts([]);
          
          // Only set error if it's a critical failure
          if (err?.response?.status === 403 || err?.response?.status === 401) {
            setError('Access denied. Please ensure you are logged in as a teacher.');
          } else {
            setError('Failed to load dashboard data. Some features may not be available.');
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
    }
  }, [user]);

  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return '🚨';
      case 'high': return '⚠️';
      case 'medium': return '⚡';
      case 'low': return 'ℹ️';
      default: return '📝';
    }
  };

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
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Teacher Dashboard
          </h1>
          <p className="mt-2 text-gray-600">
            Welcome back, {user?.username}! Here's an overview of your classes and students.
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* My Classes */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm font-medium">📚</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">My Classes</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {formatNumber(classes.length)}
                </p>
              </div>
            </div>
          </div>

          {/* My Students */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm font-medium">👥</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">My Students</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {formatNumber(students.length)}
                </p>
              </div>
            </div>
          </div>

          {/* Toxic Texts Detected */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-red-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm font-medium">🚨</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Toxic Texts</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {formatNumber(toxicTexts.length)}
                </p>
              </div>
            </div>
          </div>

          {/* Unresolved Issues */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-orange-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm font-medium">⚠️</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Unresolved</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {formatNumber(toxicTexts.filter(tt => !tt.is_resolved).length)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* My Classes */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">My Classes</h2>
            </div>
            <div className="p-6">
              {classes.length > 0 ? (
                <div className="space-y-4">
                  {classes.map((cls) => (
                    <div key={cls.class_id} className="border border-gray-200 rounded-lg p-4">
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
                          <p className="text-sm text-gray-500">
                            {students.filter(s => s.class_id === cls.class_id).length} students
                          </p>
                          <p className="text-sm text-gray-500">
                            {toxicTexts.filter(tt => tt.class_id === cls.class_id).length} incidents
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-gray-400 text-4xl mb-4">📚</div>
                  <p className="text-gray-500">No classes assigned yet</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Toxic Text Incidents */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Recent Toxic Text Incidents</h2>
            </div>
            <div className="p-6">
              {toxicTexts.length > 0 ? (
                <div className="space-y-4">
                  {toxicTexts.slice(0, 5).map((toxicText) => (
                    <div key={toxicText.toxic_id || toxicText.toxic_text_id || Math.random()} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center mb-2">
                            <span className="text-lg mr-2">
                              {getSeverityIcon(toxicText.severity_level || 'low')}
                            </span>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(toxicText.severity_level || 'low')}`}>
                              {(toxicText.severity_level || 'low').toUpperCase()}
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
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-gray-400 text-4xl mb-4">✅</div>
                  <p className="text-gray-500">No toxic texts detected in your classes</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Students Overview */}
        <div className="mt-8 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">My Students</h2>
          </div>
          <div className="p-6">
            {students.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {students.map((student) => {
                  const studentToxicTexts = toxicTexts.filter(tt => tt.student_id === student.student_id);
                  const unresolvedCount = studentToxicTexts.filter(tt => !tt.is_resolved).length;
                  
                  return (
                    <div key={student.student_id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-medium text-gray-900">
                          {student.user?.username}
                        </h3>
                        {unresolvedCount > 0 && (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            {unresolvedCount} unresolved
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mb-2">
                        {student.user?.email}
                      </p>
                      <p className="text-sm text-gray-500">
                        Grade {student.grade_level} • {studentToxicTexts.length} incidents
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 text-4xl mb-4">👥</div>
                <p className="text-gray-500">No students assigned to your classes</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboardPage;
