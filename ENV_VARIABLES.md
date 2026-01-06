# Environment Variables Configuration Guide

## Overview

RTGS Assistant supports environment variables for secure configuration, especially for production deployments. Environment variables take **priority** over Settings page configuration.

## Configuration Priority

1. **Environment Variables** (`.env` file) - Highest priority, most secure
2. **Browser localStorage** (Settings page) - For development/testing
3. **Mock Mode** (default) - No configuration needed

## Environment Variables

### Required Variables

#### `VITE_INSFORGE_API_URL`
- **Description**: Insforge backend API URL
- **Default**: `https://g66k8v5h.us-east.insforge.app`
- **Example**: `VITE_INSFORGE_API_URL=https://your-instance.insforge.app`
- **Required**: Yes (or uses default)

### Optional Variables (AI Services)

#### `VITE_GROQ_API_KEY`
- **Description**: Groq API key for fast document intelligence and AI analysis
- **Where to get**: https://console.groq.com/keys
- **Format**: `gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`
- **Required**: No (falls back to Insforge AI if not set)
- **Benefits**: Faster document analysis using Groq's high-performance LLM

### Optional Variables (WhatsApp Business API)

#### `VITE_WHATSAPP_API_KEY`
- **Description**: WhatsApp Business API Access Token
- **Where to get**: Meta Business Suite → WhatsApp → API Setup → Access Token
- **Format**: `EAAxxxxxxxxxxxxx`
- **Required**: No (uses Mock Mode if not set)

#### `VITE_WHATSAPP_PHONE_NUMBER_ID`
- **Description**: WhatsApp Phone Number ID
- **Where to get**: Meta Business Suite → WhatsApp → API Setup
- **Format**: `123456789012345`
- **Required**: No (uses Mock Mode if not set)

#### `VITE_WHATSAPP_BUSINESS_ACCOUNT_ID`
- **Description**: WhatsApp Business Account ID
- **Where to get**: Meta Business Suite → Business Settings
- **Format**: `123456789012345`
- **Required**: No (optional)

#### `VITE_WHATSAPP_WEBHOOK_TOKEN`
- **Description**: Webhook verification token for security
- **Where to get**: Create your own secure token
- **Format**: Any secure string
- **Required**: No (optional, but recommended for production)

## Setup Instructions

### Step 1: Create `.env` File

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Open `.env` in your editor

### Step 2: Configure Variables

**Minimum Configuration** (Mock Mode):
```env
VITE_INSFORGE_API_URL=https://g66k8v5h.us-east.insforge.app
```

**Full Configuration** (Production with WhatsApp and Groq):
```env
VITE_INSFORGE_API_URL=https://g66k8v5h.us-east.insforge.app

# Groq API for Document Intelligence (Optional)
VITE_GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# WhatsApp Business API
VITE_WHATSAPP_API_KEY=EAAxxxxxxxxxxxxx
VITE_WHATSAPP_PHONE_NUMBER_ID=123456789012345
VITE_WHATSAPP_BUSINESS_ACCOUNT_ID=123456789012345
VITE_WHATSAPP_WEBHOOK_TOKEN=your_secure_token_here
```

### Step 3: Restart Development Server

After updating `.env`, restart your dev server:
```bash
npm run dev
```

## How It Works

### Environment Variable Detection

The app checks for environment variables in this order:

1. **At startup**: Checks `import.meta.env.VITE_*` variables
2. **In Settings**: Shows "Using Environment Variables" if detected
3. **In Tasks**: Shows production mode if env vars are set

### Settings Page Behavior

When environment variables are set:
- ✅ Fields show values (read-only)
- ✅ Green banner indicates env vars are active
- ✅ Save button disabled (config comes from `.env`)
- ✅ Mode toggle disabled (set by env vars)

### Development vs Production

**Development** (Mock Mode):
```env
# .env file - empty or minimal
VITE_INSFORGE_API_URL=https://g66k8v5h.us-east.insforge.app
# WhatsApp vars not set = Mock Mode
```

**Production** (Real API):
```env
# .env file - full configuration
VITE_INSFORGE_API_URL=https://your-instance.insforge.app
VITE_WHATSAPP_API_KEY=your_real_token
VITE_WHATSAPP_PHONE_NUMBER_ID=your_real_id
```

## Security Best Practices

### ✅ DO:

1. **Use `.env` for production**
   - More secure than localStorage
   - Not exposed in browser dev tools
   - Can be managed via deployment platform

2. **Add `.env` to `.gitignore`**
   ```gitignore
   .env
   .env.local
   .env.production
   ```

3. **Use `.env.example` as template**
   - Shows required variables
   - Without sensitive values
   - Safe to commit to version control

4. **Rotate API keys regularly**
   - Update `.env` file
   - Restart application
   - Verify connection

### ❌ DON'T:

1. **Never commit `.env` to git**
   - Contains sensitive credentials
   - Use `.env.example` instead

2. **Don't hardcode API keys**
   - Use environment variables
   - Or Settings page (development only)

3. **Don't expose keys in client code**
   - Already protected (VITE_* prefix)
   - But be aware they're in bundle

## Deployment Platforms

### Vercel

1. Go to Project Settings → Environment Variables
2. Add variables:
   - `VITE_INSFORGE_API_URL`
   - `VITE_WHATSAPP_API_KEY` (optional)
   - `VITE_WHATSAPP_PHONE_NUMBER_ID` (optional)
3. Redeploy

### Netlify

1. Go to Site Settings → Environment Variables
2. Add variables with `VITE_` prefix
3. Redeploy

### Docker

```dockerfile
# Dockerfile
ENV VITE_INSFORGE_API_URL=https://your-instance.insforge.app
ENV VITE_WHATSAPP_API_KEY=your_key

# Or use docker-compose.yml
environment:
  - VITE_INSFORGE_API_URL=https://your-instance.insforge.app
  - VITE_WHATSAPP_API_KEY=your_key
```

## Troubleshooting

### Environment Variables Not Loading

1. **Check `.env` file exists** in project root
2. **Restart dev server** after changes
3. **Verify variable names** start with `VITE_`
4. **Check for typos** in variable names

### Settings Show "Using Environment Variables"

- ✅ This is correct behavior
- Settings are read-only when env vars are set
- Update `.env` file to change configuration

### Mock Mode When API Key Set

1. Check both `VITE_WHATSAPP_API_KEY` AND `VITE_WHATSAPP_PHONE_NUMBER_ID` are set
2. Verify no typos in variable names
3. Restart dev server
4. Check browser console for warnings

## Files Reference

- `.env.example` - Template file (safe to commit)
- `.env` - Your actual config (DO NOT COMMIT)
- `src/integrations/whatsapp-api.ts` - Reads env vars
- `src/pages/Settings.tsx` - Shows env var status

## Example `.env` File

```env
# Insforge Backend (Required)
VITE_INSFORGE_API_URL=https://g66k8v5h.us-east.insforge.app

# Groq API for Document Intelligence (Optional)
# Get your API key from: https://console.groq.com/keys
# VITE_GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# WhatsApp Business API (Optional - leave empty for Mock Mode)
# Uncomment and fill these for production:
# VITE_WHATSAPP_API_KEY=EAAxxxxxxxxxxxxx
# VITE_WHATSAPP_PHONE_NUMBER_ID=123456789012345
# VITE_WHATSAPP_BUSINESS_ACCOUNT_ID=123456789012345
# VITE_WHATSAPP_WEBHOOK_TOKEN=your_secure_token
```

---

**Status**: ✅ Environment variable support implemented  
**Last Updated**: Production-ready `.env` configuration added

