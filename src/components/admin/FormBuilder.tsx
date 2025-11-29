import { useState, useEffect } from 'react';
import { supabase, FeedbackForm, FormQuestion, Course } from '../../lib/supabase';
import { ArrowLeft, Plus, Trash2, GripVertical } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

type FormBuilderProps = {
  formId?: string;
  onBack: () => void;
};

type QuestionForm = {
  question_text: string;
  question_type: 'rating' | 'text' | 'multiple_choice';
  options: string[];
  required: boolean;
};

export function FormBuilder({ formId, onBack }: FormBuilderProps) {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    form_type: 'course' as 'course' | 'instructor' | 'service',
    course_id: '',
    start_date: '',
    end_date: '',
  });
  const [questions, setQuestions] = useState<QuestionForm[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCourses();
    if (formId) {
      loadForm();
    }
  }, [formId]);

  const loadCourses = async () => {
    const { data } = await supabase.from('courses').select('*').order('name');
    if (data) setCourses(data);
  };

  const loadForm = async () => {
    if (!formId) return;

    const { data: form } = await supabase
      .from('feedback_forms')
      .select('*')
      .eq('id', formId)
      .single();

    if (form) {
      setFormData({
        title: form.title,
        description: form.description || '',
        form_type: form.form_type,
        course_id: form.course_id || '',
        start_date: form.start_date ? form.start_date.split('T')[0] : '',
        end_date: form.end_date ? form.end_date.split('T')[0] : '',
      });
    }

    const { data: questionsData } = await supabase
      .from('form_questions')
      .select('*')
      .eq('form_id', formId)
      .order('order_index');

    if (questionsData) {
      setQuestions(
        questionsData.map((q) => ({
          question_text: q.question_text,
          question_type: q.question_type,
          options: q.options || [],
          required: q.required,
        }))
      );
    }
  };

  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        question_text: '',
        question_type: 'rating',
        options: [],
        required: true,
      },
    ]);
  };

  const updateQuestion = (index: number, field: keyof QuestionForm, value: any) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], [field]: value };
    setQuestions(updated);
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      let currentFormId = formId;

      if (!currentFormId) {
        const { data: newForm, error: formError } = await supabase
          .from('feedback_forms')
          .insert({
            ...formData,
            course_id: formData.course_id || null,
            start_date: formData.start_date || null,
            end_date: formData.end_date || null,
            created_by: user?.id,
          })
          .select()
          .single();

        if (formError) throw formError;
        currentFormId = newForm.id;
      } else {
        const { error: updateError } = await supabase
          .from('feedback_forms')
          .update({
            ...formData,
            course_id: formData.course_id || null,
            start_date: formData.start_date || null,
            end_date: formData.end_date || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', currentFormId);

        if (updateError) throw updateError;

        await supabase.from('form_questions').delete().eq('form_id', currentFormId);
      }

      const questionsToInsert = questions.map((q, index) => ({
        form_id: currentFormId,
        question_text: q.question_text,
        question_type: q.question_type,
        options: q.question_type === 'multiple_choice' ? q.options : null,
        required: q.required,
        order_index: index,
      }));

      const { error: questionsError } = await supabase
        .from('form_questions')
        .insert(questionsToInsert);

      if (questionsError) throw questionsError;

      onBack();
    } catch (error) {
      console.error('Error saving form:', error);
      alert('Failed to save form');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={onBack}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-2xl font-bold text-gray-900">
          {formId ? 'Edit Form' : 'Create New Form'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
          <h3 className="font-semibold text-gray-900">Form Details</h3>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Form Title
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Form Type
              </label>
              <select
                value={formData.form_type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    form_type: e.target.value as 'course' | 'instructor' | 'service',
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="course">Course Evaluation</option>
                <option value="instructor">Instructor Evaluation</option>
                <option value="service">Institutional Service</option>
              </select>
            </div>

            {formData.form_type === 'course' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Course
                </label>
                <select
                  value={formData.course_id}
                  onChange={(e) => setFormData({ ...formData, course_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select a course</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} - {course.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Date
              </label>
              <input
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Date
              </label>
              <input
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-gray-900">Questions</h3>
            <button
              type="button"
              onClick={addQuestion}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus size={18} />
              Add Question
            </button>
          </div>

          {questions.map((question, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-3">
              <div className="flex items-start gap-3">
                <GripVertical className="text-gray-400 mt-2" size={20} />
                <div className="flex-1 space-y-3">
                  <input
                    type="text"
                    required
                    placeholder="Enter your question"
                    value={question.question_text}
                    onChange={(e) => updateQuestion(index, 'question_text', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={question.question_type}
                      onChange={(e) =>
                        updateQuestion(
                          index,
                          'question_type',
                          e.target.value as 'rating' | 'text' | 'multiple_choice'
                        )
                      }
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="rating">Rating (1-5)</option>
                      <option value="text">Text Response</option>
                      <option value="multiple_choice">Multiple Choice</option>
                    </select>

                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={question.required}
                        onChange={(e) => updateQuestion(index, 'required', e.target.checked)}
                      />
                      <span className="text-sm text-gray-700">Required</span>
                    </label>
                  </div>

                  {question.question_type === 'multiple_choice' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Options (comma-separated)
                      </label>
                      <input
                        type="text"
                        placeholder="Option 1, Option 2, Option 3"
                        value={question.options.join(', ')}
                        onChange={(e) =>
                          updateQuestion(
                            index,
                            'options',
                            e.target.value.split(',').map((o) => o.trim())
                          )
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeQuestion(index)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}

          {questions.length === 0 && (
            <p className="text-center py-8 text-gray-500">
              No questions yet. Add your first question to get started.
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving || questions.length === 0}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving...' : formId ? 'Update Form' : 'Create Form'}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
