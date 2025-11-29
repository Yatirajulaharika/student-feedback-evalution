import { useState, useEffect } from 'react';
import { supabase, FeedbackForm, FormQuestion } from '../../lib/supabase';
import { ArrowLeft, Send } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

type FeedbackFormViewProps = {
  form: FeedbackForm;
  onBack: () => void;
  onComplete: () => void;
};

type Answer = {
  questionId: string;
  ratingValue?: number;
  answerValue?: string;
};

export function FeedbackFormView({ form, onBack, onComplete }: FeedbackFormViewProps) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<FormQuestion[]>([]);
  const [answers, setAnswers] = useState<Map<string, Answer>>(new Map());
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadQuestions();
  }, [form.id]);

  const loadQuestions = async () => {
    const { data } = await supabase
      .from('form_questions')
      .select('*')
      .eq('form_id', form.id)
      .order('order_index');

    if (data) {
      setQuestions(data);
      const initialAnswers = new Map<string, Answer>();
      data.forEach((q) => {
        initialAnswers.set(q.id, { questionId: q.id });
      });
      setAnswers(initialAnswers);
    }
    setLoading(false);
  };

  const updateAnswer = (questionId: string, field: 'ratingValue' | 'answerValue', value: any) => {
    const newAnswers = new Map(answers);
    const current = newAnswers.get(questionId) || { questionId };
    newAnswers.set(questionId, { ...current, [field]: value });
    setAnswers(newAnswers);
  };

  const validateAnswers = () => {
    for (const question of questions) {
      if (question.required) {
        const answer = answers.get(question.id);
        if (question.question_type === 'rating' && !answer?.ratingValue) {
          return false;
        }
        if (question.question_type === 'text' && !answer?.answerValue?.trim()) {
          return false;
        }
        if (question.question_type === 'multiple_choice' && !answer?.answerValue) {
          return false;
        }
      }
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateAnswers()) {
      alert('Please answer all required questions.');
      return;
    }

    setSubmitting(true);

    try {
      const { data: response, error: responseError } = await supabase
        .from('feedback_responses')
        .insert({
          form_id: form.id,
          student_id: user?.id,
          is_anonymous: isAnonymous,
        })
        .select()
        .single();

      if (responseError) throw responseError;

      const answersToInsert = Array.from(answers.values())
        .filter((answer) => answer.ratingValue || answer.answerValue)
        .map((answer) => ({
          response_id: response.id,
          question_id: answer.questionId,
          rating_value: answer.ratingValue || null,
          answer_value: answer.answerValue || null,
        }));

      const { error: answersError } = await supabase
        .from('question_answers')
        .insert(answersToInsert);

      if (answersError) throw answersError;

      onComplete();
    } catch (error) {
      console.error('Error submitting feedback:', error);
      alert('Failed to submit feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-500">Loading form...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={onBack}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{form.title}</h2>
          {form.description && <p className="text-gray-600 mt-1">{form.description}</p>}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-6">
          {questions.map((question, index) => (
            <div key={question.id} className="border-b border-gray-100 pb-6 last:border-0">
              <label className="block text-gray-900 font-medium mb-3">
                {index + 1}. {question.question_text}
                {question.required && <span className="text-red-500 ml-1">*</span>}
              </label>

              {question.question_type === 'rating' && (
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => updateAnswer(question.id, 'ratingValue', rating)}
                      className={`w-12 h-12 rounded-lg font-semibold transition-all ${
                        answers.get(question.id)?.ratingValue === rating
                          ? 'bg-blue-600 text-white scale-110'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {rating}
                    </button>
                  ))}
                  <div className="ml-4 text-sm text-gray-500 flex items-center">
                    <span>1 = Poor, 5 = Excellent</span>
                  </div>
                </div>
              )}

              {question.question_type === 'text' && (
                <textarea
                  value={answers.get(question.id)?.answerValue || ''}
                  onChange={(e) => updateAnswer(question.id, 'answerValue', e.target.value)}
                  rows={4}
                  required={question.required}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your response..."
                />
              )}

              {question.question_type === 'multiple_choice' && question.options && (
                <div className="space-y-2">
                  {question.options.map((option, optIndex) => (
                    <label
                      key={optIndex}
                      className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                      <input
                        type="radio"
                        name={question.id}
                        value={option}
                        checked={answers.get(question.id)?.answerValue === option}
                        onChange={(e) => updateAnswer(question.id, 'answerValue', e.target.value)}
                        required={question.required}
                        className="w-4 h-4 text-blue-600"
                      />
                      <span className="text-gray-700">{option}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded"
            />
            <span className="text-gray-700">Submit feedback anonymously</span>
          </label>
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              'Submitting...'
            ) : (
              <>
                <Send size={18} />
                Submit Feedback
              </>
            )}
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
