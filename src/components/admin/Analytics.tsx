import { useState, useEffect } from 'react';
import { supabase, FeedbackForm } from '../../lib/supabase';
import { BarChart3, Users, MessageSquare, TrendingUp } from 'lucide-react';

type FormStats = {
  form: FeedbackForm;
  responseCount: number;
  averageRatings: { [questionId: string]: { question: string; average: number } };
  textResponses: { question: string; answers: string[] }[];
};

export function Analytics() {
  const [forms, setForms] = useState<FeedbackForm[]>([]);
  const [selectedFormId, setSelectedFormId] = useState<string>('');
  const [stats, setStats] = useState<FormStats | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadForms();
  }, []);

  useEffect(() => {
    if (selectedFormId) {
      loadFormStats(selectedFormId);
    }
  }, [selectedFormId]);

  const loadForms = async () => {
    const { data } = await supabase
      .from('feedback_forms')
      .select('*')
      .in('status', ['active', 'closed'])
      .order('created_at', { ascending: false });

    if (data) {
      setForms(data);
      if (data.length > 0 && !selectedFormId) {
        setSelectedFormId(data[0].id);
      }
    }
  };

  const loadFormStats = async (formId: string) => {
    setLoading(true);

    const { data: form } = await supabase
      .from('feedback_forms')
      .select('*')
      .eq('id', formId)
      .single();

    if (!form) {
      setLoading(false);
      return;
    }

    const { data: responses } = await supabase
      .from('feedback_responses')
      .select('id')
      .eq('form_id', formId);

    const responseCount = responses?.length || 0;

    const { data: questions } = await supabase
      .from('form_questions')
      .select('*')
      .eq('form_id', formId)
      .order('order_index');

    const averageRatings: { [questionId: string]: { question: string; average: number } } = {};
    const textResponses: { question: string; answers: string[] }[] = [];

    if (questions) {
      for (const question of questions) {
        const { data: answers } = await supabase
          .from('question_answers')
          .select('rating_value, answer_value')
          .eq('question_id', question.id);

        if (question.question_type === 'rating' && answers) {
          const ratings = answers.filter((a) => a.rating_value).map((a) => a.rating_value!);
          if (ratings.length > 0) {
            const avg = ratings.reduce((sum, val) => sum + val, 0) / ratings.length;
            averageRatings[question.id] = {
              question: question.question_text,
              average: avg,
            };
          }
        } else if (question.question_type === 'text' && answers) {
          const texts = answers
            .filter((a) => a.answer_value && a.answer_value.trim())
            .map((a) => a.answer_value!);
          if (texts.length > 0) {
            textResponses.push({
              question: question.question_text,
              answers: texts,
            });
          }
        }
      }
    }

    setStats({
      form,
      responseCount,
      averageRatings,
      textResponses,
    });
    setLoading(false);
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <span
            key={star}
            className={`text-lg ${star <= Math.round(rating) ? 'text-yellow-400' : 'text-gray-300'}`}
          >
            ★
          </span>
        ))}
        <span className="ml-2 text-sm text-gray-600">({rating.toFixed(2)})</span>
      </div>
    );
  };

  if (forms.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No active or closed forms available for analytics.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Feedback Analytics</h2>
        <select
          value={selectedFormId}
          onChange={(e) => setSelectedFormId(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {forms.map((form) => (
            <option key={form.id} value={form.id}>
              {form.title}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading analytics...</div>
      ) : stats ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Users className="text-blue-600" size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Responses</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.responseCount}</p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-green-100 rounded-lg">
                  <TrendingUp className="text-green-600" size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Average Rating</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {Object.values(stats.averageRatings).length > 0
                      ? (
                          Object.values(stats.averageRatings).reduce(
                            (sum, r) => sum + r.average,
                            0
                          ) / Object.values(stats.averageRatings).length
                        ).toFixed(2)
                      : 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <MessageSquare className="text-purple-600" size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Text Responses</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats.textResponses.reduce((sum, tr) => sum + tr.answers.length, 0)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {Object.keys(stats.averageRatings).length > 0 && (
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <BarChart3 size={20} />
                Rating Questions
              </h3>
              <div className="space-y-4">
                {Object.values(stats.averageRatings).map((rating, index) => (
                  <div key={index} className="border-b border-gray-100 pb-4 last:border-0">
                    <p className="text-gray-700 mb-2">{rating.question}</p>
                    {renderStars(rating.average)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {stats.textResponses.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <MessageSquare size={20} />
                Text Responses
              </h3>
              <div className="space-y-6">
                {stats.textResponses.map((tr, index) => (
                  <div key={index}>
                    <h4 className="font-medium text-gray-900 mb-3">{tr.question}</h4>
                    <div className="space-y-2">
                      {tr.answers.map((answer, ansIndex) => (
                        <div
                          key={ansIndex}
                          className="bg-gray-50 p-3 rounded-lg text-gray-700 text-sm"
                        >
                          {answer}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {stats.responseCount === 0 && (
            <div className="text-center py-12 text-gray-500">
              No responses yet for this form.
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
