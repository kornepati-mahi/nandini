# Final Setup Steps - Create Insforge Tables

## ✅ Configuration Complete

Your Insforge configuration has been updated:
- **API Base URL**: `https://cnyssbz5.us-east.insforge.app`
- **API Key**: `ik_f5331d67a4cbd30c0bbced0d56eaa60e`

## 📋 Create Required Tables

The Insforge install command may have configured the client, but **tables still need to be created manually** via SQL.

### Method 1: Use Database Setup Page (Easiest) ⭐

1. **Open your app**: `http://localhost:8080` (or your dev server URL)
2. **Go to**: `/dashboard/setup`
3. **Click "Refresh"** to check table status
4. **Click "Copy All SQL"** to copy all SQL statements
5. **Click "Open Insforge Dashboard"** to open the dashboard
6. **Paste SQL** in SQL Editor and execute
7. **Click "Refresh"** again to verify tables are created

### Method 2: Manual SQL Execution

1. **Open Insforge Dashboard**: `https://cnyssbz5.us-east.insforge.app`
2. **Log in** with your credentials
3. **Navigate to SQL Editor** (Database section)
4. **Copy SQL** from `insforge-migrations.sql` file
5. **Paste and execute** the SQL
6. **Verify** tables are created

### Method 3: Quick SQL (Copy-Paste Ready)

```sql
-- OFFICERS TABLE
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

-- REMINDERS TABLE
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

-- AUDIT_LOGS TABLE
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

## ✅ Verification

After creating tables:

1. **Refresh your app**
2. **Go to** `/dashboard/officers`
3. **Should load** without errors (empty list if no officers)
4. **Try adding an officer** - should work!

Or use the **Database Setup page** at `/dashboard/setup` to verify all tables exist.

## 🎯 What's Next?

Once tables are created:

1. ✅ **Add Officers** - Go to `/dashboard/officers` and add officer contacts
2. ✅ **Create Tasks** - Tasks mentioning officers will auto-send WhatsApp
3. ✅ **Test Automation** - Create a task like "Call District CM on Nov 6"
4. ✅ **Check Audit Logs** - All actions are logged automatically

## 📝 Files Reference

- **SQL Migration**: `insforge-migrations.sql`
- **Setup Instructions**: `CREATE_TABLES_INSTRUCTIONS.md`
- **Quick Guide**: `QUICK_SETUP_GUIDE.md`
- **Configuration**: `INSFORGE_CONFIGURATION.md`
- **Database Setup Page**: `/dashboard/setup` in your app

---

**Status**: ✅ Configuration updated  
**Next**: Create tables using one of the methods above  
**After**: Refresh app and start using the features!

