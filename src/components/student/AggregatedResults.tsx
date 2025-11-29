import { useState, useEffect } from 'react';
import { supabase, FeedbackForm } from '../../lib/supabase';
import { BarChart3, TrendingUp } from 'lucide-react';

type AggregatedData = {
  form: FeedbackForm;
  totalResponses: number;
  ratings: { question: string; average: number; count: number }[];
};

export function AggregatedResults() {
  const [forms, setForms] = useState<FeedbackForm[]>([]);
  const [selectedFormId, setSelectedFormId] = useState<string>('');
  const [results, setResults] = useState<AggregatedData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadForms();
  }, []);

  useEffect(() => {
    if (selectedFormId) {
      loadResults(selectedFormId);
    }
  }, [selectedFormId]);

  const loadForms = async () => {
    const { data } = await supabase
      .from('feedback_forms')
      .select('*')
      .in('status', ['active', 'closed'])
      .order('created_at', { ascending: false });

    if (data && data.length > 0) {
      setForms(data);
      setSelectedFormId(data[0].id);
    }
  };

  const loadResults = async (formId: string) => {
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

    const totalResponses = responses?.length || 0;

    const { data: questions } = await supabase
      .from('form_questions')
      .select('*')
      .eq('form_id', formId)
      .eq('question_type', 'rating')
      .order('order_index');

    const ratings: { question: string; average: number; count: number }[] = [];

    if (questions) {
      for (const question of questions) {
        const { data: answers } = await supabase
          .from('question_answers')
          .select('rating_value')
          .eq('question_id', question.id);

        if (answers) {
          const ratingValues = answers.filter((a) => a.rating_value).map((a) => a.rating_value!);
          if (ratingValues.length > 0) {
            const average = ratingValues.reduce((sum, val) => sum + val, 0) / ratingValues.length;
            ratings.push({
              question: question.question_text,
              average,
              count: ratingValues.length,
            });
          }
        }
      }
    }

    setResults({
      form,
      totalResponses,
      ratings,
    });
    setLoading(false);
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <span
            key={star}
            className={`text-xl ${star <= Math.round(rating) ? 'text-yellow-400' : 'text-gray-300'}`}
          >
            ★
          </span>
        ))}
      </div>
    );
  };

  if (forms.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No feedback results available yet.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Aggregated Feedback Results</h2>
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
        <div className="text-center py-12 text-gray-500">Loading results...</div>
      ) : results ? (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="text-blue-600" size={24} />
              <h3 className="text-lg font-semibold text-gray-900">Overall Statistics</h3>
            </div>
            <p className="text-gray-700">
              Total responses: <span className="font-bold text-blue-600">{results.totalResponses}</span>
            </p>
            {results.ratings.length > 0 && (
              <p className="text-gray-700 mt-1">
                Average rating:{' '}
                <span className="font-bold text-blue-600">
                  {(
                    results.ratings.reduce((sum, r) => sum + r.average, 0) / results.ratings.length
                  ).toFixed(2)}{' '}
                  / 5.0
                </span>
              </p>
            )}
          </div>

          {results.ratings.length > 0 ? (
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <BarChart3 size={20} />
                Question Ratings
              </h3>
              <div className="space-y-6">
                {results.ratings.map((rating, index) => (
                  <div key={index} className="border-b border-gray-100 pb-4 last:border-0">
                    <p className="text-gray-700 mb-3 font-medium">{rating.question}</p>
                    <div className="flex items-center gap-4">
                      {renderStars(rating.average)}
                      <span className="text-gray-600">
                        {rating.average.toFixed(2)} ({rating.count} responses)
                      </span>
                    </div>
                    <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{ width: `${(rating.average / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              No rating data available for this form yet.
            </div>
          )}

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm text-gray-600">
            <p>
              These results show aggregated data from all submitted feedback. Individual responses are
              kept confidential and anonymous responses are not attributed to any student.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
