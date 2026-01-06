# Quick Setup Guide - Create Insforge Tables

## Problem
You're seeing this error:
```
GET https://g66k8v5h.us-east.insforge.app/api/database/records/officers?... 404 (Not Found)
{code: '42P01', message: 'relation "public.officers" does not exist'}
```

## Solution: Create Tables in Insforge Dashboard

### Step 1: Access Insforge Dashboard

1. **Open Insforge Dashboard**
   - URL: `https://g66k8v5h.us-east.insforge.app` (or your instance URL)
   - Or use: `https://cnyssbz5.us-east.insforge.app` (if that's your instance)
   - Log in with your credentials

2. **Navigate to SQL Editor**
   - Look for "Database", "SQL", "Query Editor", or "Migrations" section
   - Click to open SQL Editor

### Step 2: Copy SQL Migration

Open the file `insforge-migrations.sql` in this project and copy the entire SQL content.

**Or use this SQL directly:**

```sql
-- Create officers table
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

-- Create reminders table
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

-- Create audit_logs table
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
```

### Step 3: Execute SQL

1. **Paste SQL** into the SQL Editor
2. **Click Execute** or **Run**
3. **Verify** tables are created (you should see success messages)

### Step 4: Set Up Row Level Security (RLS)

If Insforge requires RLS policies, add these:

```sql
-- Enable RLS on officers
ALTER TABLE officers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own officers"
  ON officers FOR ALL
  USING (auth.uid() = user_id);

-- Enable RLS on reminders
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own reminders"
  ON reminders FOR ALL
  USING (auth.uid() = user_id);

-- Enable RLS on audit_logs
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own audit logs"
  ON audit_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own audit logs"
  ON audit_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

### Step 5: Verify

1. **Refresh your app**
2. **Go to `/dashboard/officers`**
3. **Check** - The error should be gone
4. **Try adding an officer** - Should work now!

---

## Alternative: Use Database Setup Page

The app now includes a **Database Setup** page that helps you:

1. **Check table status** - See which tables exist
2. **Copy SQL** - One-click copy of SQL for each table
3. **Open Dashboard** - Direct link to Insforge Dashboard
4. **Verify** - Check if tables are created

**Access it:**
- Go to `/dashboard/setup` in your app
- Or click "Go to Database Setup" button on Officers page when table is missing

---

## Troubleshooting

### Can't find SQL Editor in Insforge Dashboard
- Look for "Database", "SQL", "Query", or "Migrations" section
- Check Insforge documentation for your instance
- Contact Insforge support if needed

### SQL execution fails
- Check for syntax errors
- Verify you have admin/owner permissions
- Make sure you're using PostgreSQL-compatible syntax

### Tables created but still getting errors
- Check table names match exactly (case-sensitive)
- Verify column names match the code
- Check RLS policies allow your user to access
- Refresh the app after creating tables

### Different Insforge instance URL
If your Insforge instance URL is different:
- Update `VITE_INSFORGE_API_URL` in `.env` file
- Or update `src/integrations/insforge.ts` with your URL

---

## Quick Reference

**Required Tables:**
- `officers` - Officer contacts
- `reminders` - Reminder records  
- `audit_logs` - Audit trail

**Error Code:** `42P01` = PostgreSQL "relation does not exist"

**Files:**
- `insforge-migrations.sql` - Complete SQL migration
- `CREATE_TABLES_INSTRUCTIONS.md` - Detailed instructions
- `/dashboard/setup` - Database Setup page in app

---

**After creating tables, refresh your app and everything should work!** ✅

