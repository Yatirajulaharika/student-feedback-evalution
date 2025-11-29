import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: 'admin' | 'student';
  created_at: string;
  updated_at: string;
};

export type Course = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  instructor_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type FeedbackForm = {
  id: string;
  title: string;
  description: string | null;
  form_type: 'course' | 'instructor' | 'service';
  course_id: string | null;
  status: 'draft' | 'active' | 'closed';
  created_by: string;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
};

export type FormQuestion = {
  id: string;
  form_id: string;
  question_text: string;
  question_type: 'rating' | 'text' | 'multiple_choice';
  options: string[] | null;
  required: boolean;
  order_index: number;
  created_at: string;
};

export type FeedbackResponse = {
  id: string;
  form_id: string;
  student_id: string;
  submitted_at: string;
  is_anonymous: boolean;
};

export type QuestionAnswer = {
  id: string;
  response_id: string;
  question_id: string;
  answer_value: string | null;
  rating_value: number | null;
  created_at: string;
};
