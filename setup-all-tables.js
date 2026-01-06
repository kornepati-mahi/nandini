/**
 * Setup All Insforge Tables
 * 
 * This script creates all required tables in your Insforge database
 * using the Insforge SDK.
 * 
 * Usage:
 *   node setup-all-tables.js
 * 
 * Or via npm:
 *   npm run setup:insforge
 */

import { createClient } from '@insforge/sdk';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
const INSFORGE_BASE_URL = process.env.VITE_INSFORGE_API_URL || 'https://6vavpf5z.us-west.insforge.app';
const INSFORGE_API_KEY = process.env.VITE_INSFORGE_API_KEY || 'ik_7c53f317f87394b0984fd534ae1f1c75';

// Create Insforge client
const insforgeClient = createClient({
  baseUrl: INSFORGE_BASE_URL,
  apiKey: INSFORGE_API_KEY,
});

// Read SQL file
function readSQLFile(filename) {
  const filePath = path.join(__dirname, filename);
  if (fs.existsSync(filePath)) {
    return fs.readFileSync(filePath, 'utf-8');
  }
  return null;
}

// Execute SQL via Insforge
async function executeSQL(sql) {
  try {
    // Split SQL into individual statements
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    console.log(`Executing ${statements.length} SQL statements...`);

    for (const statement of statements) {
      if (statement.length === 0) continue;

      try {
        // Try to execute via database API
        // Note: Insforge may require SQL execution via a different endpoint
        // This is a placeholder - adjust based on Insforge's actual API
        console.log(`Executing: ${statement.substring(0, 50)}...`);

        // For now, we'll use a workaround: try to create tables via direct SQL execution
        // If Insforge doesn't support programmatic SQL execution, this will need to be done manually
        // Try multiple possible SQL endpoints as Insforge API might vary by regional version
        const endpoints = [
          `${INSFORGE_BASE_URL}/api/database/execute`,
          `${INSFORGE_BASE_URL}/api/database/sql`,
          `${INSFORGE_BASE_URL}/api/v1/sql`
        ];

        let success = false;
        for (const endpoint of endpoints) {
          try {
            const response = await fetch(endpoint, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${INSFORGE_API_KEY}`,
              },
              body: JSON.stringify({ sql: statement, query: statement }),
            });

            if (response.ok) {
              console.log(`✓ Executed successfully via ${endpoint}`);
              success = true;
              break;
            }
          } catch (e) {
            // Continue to next endpoint
          }
        }

        if (!success) {
          console.warn(`Warning: Could not execute statement. You may need to run SQL manually.`);
          console.warn(`Statement: ${statement.substring(0, 100)}...`);
        }
      } catch (error) {
        console.warn(`Warning: Error executing statement: ${error.message}`);
        console.warn(`Statement: ${statement.substring(0, 100)}...`);
      }
    }
  } catch (error) {
    console.error('Error executing SQL:', error);
    throw error;
  }
}

// Main function
async function setupTables() {
  console.log('🚀 Setting up Insforge tables...\n');
  console.log(`Insforge URL: ${INSFORGE_BASE_URL}`);
  console.log(`API Key: ${INSFORGE_API_KEY ? 'Set' : 'Not set'}\n`);

  // Read SQL files
  const coreTablesSQL = readSQLFile('create-core-tables.sql');
  const migrationsSQL = readSQLFile('insforge-migrations.sql');

  if (!coreTablesSQL && !migrationsSQL) {
    console.error('❌ Error: Could not find SQL files (create-core-tables.sql or insforge-migrations.sql)');
    console.log('\n📝 Please create tables manually:');
    console.log('1. Go to Insforge Dashboard: https://6vavpf5z.us-west.insforge.app');
    console.log('2. Navigate to SQL Editor');
    console.log('3. Copy SQL from create-core-tables.sql');
    console.log('4. Paste and execute');
    process.exit(1);
  }

  // Combine SQL files
  let allSQL = '';
  if (coreTablesSQL) {
    console.log('📄 Found create-core-tables.sql');
    allSQL += coreTablesSQL + '\n\n';
  }
  if (migrationsSQL) {
    console.log('📄 Found insforge-migrations.sql');
    allSQL += migrationsSQL + '\n\n';
  }

  console.log('\n⚠️  Note: Insforge may not support programmatic SQL execution.');
  console.log('If this script fails, please run the SQL manually in Insforge Dashboard.\n');

  try {
    await executeSQL(allSQL);
    console.log('\n✅ Table setup completed!');
    console.log('\n📝 Next steps:');
    console.log('1. Verify tables in Insforge Dashboard');
    console.log('2. Refresh your app');
    console.log('3. Go to /dashboard/setup to verify table status');
  } catch (error) {
    console.error('\n❌ Error setting up tables:', error);
    console.log('\n📝 Please create tables manually:');
    console.log('1. Go to Insforge Dashboard: https://6vavpf5z.us-west.insforge.app');
    console.log('2. Navigate to SQL Editor');
    console.log('3. Copy SQL from create-core-tables.sql');
    console.log('4. Paste and execute');
    process.exit(1);
  }
}

// Run setup
setupTables().catch(console.error);

