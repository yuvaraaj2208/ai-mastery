-- AI Mastery Complete Database Schema (Fresh Install Reference)
-- For existing databases, run supabase-migration.sql instead.

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255),
  role VARCHAR(20) DEFAULT 'user', -- user | editor | admin
  tier VARCHAR(20) DEFAULT 'trial', -- trial | basic | pro | vip
  trial_until TIMESTAMPTZ,
  subscription_status VARCHAR(30) DEFAULT 'trialing',
  dodo_customer_id VARCHAR(255),
  dodo_subscription_id VARCHAR(255),
  billing_cycle VARCHAR(20) DEFAULT 'monthly',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  email VARCHAR(255),
  name VARCHAR(255),
  amount_paid DECIMAL(12, 2) NOT NULL DEFAULT 0,
  currency VARCHAR(10) DEFAULT 'USD',
  dodo_payment_id VARCHAR(255),
  dodo_subscription_id VARCHAR(255),
  tier VARCHAR(20),
  billing_cycle VARCHAR(20) DEFAULT 'monthly',
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS content_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type VARCHAR(20) NOT NULL, -- tip | prompt | template
  title VARCHAR(255) NOT NULL,
  description TEXT,
  difficulty VARCHAR(20) DEFAULT 'beginner',
  tier_required VARCHAR(20) DEFAULT 'basic',
  tags TEXT[] DEFAULT '{}',
  rating DECIMAL(3, 2) DEFAULT 4.8,
  view_count INT DEFAULT 0,
  content_status VARCHAR(20) DEFAULT 'published',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tips_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID UNIQUE NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  reading_time VARCHAR(50) DEFAULT '5 min read',
  hook TEXT,
  key_insight TEXT,
  full_text TEXT,
  step_1 TEXT,
  step_2 TEXT,
  step_3 TEXT,
  example_text TEXT,
  tools_mentioned TEXT[] DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS prompts_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID UNIQUE NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  use_case TEXT,
  prompt_text TEXT NOT NULL,
  example_input TEXT,
  example_output TEXT,
  variation_1 TEXT,
  variation_2 TEXT,
  variation_3 TEXT,
  tools_compatible TEXT[] DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS templates_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID UNIQUE NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  template_type VARCHAR(100),
  time_saved VARCHAR(50),
  difficulty_to_use VARCHAR(50),
  customization_level VARCHAR(100),
  included_elements TEXT[] DEFAULT '{}',
  use_cases TEXT[] DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS content_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content_type VARCHAR(50),
  content_id VARCHAR(255),
  action VARCHAR(30) DEFAULT 'view',
  viewed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content_id UUID NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, content_id)
);

CREATE TABLE IF NOT EXISTS courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  tier_required VARCHAR(20) DEFAULT 'pro',
  difficulty VARCHAR(20) DEFAULT 'beginner',
  estimated_minutes INT DEFAULT 20,
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS course_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  order_index INT NOT NULL DEFAULT 1,
  title VARCHAR(255) NOT NULL,
  content_markdown TEXT NOT NULL,
  action_checklist JSONB DEFAULT '[]'::jsonb,
  playground_prompt TEXT,
  quiz_question TEXT,
  quiz_options JSONB DEFAULT '[]'::jsonb,
  quiz_answer_index INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_course_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS prompt_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  prompt_id UUID,
  prompt_title VARCHAR(255),
  rendered_prompt TEXT NOT NULL,
  output_text TEXT NOT NULL,
  provider VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agent_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_name VARCHAR(255),
  task_type VARCHAR(100),
  task_data JSONB,
  status VARCHAR(50) DEFAULT 'pending',
  result JSONB,
  executed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_content_items_type_status ON content_items(content_type, content_status);
CREATE INDEX IF NOT EXISTS idx_content_views_user_id ON content_views(user_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_prompt_runs_user_id ON prompt_runs(user_id);
