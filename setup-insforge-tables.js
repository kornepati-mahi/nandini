/**
 * Insforge Table Setup Script
 * 
 * This script uses the Insforge API to create required tables.
 * 
 * Usage:
 *   node setup-insforge-tables.js
 * 
 * Or with environment variables:
 *   API_KEY=ik_f5331d67a4cbd30c0bbced0d56eaa60e API_BASE_URL=https://cnyssbz5.us-east.insforge.app node setup-insforge-tables.js
 */

const API_KEY = process.env.API_KEY || 'ik_7c53f317f87394b0984fd534ae1f1c75';
const API_BASE_URL = process.env.API_BASE_URL || 'https://6vavpf5z.us-west.insforge.app';

console.log('🚀 Insforge Table Setup Script\n');
console.log(`API Base URL: ${API_BASE_URL}\n`);

// SQL statements for creating tables
const sqlStatements = {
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

async function createTables() {
  console.log('📋 SQL Statements to Execute:\n');
  console.log('='.repeat(60));

  for (const [tableName, sql] of Object.entries(sqlStatements)) {
    console.log(`\n-- ${tableName.toUpperCase()} TABLE\n`);
    console.log(sql);
    console.log('\n' + '='.repeat(60));
  }

  console.log('\n\n📝 Instructions:');
  console.log('1. Go to Insforge Dashboard:', API_BASE_URL);
  console.log('2. Navigate to SQL Editor');
  console.log('3. Copy and paste the SQL statements above');
  console.log('4. Execute the SQL');
  console.log('5. Verify tables are created\n');

  console.log('💡 Note: Insforge may require manual table creation via Dashboard SQL Editor.');
  console.log('   The Insforge SDK typically doesn\'t support raw SQL execution for security reasons.\n');
}

// Run if executed directly
if (require.main === module) {
  createTables().catch(console.error);
}

module.exports = { createTables, sqlStatements };

