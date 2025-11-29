import { useState, useEffect } from 'react';
import { supabase, FeedbackForm } from '../../lib/supabase';
import { FileText, CheckCircle, Clock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { FeedbackFormView } from './FeedbackFormView';

export function FeedbackList() {
  const { user } = useAuth();
  const [forms, setForms] = useState<FeedbackForm[]>([]);
  const [completedFormIds, setCompletedFormIds] = useState<Set<string>>(new Set());
  const [selectedForm, setSelectedForm] = useState<FeedbackForm | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadForms();
  }, [user]);

  const loadForms = async () => {
    const { data: activeForms } = await supabase
      .from('feedback_forms')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (activeForms) {
      setForms(activeForms);

      const { data: responses } = await supabase
        .from('feedback_responses')
        .select('form_id')
        .eq('student_id', user?.id);

      if (responses) {
        setCompletedFormIds(new Set(responses.map((r) => r.form_id)));
      }
    }
    setLoading(false);
  };

  const handleFormCompleted = () => {
    setSelectedForm(null);
    loadForms();
  };

  if (selectedForm) {
    return (
      <FeedbackFormView
        form={selectedForm}
        onBack={() => setSelectedForm(null)}
        onComplete={handleFormCompleted}
      />
    );
  }

  if (loading) {
    return <div className="text-center py-12 text-gray-500">Loading feedback forms...</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Available Feedback Forms</h2>

      <div className="grid gap-4">
        {forms.map((form) => {
          const isCompleted = completedFormIds.has(form.id);
          return (
            <div
              key={form.id}
              className={`border rounded-lg p-6 transition-all ${
                isCompleted
                  ? 'bg-green-50 border-green-200'
                  : 'bg-white border-gray-200 hover:shadow-md cursor-pointer'
              }`}
              onClick={() => !isCompleted && setSelectedForm(form)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <FileText className={isCompleted ? 'text-green-600' : 'text-gray-400'} size={20} />
                    <h3 className="text-lg font-semibold text-gray-900">{form.title}</h3>
                  </div>
                  {form.description && (
                    <p className="text-gray-600 mb-3">{form.description}</p>
                  )}
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span className="capitalize">{form.form_type} Evaluation</span>
                    {form.end_date && (
                      <span className="flex items-center gap-1">
                        <Clock size={14} />
                        Due: {new Date(form.end_date).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  {isCompleted ? (
                    <div className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-lg font-medium">
                      <CheckCircle size={18} />
                      Completed
                    </div>
                  ) : (
                    <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                      Start Survey
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {forms.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No active feedback forms at the moment.
        </div>
      )}
    </div>
  );
}
