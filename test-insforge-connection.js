/**
 * Test Insforge Connection
 * 
 * This script tests the connection to Insforge backend
 * 
 * Usage:
 *   node test-insforge-connection.js
 */

import { createClient } from '@insforge/sdk';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '.env') });

const INSFORGE_BASE_URL = process.env.VITE_INSFORGE_API_URL || 'https://6vavpf5z.us-west.insforge.app';
const INSFORGE_API_KEY = process.env.VITE_INSFORGE_API_KEY || 'ik_7c53f317f87394b0984fd534ae1f1c75';

console.log('🔍 Testing Insforge Connection...\n');
console.log(`API Base URL: ${INSFORGE_BASE_URL}`);
console.log(`API Key: ${INSFORGE_API_KEY ? 'Set' : 'Not set'}\n`);

// Create Insforge client
const insforgeClient = createClient({
  baseUrl: INSFORGE_BASE_URL,
  apiKey: INSFORGE_API_KEY,
});

// Test connection
async function testConnection() {
  try {
    console.log('📡 Testing connection to Insforge...\n');

    // Test 1: Check if we can reach the API
    console.log('Test 1: Checking API endpoint...');
    const healthCheck = await fetch(`${INSFORGE_BASE_URL}/health`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${INSFORGE_API_KEY}`,
      },
    }).catch(() => null);

    if (healthCheck && healthCheck.ok) {
      console.log('✅ API endpoint is reachable\n');
    } else {
      console.log('⚠️  Health check endpoint not available (this is OK)\n');
    }

    // Test 2: Try to get current user (requires auth)
    console.log('Test 2: Testing authentication...');
    try {
      const { data: userData, error: authError } = await insforgeClient.auth.getCurrentUser();
      if (authError) {
        console.log('⚠️  Not authenticated (this is OK if you haven\'t signed in yet)');
        console.log(`   Error: ${authError.message || authError}\n`);
      } else if (userData?.user) {
        console.log('✅ Authentication working!');
        console.log(`   User ID: ${userData.user.id}\n`);
      } else {
        console.log('⚠️  No user session (sign in to test full connection)\n');
      }
    } catch (error) {
      console.log('⚠️  Auth test failed (this is OK if not signed in)');
      console.log(`   Error: ${error.message}\n`);
    }

    // Test 3: Try to query a table (will fail if tables don't exist, but connection should work)
    console.log('Test 3: Testing database connection...');
    try {
      const { data, error } = await insforgeClient.database
        .from('meetings')
        .select('id')
        .limit(1);

      if (error) {
        const errorCode = error.code;
        const errorMessage = error.message || '';

        if (errorCode === '42P01' || errorMessage.includes('does not exist')) {
          console.log('✅ Database connection working!');
          console.log('⚠️  Tables don\'t exist yet (run SQL from ALL_TABLES_SQL.sql)\n');
        } else {
          console.log('⚠️  Database connection issue:');
          console.log(`   Error: ${errorMessage}\n`);
        }
      } else {
        console.log('✅ Database connection working!');
        console.log('✅ Tables exist!\n');
      }
    } catch (error) {
      console.log('⚠️  Database test failed');
      console.log(`   Error: ${error.message}\n`);
    }

    console.log('📋 Connection Test Summary:');
    console.log('   - API URL: ✅ Configured');
    console.log('   - API Key: ✅ Configured');
    console.log('   - Client: ✅ Initialized');
    console.log('\n💡 Next Steps:');
    console.log('   1. If tables don\'t exist, run SQL from ALL_TABLES_SQL.sql');
    console.log('   2. Sign in to your app to test full authentication');
    console.log('   3. Check /dashboard/setup to verify table status');

  } catch (error) {
    console.error('❌ Connection test failed:', error);
    console.log('\n🔧 Troubleshooting:');
    console.log('   1. Check your .env file has correct values');
    console.log('   2. Verify Insforge URL is correct: https://cnyssbz5.us-east.insforge.app');
    console.log('   3. Check API key is valid');
    console.log('   4. Restart dev server after changing .env');
  }
}

// Run test
testConnection().catch(console.error);

