/**
 * Table Setup Utility
 * 
 * Helps create required tables in Insforge database
 * Since Insforge may require manual table creation, this provides
 * SQL statements and verification functions.
 */

import { insforgeClient } from './insforge';

export const REQUIRED_TABLES = ['users', 'meetings', 'tasks', 'documents', 'messages', 'officers', 'reminders', 'audit_logs'] as const;

export type TableStatus = {
  name: string;
  exists: boolean;
  error?: string;
};

/**
 * Check if a table exists by trying to query it
 */
export async function checkTableExists(tableName: string): Promise<boolean> {
  try {
    // Try to query the table with a limit of 0 (just check if it exists)
    const { error } = await insforgeClient.database
      .from(tableName)
      .select('*')
      .limit(0);

    if (error) {
      const errorCode = (error as { code?: string }).code;
      const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';

      // PostgreSQL error code 42P01 = relation does not exist
      if (errorCode === '42P01' || errorMessage.includes('does not exist') || errorMessage.includes('relation')) {
        return false;
      }
      // Other errors might mean table exists but has issues
      return true;
    }

    return true;
  } catch (error) {
    const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
    if (errorMessage.includes('does not exist') || errorMessage.includes('relation')) {
      return false;
    }
    return false;
  }
}

/**
 * Check status of all required tables
 */
export async function checkAllTables(): Promise<TableStatus[]> {
  const statuses: TableStatus[] = [];

  for (const tableName of REQUIRED_TABLES) {
    try {
      const exists = await checkTableExists(tableName);
      statuses.push({
        name: tableName,
        exists,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      statuses.push({
        name: tableName,
        exists: false,
        error: errorMessage,
      });
    }
  }

  return statuses;
}

/**
 * Get SQL for creating a specific table
 */
export function getTableSQL(tableName: string): string {
  const sqlMap: Record<string, string> = {
    users: `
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
    `.trim(),
    meetings: `
CREATE TABLE IF NOT EXISTS meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  location TEXT,
  attendees TEXT[],
  priority TEXT CHECK (priority IN ('low', 'medium', 'high', 'senior')),
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'completed', 'cancelled')),
  ai_suggested BOOLEAN DEFAULT false,
  participants JSONB,
  reminders JSONB,
  audit_trail JSONB,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meetings_user_id ON meetings(user_id);
CREATE INDEX IF NOT EXISTS idx_meetings_starts_at ON meetings(starts_at);
CREATE INDEX IF NOT EXISTS idx_meetings_status ON meetings(status);
CREATE INDEX IF NOT EXISTS idx_meetings_priority ON meetings(priority);
    `.trim(),

    tasks: `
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
  source_metadata JSONB,
  raw_text TEXT,
  lifecycle_status TEXT CHECK (lifecycle_status IN ('received', 'parsed', 'acknowledged', 'assigned', 'completed', 'cancelled')),
  confidence_score NUMERIC,
  parsed_actions JSONB,
  sla_deadline TIMESTAMPTZ,
  escalation_level INTEGER,
  language TEXT CHECK (language IN ('en', 'te', 'mixed')),
  suggested_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
CREATE INDEX IF NOT EXISTS idx_tasks_due_at ON tasks(due_at);
CREATE INDEX IF NOT EXISTS idx_tasks_source ON tasks(source);
CREATE INDEX IF NOT EXISTS idx_tasks_lifecycle_status ON tasks(lifecycle_status);
    `.trim(),

    documents: `
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  storage_url TEXT,
  storage_key TEXT,
  file_type TEXT,
  file_size INTEGER,
  extracted_text TEXT,
  entities JSONB,
  actions JSONB,
  routing_suggestions JSONB,
  confidence_score NUMERIC,
  language TEXT CHECK (language IN ('en', 'te', 'mixed')),
  analysis JSONB,
  routed_to TEXT,
  tags TEXT[],
  status TEXT DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'analyzing', 'analyzed', 'routed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_file_type ON documents(file_type);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents(created_at);
    `.trim(),
    messages: `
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

CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
    `.trim(),

    officers: `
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
    `.trim(),

    reminders: `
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
    `.trim(),

    audit_logs: `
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
    `.trim(),
  };

  return sqlMap[tableName] || '';
}

/**
 * Get all SQL for creating all required tables
 */
export function getAllTablesSQL(): string {
  return REQUIRED_TABLES.map(table => getTableSQL(table)).join('\n\n');
}

/**
 * Get SQL to add missing columns to existing tables
 */
export function getAddMissingColumnsSQL(): string {
  return `
-- Add Missing Columns to Existing Tables
-- Run this SQL to add new columns to existing tables (tasks, meetings, documents)

-- ============================================
-- ADD COLUMNS TO TASKS TABLE
-- ============================================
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
ALTER TABLE meetings 
ADD COLUMN IF NOT EXISTS participants JSONB,
ADD COLUMN IF NOT EXISTS reminders JSONB,
ADD COLUMN IF NOT EXISTS audit_trail JSONB,
ADD COLUMN IF NOT EXISTS created_by UUID;

-- ============================================
-- ADD COLUMNS TO DOCUMENTS TABLE
-- ============================================
ALTER TABLE documents 
ADD COLUMN IF NOT EXISTS extracted_text TEXT,
ADD COLUMN IF NOT EXISTS entities JSONB,
ADD COLUMN IF NOT EXISTS actions JSONB,
ADD COLUMN IF NOT EXISTS routing_suggestions JSONB,
ADD COLUMN IF NOT EXISTS confidence_score NUMERIC,
ADD COLUMN IF NOT EXISTS language TEXT CHECK (language IN ('en', 'te', 'mixed'));
`.trim();
}

/**
 * Copy SQL to clipboard (browser only)
 */
export async function copySQLToClipboard(sql: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    return false;
  }

  try {
    await navigator.clipboard.writeText(sql);
    return true;
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
}

