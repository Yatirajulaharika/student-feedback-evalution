import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { FeedbackList } from './FeedbackList';
import { AggregatedResults } from './AggregatedResults';
import { LogOut, FileText, BarChart3 } from 'lucide-react';

type TabType = 'feedback' | 'results';

export function StudentDashboard() {
  const { profile, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('feedback');

  const tabs = [
    { id: 'feedback' as TabType, label: 'Give Feedback', icon: FileText },
    { id: 'results' as TabType, label: 'View Results', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <FileText className="text-blue-600" size={28} />
              <div>
                <h1 className="text-xl font-bold text-gray-900">Student Feedback</h1>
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
            {activeTab === 'feedback' && <FeedbackList />}
            {activeTab === 'results' && <AggregatedResults />}
          </div>
        </div>
      </div>
    </div>
  );
}
