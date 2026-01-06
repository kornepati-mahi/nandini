# Insforge Table Setup Guide

## Problem
If you're seeing errors like:
```
404: Table 'officers' does not exist
List officers error: Object
```

This means the required database tables haven't been created yet in your Insforge instance.

## Solution

### Option 1: Auto-Creation (Recommended)
Insforge may auto-create tables on first insert. Try creating an officer first through the UI. If it still fails, use Option 2.

### Option 2: Manual Creation via Insforge Dashboard

1. **Log in to Insforge Dashboard**
   - Go to your Insforge instance: `https://g66k8v5h.us-east.insforge.app` (or your instance URL)
   - Navigate to Database section

2. **Run SQL Migration**
   - Open SQL Editor in Insforge Dashboard
   - Copy and paste the SQL from `insforge-migrations.sql`
   - Execute the SQL statements

3. **Verify Tables Created**
   - Check that these tables exist:
     - `officers`
     - `reminders`
     - `audit_logs`

### Option 3: Insforge API/CLI (if available)
If Insforge provides API or CLI tools, you can create tables programmatically.

---

## Required Tables

### 1. `officers` Table
Stores government officer contacts for automatic WhatsApp messaging.

**Columns:**
- `id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key to users)
- `name` (TEXT, NOT NULL)
- `role` (TEXT) - e.g., "District CM", "CMO"
- `department` (TEXT)
- `designation` (TEXT)
- `phone_number` (TEXT)
- `whatsapp_number` (TEXT) - **Required for auto-messaging**
- `email` (TEXT)
- `is_active` (BOOLEAN, default: true)
- `created_at` (TIMESTAMPTZ)
- `updated_at` (TIMESTAMPTZ)

### 2. `reminders` Table
Stores reminders for tasks and meetings.

**Columns:**
- `id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key to users)
- `entity_type` (TEXT) - 'task' or 'meeting'
- `entity_id` (UUID)
- `method` (TEXT) - 'push', 'sms', 'email', 'whatsapp'
- `scheduled_at` (TIMESTAMPTZ)
- `sent_at` (TIMESTAMPTZ, nullable)
- `status` (TEXT) - 'pending', 'sent', 'failed'
- `retry_count` (INTEGER, default: 0)
- `created_at` (TIMESTAMPTZ)

### 3. `audit_logs` Table
Stores audit trail for all actions.

**Columns:**
- `id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key to users)
- `entity_type` (TEXT) - 'task', 'meeting', 'document', 'message'
- `entity_id` (UUID, nullable)
- `action` (TEXT, NOT NULL)
- `metadata` (JSONB, nullable)
- `created_at` (TIMESTAMPTZ)

---

## Enhanced Columns for Existing Tables

### `tasks` Table
Add these columns if they don't exist:
- `source_metadata` (JSONB) - Source metadata (type, from, message_id, etc.)
- `raw_text` (TEXT) - Original instruction text
- `lifecycle_status` (TEXT) - 'received', 'parsed', 'acknowledged', 'assigned', 'completed', 'cancelled'
- `confidence_score` (NUMERIC) - 0-1 confidence score
- `parsed_actions` (JSONB) - Array of parsed actions
- `sla_deadline` (TIMESTAMPTZ) - SLA deadline
- `escalation_level` (INTEGER) - Escalation level
- `language` (TEXT) - 'en', 'te', 'mixed'
- `suggested_by` (TEXT) - AI pipeline identifier

### `meetings` Table
Add these columns if they don't exist:
- `participants` (JSONB) - Array of participant objects
- `reminders` (JSONB) - Array of reminder objects
- `audit_trail` (JSONB) - Array of audit log entries
- `created_by` (UUID) - User who created the meeting
- `status` (TEXT) - Should support 'confirmed' in addition to existing values

### `documents` Table
Add these columns if they don't exist:
- `extracted_text` (TEXT) - OCR extracted text
- `entities` (JSONB) - Array of extracted entities
- `actions` (JSONB) - Array of parsed actions
- `routing_suggestions` (JSONB) - Array of routing suggestions
- `confidence_score` (NUMERIC) - 0-1 confidence score
- `language` (TEXT) - 'en', 'te', 'mixed'

---

## Quick Fix: Handle Missing Tables Gracefully

The code has been updated to handle missing tables gracefully:
- If `officers` table doesn't exist, it returns an empty array instead of crashing
- You'll see a warning in console: "Officers table does not exist yet"

**To fix:**
1. Create the `officers` table using the SQL above
2. Refresh the Officers page
3. You should now be able to add officers

---

## Testing

After creating tables:

1. **Test Officers Page**
   - Go to `/dashboard/officers`
   - Should load without errors (empty list if no officers)
   - Try adding an officer

2. **Test Task Creation**
   - Create a task mentioning an officer (e.g., "Call District CM")
   - Should automatically look up officer and send WhatsApp

3. **Test Conflict Detection**
   - Schedule meetings with overlapping times
   - Should detect conflicts

4. **Check Audit Logs**
   - Actions should be logged to `audit_logs` table

---

## Troubleshooting

### Error: "Table does not exist"
- Create the table using SQL migration
- Check table name matches exactly (case-sensitive in some databases)

### Error: "Permission denied"
- Check RLS policies are set correctly
- Verify user authentication

### Error: "Column does not exist"
- Add missing columns to existing tables
- Check column names match exactly

### Tables auto-created but empty
- This is normal if Insforge auto-creates tables
- Try inserting a record to verify structure

---

## Need Help?

If you're still having issues:
1. Check Insforge documentation for table creation
2. Verify Insforge instance is accessible
3. Check browser console for detailed error messages
4. Ensure authentication is working (user must be logged in)

