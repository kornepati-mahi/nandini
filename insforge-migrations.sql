-- Insforge Database Migration
-- Create tables for Phase 2 features: Officers, Reminders, Audit Logs
-- 
-- Note: These SQL statements are for reference. In Insforge, you can:
-- 1. Run these via Insforge Dashboard SQL Editor
-- 2. Or tables will auto-create on first insert (if Insforge supports auto-creation)
-- 
-- For Insforge, you may need to create these tables through the dashboard first.

-- ============================================
-- USERS TABLE
-- ============================================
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

-- ============================================
-- OFFICERS TABLE
-- ============================================
-- Stores government officer contacts for automatic WhatsApp messaging
CREATE TABLE IF NOT EXISTS officers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  role TEXT,
  department TEXT,
  designation TEXT,
  phone_number TEXT,
  whatsapp_number TEXT,
  email TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_officers_user_id ON officers(user_id);
CREATE INDEX IF NOT EXISTS idx_officers_name ON officers(name);
CREATE INDEX IF NOT EXISTS idx_officers_role ON officers(role);
CREATE INDEX IF NOT EXISTS idx_officers_active ON officers(is_active);

-- ============================================
-- REMINDERS TABLE
-- ============================================
-- Stores reminders for tasks and meetings
CREATE TABLE IF NOT EXISTS reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('task', 'meeting')),
  entity_id UUID NOT NULL,
  method TEXT NOT NULL CHECK (method IN ('push', 'sms', 'email', 'whatsapp')),
  scheduled_at TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for reminders
CREATE INDEX IF NOT EXISTS idx_reminders_user_id ON reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_reminders_entity ON reminders(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_reminders_scheduled ON reminders(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_reminders_status ON reminders(status);

-- ============================================
-- AUDIT_LOGS TABLE (if not exists)
-- ============================================
-- Stores audit trail for all actions
-- Note: This might already exist from previous migration
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('task', 'meeting', 'document', 'message')),
  entity_id UUID,
  action TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for audit logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);

-- ============================================
-- ENHANCE EXISTING TABLES (if needed)
-- ============================================

-- Add new columns to tasks table if they don't exist
-- Note: These should be added via ALTER TABLE, but Insforge might auto-handle JSON fields
-- Check your Insforge dashboard to ensure these fields exist:
-- - source_metadata (JSONB)
-- - raw_text (TEXT)
-- - lifecycle_status (TEXT)
-- - confidence_score (NUMERIC)
-- - parsed_actions (JSONB)
-- - sla_deadline (TIMESTAMPTZ)
-- - escalation_level (INTEGER)
-- - language (TEXT)
-- - suggested_by (TEXT)

-- Add new columns to meetings table if they don't exist
-- Check your Insforge dashboard to ensure these fields exist:
-- - participants (JSONB)
-- - reminders (JSONB)
-- - audit_trail (JSONB)
-- - created_by (UUID)
-- - status (TEXT) - should include 'confirmed' option

-- Add new columns to documents table if they don't exist
-- Check your Insforge dashboard to ensure these fields exist:
-- - extracted_text (TEXT)
-- - entities (JSONB)
-- - actions (JSONB)
-- - routing_suggestions (JSONB)
-- - confidence_score (NUMERIC)
-- - language (TEXT)

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================
-- Note: Insforge may handle RLS automatically, but if you need to set it up:

-- Officers: Users can only see/edit their own officers
-- ALTER TABLE officers ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Users can manage their own officers"
--   ON officers FOR ALL
--   USING (auth.uid() = user_id);

-- Reminders: Users can only see/edit their own reminders
-- ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Users can manage their own reminders"
--   ON reminders FOR ALL
--   USING (auth.uid() = user_id);

-- Audit Logs: Users can only see their own audit logs (read-only)
-- ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Users can view their own audit logs"
--   ON audit_logs FOR SELECT
--   USING (auth.uid() = user_id);
-- CREATE POLICY "Users can insert their own audit logs"
--   ON audit_logs FOR INSERT
--   WITH CHECK (auth.uid() = user_id);

