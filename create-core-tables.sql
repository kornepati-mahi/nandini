-- Create Core Tables for Insforge Database
-- Run this SQL in Insforge Dashboard SQL Editor to create the core tables
-- (meetings, tasks, documents) that are required for the application

-- ============================================
-- USERS TABLE
-- ============================================
-- Stores user profile data
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT,
  nickname TEXT,
  avatar_url TEXT,
  bio TEXT,
  role TEXT DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Enable RLS and add policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can see own profile" ON users FOR SELECT USING (id = auth.uid());
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (id = auth.uid());
CREATE POLICY "Users can insert own profile" ON users FOR INSERT WITH CHECK (id = auth.uid());

-- ============================================
-- MEETINGS TABLE
-- ============================================
-- Stores calendar meetings and schedules
CREATE TABLE IF NOT EXISTS meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  location TEXT,
  attendees TEXT[], -- Array of attendee names/emails
  priority TEXT CHECK (priority IN ('low', 'medium', 'high', 'senior')),
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'completed', 'cancelled')),
  ai_suggested BOOLEAN DEFAULT false,
  -- Enhanced fields
  participants JSONB, -- Array of participant objects {id, role, email}
  reminders JSONB, -- Array of reminder objects {method, offset_minutes}
  audit_trail JSONB, -- Array of audit log entries {event, by, ts}
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for meetings
CREATE INDEX IF NOT EXISTS idx_meetings_user_id ON meetings(user_id);
CREATE INDEX IF NOT EXISTS idx_meetings_starts_at ON meetings(starts_at);
CREATE INDEX IF NOT EXISTS idx_meetings_status ON meetings(status);
CREATE INDEX IF NOT EXISTS idx_meetings_priority ON meetings(priority);

-- ============================================
-- TASKS TABLE
-- ============================================
-- Stores tasks and instructions
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('whatsapp', 'email', 'manual', 'document', 'chat')),
  content TEXT NOT NULL,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  due_at TIMESTAMPTZ,
  assigned_to TEXT,
  reminder_at TIMESTAMPTZ,
  -- Enhanced fields
  source_metadata JSONB, -- Source metadata {type, from, message_id, etc.}
  raw_text TEXT, -- Original instruction text
  lifecycle_status TEXT CHECK (lifecycle_status IN ('received', 'parsed', 'acknowledged', 'assigned', 'completed', 'cancelled')),
  confidence_score NUMERIC, -- 0-1 confidence score
  parsed_actions JSONB, -- Array of parsed actions {action, object, assignee, due_date}
  sla_deadline TIMESTAMPTZ, -- SLA deadline
  escalation_level INTEGER, -- Escalation level
  language TEXT CHECK (language IN ('en', 'te', 'mixed')), -- Language detection
  suggested_by TEXT, -- AI pipeline identifier
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for tasks
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
CREATE INDEX IF NOT EXISTS idx_tasks_due_at ON tasks(due_at);
CREATE INDEX IF NOT EXISTS idx_tasks_source ON tasks(source);
CREATE INDEX IF NOT EXISTS idx_tasks_lifecycle_status ON tasks(lifecycle_status);

-- ============================================
-- DOCUMENTS TABLE
-- ============================================
-- Stores document records with AI analysis
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  storage_url TEXT,
  storage_key TEXT,
  file_type TEXT,
  file_size INTEGER,
  -- Enhanced fields
  extracted_text TEXT, -- OCR extracted text
  entities JSONB, -- Array of extracted entities {type, text, normalized}
  actions JSONB, -- Array of parsed actions {action, object, assignee, due_date}
  routing_suggestions JSONB, -- Array of routing suggestions
  confidence_score NUMERIC, -- 0-1 confidence score
  language TEXT CHECK (language IN ('en', 'te', 'mixed')), -- Language detection
  -- Legacy fields (for backward compatibility)
  analysis JSONB, -- Legacy analysis field (can store summary, etc.)
  routed_to TEXT,
  tags TEXT[],
  status TEXT DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'analyzing', 'analyzed', 'routed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for documents
CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_file_type ON documents(file_type);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents(created_at);

-- ============================================
-- MESSAGES TABLE
-- ============================================
-- Stores internal messages and chat history
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  recipient_id UUID,
  content TEXT NOT NULL,
  attachment_url TEXT,
  attachment_type TEXT,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'document', 'system')),
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for messages
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);

-- ============================================
-- NOTES
-- ============================================
-- After creating these tables, you may also want to:
-- 1. Create the additional tables (officers, reminders, audit_logs) from insforge-migrations.sql
-- 2. Add missing columns to existing tables using add-missing-columns.sql
-- 3. Set up Row Level Security (RLS) policies if needed

