-- Add Missing Columns to Existing Tables
-- 
-- Run this SQL in Insforge Dashboard SQL Editor to add new columns
-- to existing tables (tasks, meetings, documents) that were created
-- before the enhanced schema was added.

-- ============================================
-- ADD COLUMNS TO TASKS TABLE
-- ============================================
-- Add new columns to existing tasks table

ALTER TABLE tasks 
ADD COLUMN IF NOT EXISTS source_metadata JSONB,
ADD COLUMN IF NOT EXISTS raw_text TEXT,
ADD COLUMN IF NOT EXISTS lifecycle_status TEXT CHECK (lifecycle_status IN ('received', 'parsed', 'acknowledged', 'assigned', 'completed', 'cancelled')),
ADD COLUMN IF NOT EXISTS confidence_score NUMERIC,
ADD COLUMN IF NOT EXISTS parsed_actions JSONB,
ADD COLUMN IF NOT EXISTS sla_deadline TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS escalation_level INTEGER,
ADD COLUMN IF NOT EXISTS language TEXT CHECK (language IN ('en', 'te', 'mixed')),
ADD COLUMN IF NOT EXISTS suggested_by TEXT;

-- ============================================
-- ADD COLUMNS TO MEETINGS TABLE
-- ============================================
-- Add new columns to existing meetings table

ALTER TABLE meetings 
ADD COLUMN IF NOT EXISTS participants JSONB,
ADD COLUMN IF NOT EXISTS reminders JSONB,
ADD COLUMN IF NOT EXISTS audit_trail JSONB,
ADD COLUMN IF NOT EXISTS created_by UUID;

-- Update status to support 'confirmed' if needed
-- Note: You may need to drop and recreate the CHECK constraint if it exists
-- ALTER TABLE meetings DROP CONSTRAINT IF EXISTS meetings_status_check;
-- ALTER TABLE meetings ADD CONSTRAINT meetings_status_check 
--   CHECK (status IN ('scheduled', 'confirmed', 'completed', 'cancelled'));

-- ============================================
-- ADD COLUMNS TO DOCUMENTS TABLE
-- ============================================
-- Add new columns to existing documents table

ALTER TABLE documents 
ADD COLUMN IF NOT EXISTS extracted_text TEXT,
ADD COLUMN IF NOT EXISTS entities JSONB,
ADD COLUMN IF NOT EXISTS actions JSONB,
ADD COLUMN IF NOT EXISTS routing_suggestions JSONB,
ADD COLUMN IF NOT EXISTS confidence_score NUMERIC,
ADD COLUMN IF NOT EXISTS language TEXT CHECK (language IN ('en', 'te', 'mixed'));

-- ============================================
-- CREATE NEW TABLES (if not exists)
-- ============================================

-- Officers table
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

CREATE INDEX IF NOT EXISTS idx_officers_user_id ON officers(user_id);
CREATE INDEX IF NOT EXISTS idx_officers_name ON officers(name);
CREATE INDEX IF NOT EXISTS idx_officers_role ON officers(role);
CREATE INDEX IF NOT EXISTS idx_officers_active ON officers(is_active);

-- Reminders table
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

CREATE INDEX IF NOT EXISTS idx_reminders_user_id ON reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_reminders_entity ON reminders(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_reminders_scheduled ON reminders(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_reminders_status ON reminders(status);

-- Audit logs table (may already exist)
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('task', 'meeting', 'document', 'message')),
  entity_id UUID,
  action TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);

