# Create Core Tables - Quick Guide

## ✅ Problem

Your application is showing errors because the core tables (`meetings`, `tasks`, `documents`) don't exist in your Insforge database.

## 🚀 Quick Fix

### Method 1: Use Database Setup Page (Easiest) ⭐

1. **Open your app**: `http://localhost:8080` (or your dev server URL)
2. **Go to**: `/dashboard/setup`
3. **Click "Refresh"** to check table status
4. **Click "Copy All SQL"** to copy all SQL statements (including core tables)
5. **Click "Open Insforge Dashboard"** to open the dashboard
6. **Paste SQL** in SQL Editor and execute
7. **Click "Refresh"** again to verify tables are created

### Method 2: Manual SQL Execution

1. **Open Insforge Dashboard**: `https://cnyssbz5.us-east.insforge.app`
2. **Log in** with your credentials
3. **Navigate to SQL Editor** (Database section)
4. **Copy SQL** from `create-core-tables.sql` file
5. **Paste and execute** the SQL
6. **Refresh your app** - errors should be gone!

### Method 3: Quick SQL (Copy-Paste Ready)

```sql
-- MEETINGS TABLE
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

-- TASKS TABLE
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

-- DOCUMENTS TABLE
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
```

## ✅ Verification

After creating the tables:

1. **Refresh your app** - errors should be gone
2. **Go to `/dashboard/setup`** - should show all tables exist
3. **Try creating a task** - should work without errors
4. **Try creating a meeting** - should work without errors
5. **Try uploading a document** - should work without errors

## 📝 Files Reference

- **Core Tables SQL**: `create-core-tables.sql`
- **Database Setup Page**: `/dashboard/setup` in your app
- **All Tables SQL**: Use "Copy All SQL" button in Database Setup page

## 🎯 What's Next?

Once core tables are created:

1. ✅ **Create Additional Tables** - Go to `/dashboard/setup` and create `officers`, `reminders`, `audit_logs` if needed
2. ✅ **Test Application** - Try creating tasks, meetings, and documents
3. ✅ **Add Officers** - Go to `/dashboard/officers` and add officer contacts
4. ✅ **Test Automation** - Create a task like "Call District CM on Nov 6" to test automatic WhatsApp sending

---

**Status**: ✅ SQL ready - just need to execute it  
**Next**: Run the SQL in Insforge Dashboard or use Database Setup page  
**After**: All errors should be resolved!

