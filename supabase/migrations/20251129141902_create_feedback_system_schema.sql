/*
  # Student Feedback and Evaluation System Schema

  ## Overview
  This migration creates the complete database schema for a student feedback system
  that allows administrators to create feedback forms and students to submit responses.

  ## New Tables

  ### 1. `profiles`
  User profiles extending Supabase auth.users
  - `id` (uuid, primary key, references auth.users)
  - `email` (text, not null)
  - `full_name` (text)
  - `role` (text, 'admin' or 'student', defaults to 'student')
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. `courses`
  Course catalog
  - `id` (uuid, primary key)
  - `name` (text, not null)
  - `code` (text, unique, not null)
  - `description` (text)
  - `instructor_id` (uuid, references profiles)
  - `created_by` (uuid, references profiles)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 3. `feedback_forms`
  Template forms created by admins
  - `id` (uuid, primary key)
  - `title` (text, not null)
  - `description` (text)
  - `form_type` (text: 'course', 'instructor', 'service')
  - `course_id` (uuid, optional reference to courses)
  - `status` (text: 'draft', 'active', 'closed', defaults to 'draft')
  - `created_by` (uuid, references profiles)
  - `start_date` (timestamptz)
  - `end_date` (timestamptz)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 4. `form_questions`
  Questions within feedback forms
  - `id` (uuid, primary key)
  - `form_id` (uuid, references feedback_forms)
  - `question_text` (text, not null)
  - `question_type` (text: 'rating', 'text', 'multiple_choice')
  - `options` (jsonb, for multiple choice questions)
  - `required` (boolean, defaults to true)
  - `order_index` (integer)
  - `created_at` (timestamptz)

  ### 5. `feedback_responses`
  Student responses to forms
  - `id` (uuid, primary key)
  - `form_id` (uuid, references feedback_forms)
  - `student_id` (uuid, references profiles)
  - `submitted_at` (timestamptz)
  - `is_anonymous` (boolean, defaults to false)

  ### 6. `question_answers`
  Individual answers to questions
  - `id` (uuid, primary key)
  - `response_id` (uuid, references feedback_responses)
  - `question_id` (uuid, references form_questions)
  - `answer_value` (text)
  - `rating_value` (integer, for rating questions)
  - `created_at` (timestamptz)

  ## Security
  - Enable RLS on all tables
  - Admins can create and manage all forms and view all responses
  - Students can submit responses and view aggregated results
  - Anonymous responses protect student identity when opted in
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'student')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  description text,
  instructor_id uuid REFERENCES profiles(id),
  created_by uuid REFERENCES profiles(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS feedback_forms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  form_type text NOT NULL CHECK (form_type IN ('course', 'instructor', 'service')),
  course_id uuid REFERENCES courses(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'closed')),
  created_by uuid REFERENCES profiles(id) NOT NULL,
  start_date timestamptz,
  end_date timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS form_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id uuid REFERENCES feedback_forms(id) ON DELETE CASCADE NOT NULL,
  question_text text NOT NULL,
  question_type text NOT NULL CHECK (question_type IN ('rating', 'text', 'multiple_choice')),
  options jsonb,
  required boolean DEFAULT true,
  order_index integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS feedback_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id uuid REFERENCES feedback_forms(id) ON DELETE CASCADE NOT NULL,
  student_id uuid REFERENCES profiles(id) NOT NULL,
  submitted_at timestamptz DEFAULT now(),
  is_anonymous boolean DEFAULT false
);

CREATE TABLE IF NOT EXISTS question_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  response_id uuid REFERENCES feedback_responses(id) ON DELETE CASCADE NOT NULL,
  question_id uuid REFERENCES form_questions(id) ON DELETE CASCADE NOT NULL,
  answer_value text,
  rating_value integer CHECK (rating_value >= 1 AND rating_value <= 5),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE form_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "All authenticated users can view courses"
  ON courses FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage courses"
  ON courses FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "All authenticated users can view active forms"
  ON feedback_forms FOR SELECT
  TO authenticated
  USING (status = 'active' OR created_by = auth.uid());

CREATE POLICY "Admins can manage forms"
  ON feedback_forms FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Users can view questions for accessible forms"
  ON form_questions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM feedback_forms
      WHERE feedback_forms.id = form_questions.form_id
      AND (feedback_forms.status = 'active' OR feedback_forms.created_by = auth.uid())
    )
  );

CREATE POLICY "Admins can manage questions"
  ON form_questions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Students can create own responses"
  ON feedback_responses FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Users can view own responses"
  ON feedback_responses FOR SELECT
  TO authenticated
  USING (student_id = auth.uid() OR EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  ));

CREATE POLICY "Students can create answers for own responses"
  ON question_answers FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM feedback_responses
      WHERE feedback_responses.id = question_answers.response_id
      AND feedback_responses.student_id = auth.uid()
    )
  );

CREATE POLICY "Users can view answers for accessible responses"
  ON question_answers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM feedback_responses
      WHERE feedback_responses.id = question_answers.response_id
      AND (feedback_responses.student_id = auth.uid() OR EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
      ))
    )
  );

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_courses_instructor ON courses(instructor_id);
CREATE INDEX IF NOT EXISTS idx_feedback_forms_status ON feedback_forms(status);
CREATE INDEX IF NOT EXISTS idx_feedback_forms_course ON feedback_forms(course_id);
CREATE INDEX IF NOT EXISTS idx_form_questions_form ON form_questions(form_id);
CREATE INDEX IF NOT EXISTS idx_feedback_responses_form ON feedback_responses(form_id);
CREATE INDEX IF NOT EXISTS idx_feedback_responses_student ON feedback_responses(student_id);
CREATE INDEX IF NOT EXISTS idx_question_answers_response ON question_answers(response_id);