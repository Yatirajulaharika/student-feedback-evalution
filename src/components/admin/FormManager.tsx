import { useState, useEffect } from 'react';
import { supabase, FeedbackForm, Course } from '../../lib/supabase';
import { Plus, Edit2, Trash2, Eye, EyeOff, FileText } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { FormBuilder } from './FormBuilder';

export function FormManager() {
  const { user } = useAuth();
  const [forms, setForms] = useState<FeedbackForm[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewForm, setShowNewForm] = useState(false);
  const [selectedForm, setSelectedForm] = useState<string | null>(null);

  useEffect(() => {
    loadForms();
    loadCourses();
  }, []);

  const loadForms = async () => {
    const { data, error } = await supabase
      .from('feedback_forms')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setForms(data);
    }
    setLoading(false);
  };

  const loadCourses = async () => {
    const { data } = await supabase
      .from('courses')
      .select('*')
      .order('name');

    if (data) {
      setCourses(data);
    }
  };

  const updateFormStatus = async (formId: string, status: 'draft' | 'active' | 'closed') => {
    const { error } = await supabase
      .from('feedback_forms')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', formId);

    if (!error) {
      loadForms();
    }
  };

  const deleteForm = async (formId: string) => {
    if (!confirm('Are you sure you want to delete this form?')) return;

    const { error } = await supabase
      .from('feedback_forms')
      .delete()
      .eq('id', formId);

    if (!error) {
      loadForms();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'closed':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  if (selectedForm) {
    return (
      <FormBuilder
        formId={selectedForm}
        onBack={() => {
          setSelectedForm(null);
          loadForms();
        }}
      />
    );
  }

  if (showNewForm) {
    return (
      <FormBuilder
        onBack={() => {
          setShowNewForm(false);
          loadForms();
        }}
      />
    );
  }

  if (loading) {
    return <div className="text-center py-12 text-gray-500">Loading forms...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Feedback Forms</h2>
        <button
          onClick={() => setShowNewForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={18} />
          Create Form
        </button>
      </div>

      <div className="grid gap-4">
        {forms.map((form) => (
          <div
            key={form.id}
            className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <FileText className="text-gray-400" size={20} />
                  <h3 className="text-lg font-semibold text-gray-900">{form.title}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(form.status)}`}>
                    {form.status}
                  </span>
                </div>
                {form.description && (
                  <p className="text-gray-600 mb-3">{form.description}</p>
                )}
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span className="capitalize">Type: {form.form_type}</span>
                  {form.start_date && (
                    <span>Start: {new Date(form.start_date).toLocaleDateString()}</span>
                  )}
                  {form.end_date && (
                    <span>End: {new Date(form.end_date).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedForm(form.id)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  title="Edit form"
                >
                  <Edit2 size={18} />
                </button>
                {form.status === 'draft' && (
                  <button
                    onClick={() => updateFormStatus(form.id, 'active')}
                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                    title="Activate form"
                  >
                    <Eye size={18} />
                  </button>
                )}
                {form.status === 'active' && (
                  <button
                    onClick={() => updateFormStatus(form.id, 'closed')}
                    className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                    title="Close form"
                  >
                    <EyeOff size={18} />
                  </button>
                )}
                <button
                  onClick={() => deleteForm(form.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Delete form"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {forms.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No forms yet. Create your first feedback form to get started.
        </div>
      )}
    </div>
  );
}
