import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { FormManager } from './FormManager';
import { Analytics } from './Analytics';
import { CourseManager } from './CourseManager';
import { LogOut, BarChart3, FileText, GraduationCap } from 'lucide-react';

type TabType = 'forms' | 'analytics' | 'courses';

export function AdminDashboard() {
  const { profile, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('forms');

  const tabs = [
    { id: 'forms' as TabType, label: 'Feedback Forms', icon: FileText },
    { id: 'analytics' as TabType, label: 'Analytics', icon: BarChart3 },
    { id: 'courses' as TabType, label: 'Courses', icon: GraduationCap },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <BarChart3 className="text-blue-600" size={28} />
              <div>
                <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>
                <p className="text-xs text-gray-500">Welcome, {profile?.full_name}</p>
              </div>
            </div>
            <button
              onClick={signOut}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <LogOut size={18} />
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="border-b border-gray-200">
            <div className="flex space-x-8 px-6">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <tab.icon size={18} />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'forms' && <FormManager />}
            {activeTab === 'analytics' && <Analytics />}
            {activeTab === 'courses' && <CourseManager />}
          </div>
        </div>
      </div>
    </div>
  );
}
