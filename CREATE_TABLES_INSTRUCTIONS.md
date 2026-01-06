# How to Create Tables in Insforge

## Problem
You're seeing this error:
```
GET https://g66k8v5h.us-east.insforge.app/api/database/records/officers?... 404 (Not Found)
{code: '42P01', message: 'relation "public.officers" does not exist'}
```

This means the `officers` table (and possibly `reminders` and `audit_logs`) doesn't exist in your Insforge database yet.

## Solution: Create Tables via Insforge Dashboard

### Step 1: Access Insforge Dashboard

1. Go to your Insforge instance: `https://g66k8v5h.us-east.insforge.app`
2. Log in to the Insforge Dashboard
3. Navigate to **Database** or **SQL Editor** section

### Step 2: Run SQL Migration

Copy and paste this SQL into the SQL Editor and execute:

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

-- Create indexes for officers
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

-- Create indexes for reminders
CREATE INDEX IF NOT EXISTS idx_reminders_user_id ON reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_reminders_entity ON reminders(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_reminders_scheduled ON reminders(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_reminders_status ON reminders(status);

-- Create audit_logs table (if not exists)
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('task', 'meeting', 'document', 'message')),
  entity_id UUID,
  action TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for audit_logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
```

### Step 3: Verify Tables Created

After running the SQL, verify that these tables exist:
- ✅ `officers`
- ✅ `reminders`
- ✅ `audit_logs`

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

### Step 5: Test

1. Refresh your app
2. Go to `/dashboard/officers`
3. Should load without errors (empty list if no officers)
4. Try adding an officer

---

## Alternative: If Insforge Auto-Creates Tables

Some Insforge instances auto-create tables on first insert. If that's the case:

1. The app will handle the error gracefully
2. Try creating an officer through the UI
3. If it still fails, use the SQL migration above

---

## Troubleshooting

### Error: "Permission denied"
- Check that you're logged in to Insforge Dashboard
- Verify you have admin/owner permissions
- Check RLS policies are set correctly

### Error: "Syntax error"
- Make sure you're using PostgreSQL syntax
- Check for typos in table/column names
- Verify Insforge supports all SQL features used

### Tables created but still getting errors
- Check table names match exactly (case-sensitive)
- Verify column names match the code
- Check RLS policies allow your user to access

### Can't find SQL Editor in Insforge Dashboard
- Look for "Database", "SQL", "Query", or "Migrations" section
- Check Insforge documentation for your instance
- Contact Insforge support if needed

---

## Quick Reference

**Required Tables:**
- `officers` - Officer contacts
- `reminders` - Reminder records
- `audit_logs` - Audit trail

**Error Code:** `42P01` = PostgreSQL "relation does not exist"

**Full SQL:** See `insforge-migrations.sql` file

---

**After creating tables, refresh your app and the errors should be gone!**

