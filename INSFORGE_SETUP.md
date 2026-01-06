# Insforge Integration Setup

This application uses **Insforge** as the complete backend solution for all services.

## ✅ Insforge Services Used

### 1. **Authentication** (`insforgeClient.auth`)
- ✅ Sign Up (Email/Password)
- ✅ Sign In (Email/Password)
- ✅ OAuth (Google, GitHub)
- ✅ Profile Management
- ✅ Session Management
- ✅ Token Refresh

**Location**: `src/integrations/insforge.ts`  
**Usage**: `src/pages/Auth.tsx`

### 2. **Database** (`insforgeClient.database`)
- ✅ Meetings (Calendar)
- ✅ Tasks
- ✅ Documents
- ✅ Messages (Chat)
- ✅ User Profiles

**Location**: `src/integrations/insforge.ts`  
**CRUD Operations**: All database operations use Insforge

### 3. **Storage** (`insforgeClient.storage`)
- ✅ Document Uploads (`documents` bucket)
- ✅ Chat Attachments (`chat-attachments` bucket)
- ✅ File Management

**Location**: `src/integrations/insforge.ts`  
**Usage**: 
- `src/pages/Documents.tsx` - Document uploads
- `src/pages/Chat.tsx` - File attachments

### 4. **AI Services** (`insforgeClient.ai`)
- ✅ Document Analysis
- ✅ Schedule Suggestions
- ✅ Chat Completions (GPT-4o)

**Location**: `src/integrations/ai.ts`  
**Usage**: 
- `src/pages/Documents.tsx` - Document analysis
- `src/pages/Calendar.tsx` - AI scheduling

### 5. **API Keys Management**
- ✅ Environment Variables (`.env` file) - **Recommended for production**
- ✅ Browser localStorage - For development/testing
- ✅ Settings Page - UI for configuration

**Location**: `src/integrations/whatsapp-api.ts`  
**Note**: WhatsApp API keys are optional and stored in env vars or localStorage (not in Insforge database)

## Configuration

### Required Environment Variable

```env
VITE_INSFORGE_API_URL=https://g66k8v5h.us-east.insforge.app
```

### Optional Environment Variables (WhatsApp API)

```env
VITE_WHATSAPP_API_KEY=your_access_token
VITE_WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
VITE_WHATSAPP_BUSINESS_ACCOUNT_ID=your_business_account_id
VITE_WHATSAPP_WEBHOOK_TOKEN=your_webhook_token
```

## Insforge Client Setup

The Insforge client is configured in `src/integrations/insforge.ts`:

```typescript
import { createClient } from '@insforge/sdk';

const INSFORGE_BASE_URL = import.meta.env.VITE_INSFORGE_API_URL || 
  'https://g66k8v5h.us-east.insforge.app';

export const insforgeClient = createClient({ 
  baseUrl: INSFORGE_BASE_URL
});
```

## Usage Examples

### Authentication

```typescript
import { insforgeClient } from '@/integrations/insforge';

// Sign up
const { data, error } = await insforgeClient.auth.signUp({
  email: 'user@example.com',
  password: 'password123'
});

// Sign in
const { data, error } = await insforgeClient.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password123'
});

// OAuth
const { data, error } = await insforgeClient.auth.signInWithOAuth({
  provider: 'google',
  redirectTo: window.location.origin + '/auth'
});

// Get current user
const { data, error } = await insforgeClient.auth.getCurrentUser();

// Update profile
await insforgeClient.auth.setProfile({
  nickname: 'John Doe',
  bio: 'Software Engineer'
});
```

### Database Operations

```typescript
import { insforgeClient } from '@/integrations/insforge';

// Create
const { data, error } = await insforgeClient.database
  .from('meetings')
  .insert([{ title: 'Meeting', starts_at: '2025-01-01T10:00:00Z' }])
  .select()
  .single();

// Read
const { data, error } = await insforgeClient.database
  .from('meetings')
  .select('*')
  .eq('user_id', userId)
  .order('starts_at', { ascending: true });

// Update
const { data, error } = await insforgeClient.database
  .from('meetings')
  .update({ title: 'Updated Meeting' })
  .eq('id', meetingId)
  .select()
  .single();

// Delete
const { error } = await insforgeClient.database
  .from('meetings')
  .delete()
  .eq('id', meetingId);
```

### Storage Operations

```typescript
import { insforgeClient } from '@/integrations/insforge';

// Upload file
const { data, error } = await insforgeClient.storage
  .from('documents')
  .upload(`${Date.now()}-${file.name}`, file);

// Get file URL
const url = data?.url; // Public URL for the file

// Delete file
await insforgeClient.storage
  .from('documents')
  .remove([fileKey]);
```

### AI Operations

```typescript
import { insforgeClient } from '@/integrations/insforge';

// Chat completion
const completion = await insforgeClient.ai.chat.completions.create({
  model: 'openai/gpt-4o',
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: 'Hello!' }
  ],
  temperature: 0.7,
  maxTokens: 500
});
```

## Migration from Supabase

This application was migrated from Supabase to Insforge. The Supabase client files are kept for reference but are **not used**:

- ❌ `src/integrations/supabase/client.ts` - Not imported anywhere
- ❌ `src/integrations/supabase/types.ts` - Not used

**All services now use Insforge exclusively.**

## Security

- ✅ All API requests are authenticated via JWT tokens
- ✅ Tokens are stored securely in browser localStorage
- ✅ Row-Level Security (RLS) is handled by Insforge
- ✅ Storage buckets are protected by Insforge
- ✅ API keys are stored in environment variables (not in code)

## Storage Buckets

The application uses the following Insforge storage buckets:

1. **`documents`** - Document files (PDFs, DOC, etc.)
2. **`chat-attachments`** - Chat message attachments (images, files)

## Database Tables

All tables are managed by Insforge:

- `users` - User profiles (managed by Insforge Auth)
- `meetings` - Calendar meetings
- `tasks` - Tasks and instructions
- `documents` - Document records with AI analysis
- `messages` - Secure messaging

## Real-Time Updates

The application uses polling-based real-time updates (every 2 seconds) for:
- Meeting changes
- Task updates
- New messages
- Document status changes

**Future**: Can be enhanced with WebSocket-based real-time updates via Insforge.

## Troubleshooting

### Authentication Issues

If you see authentication errors:
1. Check `VITE_INSFORGE_API_URL` is set correctly
2. Verify Insforge backend is accessible
3. Check browser console for errors
4. Ensure tokens are not expired (auto-refresh should handle this)

### Storage Issues

If file uploads fail:
1. Verify authentication is working
2. Check storage bucket exists in Insforge
3. Verify file size limits
4. Check browser console for errors

### Database Issues

If database operations fail:
1. Verify authentication is working
2. Check table exists in Insforge
3. Verify RLS policies allow access
4. Check browser console for errors

## Support

For Insforge-specific issues, refer to:
- Insforge Documentation: https://docs.insforge.app
- Insforge SDK: `@insforge/sdk`

---

**Status**: ✅ All services configured to use Insforge  
**Last Updated**: Complete Insforge integration verified

