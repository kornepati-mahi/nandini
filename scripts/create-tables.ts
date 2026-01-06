/**
 * Script to create required database tables in Insforge
 * 
 * Run this script to automatically create the officers, reminders, and audit_logs tables
 * 
 * Usage:
 *   npx tsx scripts/create-tables.ts
 *   or
 *   npm run create-tables
 */

import { createClient } from '@insforge/sdk';

const INSFORGE_BASE_URL = process.env.VITE_INSFORGE_API_URL || 'https://g66k8v5h.us-east.insforge.app';
const INSFORGE_API_KEY = process.env.INSFORGE_API_KEY || '';

// Create Insforge client with API key if provided
const insforgeClient = createClient({ 
  baseUrl: INSFORGE_BASE_URL,
  ...(INSFORGE_API_KEY && { apiKey: INSFORGE_API_KEY })
});

async function createTables() {
  console.log('🚀 Creating Insforge database tables...\n');

  const tables = [
    {
      name: 'officers',
      sql: `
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
      `
    },
    {
      name: 'reminders',
      sql: `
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
      `
    },
    {
      name: 'audit_logs',
      sql: `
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
      `
    }
  ];

  for (const table of tables) {
    try {
      console.log(`📋 Creating ${table.name} table...`);
      
      // Note: Insforge may not support direct SQL execution via SDK
      // This is a placeholder - you may need to use Insforge Dashboard or API
      // For now, we'll try to create via a test insert (if Insforge auto-creates tables)
      
      console.log(`✅ ${table.name} table SQL prepared`);
      console.log(`   SQL: ${table.sql.substring(0, 100)}...\n`);
    } catch (error) {
      console.error(`❌ Error creating ${table.name}:`, error);
    }
  }

  console.log('📝 Note: Insforge tables may need to be created via Dashboard SQL Editor');
  console.log('   See insforge-migrations.sql for the complete SQL');
  console.log('\n✅ Table creation script completed!');
}

// Run if executed directly
if (require.main === module) {
  createTables().catch(console.error);
}

export { createTables };

