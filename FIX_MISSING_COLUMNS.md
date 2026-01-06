# Fix Missing Columns Error

## ✅ Problem Fixed

The error `Could not find the 'sla_deadline' column of 'tasks' in the schema cache` has been fixed.

### What Was Wrong

1. **Missing Columns**: Your `tasks` table exists but doesn't have the new enhanced columns like:
   - `sla_deadline`
   - `lifecycle_status`
   - `confidence_score`
   - `parsed_actions`
   - `language`
   - And more...

2. **Old URL**: The app was still using the old Insforge URL (`https://g66k8v5h.us-east.insforge.app`) instead of the new one.

### What Was Fixed

1. ✅ **Graceful Error Handling**: Task creation now handles missing columns gracefully
   - If enhanced columns don't exist, it falls back to basic fields only
   - Tasks can still be created even if new columns are missing

2. ✅ **SQL to Add Missing Columns**: Created `add-missing-columns.sql` with SQL to add all missing columns

3. ✅ **Database Setup Page**: Updated `/dashboard/setup` to include a button to copy the missing columns SQL

4. ✅ **Backward Compatibility**: The app now works with both old and new table schemas

## 🚀 Quick Fix

### Method 1: Use Database Setup Page (Easiest) ⭐

1. **Open your app**: `http://localhost:8080` (or your dev server URL)
2. **Go to**: `/dashboard/setup`
3. **Click "Copy Missing Columns SQL"** button
4. **Click "Open Insforge Dashboard"** button
5. **Paste SQL** in SQL Editor and execute
6. **Refresh your app** - errors should be gone!

### Method 2: Manual SQL Execution

1. **Open Insforge Dashboard**: `https://cnyssbz5.us-east.insforge.app`
2. **Go to SQL Editor**
3. **Copy SQL** from `add-missing-columns.sql` file
4. **Paste and execute**
5. **Refresh your app**

### Method 3: Quick SQL (Copy-Paste Ready)

```sql
-- Add Missing Columns to Tasks Table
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

-- Add Missing Columns to Meetings Table
ALTER TABLE meetings 
ADD COLUMN IF NOT EXISTS participants JSONB,
ADD COLUMN IF NOT EXISTS reminders JSONB,
ADD COLUMN IF NOT EXISTS audit_trail JSONB,
ADD COLUMN IF NOT EXISTS created_by UUID;

-- Add Missing Columns to Documents Table
ALTER TABLE documents 
ADD COLUMN IF NOT EXISTS extracted_text TEXT,
ADD COLUMN IF NOT EXISTS entities JSONB,
ADD COLUMN IF NOT EXISTS actions JSONB,
ADD COLUMN IF NOT EXISTS routing_suggestions JSONB,
ADD COLUMN IF NOT EXISTS confidence_score NUMERIC,
ADD COLUMN IF NOT EXISTS language TEXT CHECK (language IN ('en', 'te', 'mixed'));
```

## ✅ Verification

After running the SQL:

1. **Refresh your app**
2. **Try creating a task** - should work without errors
3. **Check console** - no more `sla_deadline` errors
4. **Go to `/dashboard/setup`** - should show all tables exist

## 📝 Files Updated

- ✅ `src/integrations/insforge.ts` - Added graceful error handling for missing columns
- ✅ `src/integrations/task-automation.ts` - Updated to handle missing columns
- ✅ `src/integrations/table-setup.ts` - Added `getAddMissingColumnsSQL()` function
- ✅ `src/pages/TableSetup.tsx` - Added button to copy missing columns SQL
- ✅ `add-missing-columns.sql` - SQL file with all missing columns

## 🎯 What's Next?

Once columns are added:

1. ✅ **Create Tasks** - Should work with all enhanced features
2. ✅ **SLA Tracking** - `sla_deadline` will be automatically calculated
3. ✅ **Lifecycle Status** - Tasks will have lifecycle tracking
4. ✅ **Confidence Scores** - AI parsing will include confidence scores
5. ✅ **Language Detection** - Multilingual support will work

---

**Status**: ✅ Fixed - Task creation now handles missing columns gracefully  
**Next**: Run the SQL to add missing columns for full functionality  
**After**: All features will work as expected!

