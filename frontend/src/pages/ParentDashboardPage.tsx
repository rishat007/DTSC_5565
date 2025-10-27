import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';
import { 
  Student, 
  ToxicText, 
  Class
} from '../types';

const ParentDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [toxicTexts, setToxicTexts] = useState<ToxicText[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchParentData = async () => {
      try {
        setLoading(true);
        
        // Fetch parent's children (students)
        const studentsData = await apiService.getStudents();
        const parentStudents = studentsData.filter((student: Student) => 
          student.parent_id === user?.user_id
        );
        setStudents(parentStudents);

        // Fetch toxic texts for parent's children
        const toxicTextsData = await apiService.getToxicTexts();
        const parentToxicTexts = toxicTextsData.toxic_texts.filter((tt: ToxicText) =>
          parentStudents.some(student => student.student_id === tt.student_id)
        );
        setToxicTexts(parentToxicTexts);

      } catch (err) {
        console.error('Error fetching parent data:', err);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchParentData();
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
            Parent Dashboard
          </h1>
          <p className="mt-2 text-gray-600">
            Welcome back, {user?.username}! Here's an overview of your children's online safety.
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* My Children */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm font-medium">👨‍👩‍👧‍👦</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">My Children</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {formatNumber(students.length)}
                </p>
              </div>
            </div>
          </div>

          {/* Total Incidents */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-red-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm font-medium">🚨</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Incidents</p>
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

          {/* Resolved Issues */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm font-medium">✅</span>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Resolved</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {formatNumber(toxicTexts.filter(tt => tt.is_resolved).length)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Children Overview */}
        <div className="mb-8 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">My Children</h2>
          </div>
          <div className="p-6">
            {students.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {students.map((student) => {
                  const studentToxicTexts = toxicTexts.filter(tt => tt.student_id === student.student_id);
                  const unresolvedCount = studentToxicTexts.filter(tt => !tt.is_resolved).length;
                  const resolvedCount = studentToxicTexts.filter(tt => tt.is_resolved).length;
                  
                  return (
                    <div key={student.student_id} className="border border-gray-200 rounded-lg p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-medium text-gray-900">
                          {student.user?.username}
                        </h3>
                        {unresolvedCount > 0 && (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            {unresolvedCount} needs attention
                          </span>
                        )}
                      </div>
                      
                      <div className="space-y-2 mb-4">
                        <p className="text-sm text-gray-500">
                          <span className="font-medium">Email:</span> {student.user?.email}
                        </p>
                        <p className="text-sm text-gray-500">
                          <span className="font-medium">Grade:</span> {student.grade_level}
                        </p>
                        <p className="text-sm text-gray-500">
                          <span className="font-medium">Class:</span> {student.class_info?.class_name || 'Not assigned'}
                        </p>
                      </div>

                      <div className="border-t pt-4">
                        <div className="flex justify-between text-sm">
                          <div className="text-center">
                            <p className="text-gray-500">Total Incidents</p>
                            <p className="font-semibold text-gray-900">{studentToxicTexts.length}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-gray-500">Unresolved</p>
                            <p className="font-semibold text-red-600">{unresolvedCount}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-gray-500">Resolved</p>
                            <p className="font-semibold text-green-600">{resolvedCount}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 text-4xl mb-4">👨‍👩‍👧‍👦</div>
                <p className="text-gray-500">No children registered yet</p>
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
                {toxicTexts.slice(0, 10).map((toxicText) => (
                  <div key={toxicText.toxic_text_id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <span className="text-lg mr-2">
                            {getSeverityIcon(toxicText.severity_level)}
                          </span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(toxicText.severity_level)}`}>
                            {toxicText.severity_level.toUpperCase()}
                          </span>
                          {toxicText.is_resolved && (
                            <span className="ml-2 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              RESOLVED
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-900 mb-1">
                          <span className="font-medium">Child:</span> {toxicText.student?.username || 'Unknown'}
                        </p>
                        <p className="text-sm text-gray-500 mb-1">
                          <span className="font-medium">Class:</span> {toxicText.class_info?.class_name || 'Unknown'}
                        </p>
                        <p className="text-sm text-gray-500 mb-1">
                          <span className="font-medium">Detected:</span> {new Date(toxicText.detected_at).toLocaleDateString()}
                        </p>
                        {toxicText.is_resolved && toxicText.resolved_at && (
                          <p className="text-sm text-gray-500">
                            <span className="font-medium">Resolved:</span> {new Date(toxicText.resolved_at).toLocaleDateString()}
                          </p>
                        )}
                        {toxicText.resolution_notes && (
                          <p className="text-sm text-gray-600 mt-2 p-2 bg-gray-50 rounded">
                            <span className="font-medium">Resolution Notes:</span> {toxicText.resolution_notes}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 text-4xl mb-4">✅</div>
                <p className="text-gray-500">No toxic texts detected for your children</p>
                <p className="text-sm text-gray-400 mt-2">Great job keeping them safe online!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParentDashboardPage;
