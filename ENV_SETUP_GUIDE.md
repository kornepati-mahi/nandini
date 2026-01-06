# Environment Variables Setup Guide

## Quick Start

Create a `.env` file in the root directory with the following content:

```env
# Required: Insforge Backend Configuration
VITE_INSFORGE_API_URL=https://g66k8v5h.us-east.insforge.app

# Optional: Groq API for Document Intelligence
# Get your API key from: https://console.groq.com/keys
# This enables fast AI-powered document analysis using Groq's LLM
VITE_GROQ_API_KEY=your_groq_api_key_here

# Optional: WhatsApp Business API Configuration
# Leave empty to use Mock Mode (for development)

# WhatsApp Provider (meta or twilio)
VITE_WHATSAPP_PROVIDER=twilio

# For Meta WhatsApp Business API:
# WhatsApp Business API Access Token
# Get this from: Meta Business Suite → WhatsApp → API Setup → Access Token
VITE_WHATSAPP_API_KEY=your_access_token_here

# WhatsApp Phone Number ID
# Found in: Meta Business Suite → WhatsApp → API Setup → Phone Number ID
VITE_WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id_here

# WhatsApp Business Account ID (Optional)
# Found in: Meta Business Suite → Business Settings → Accounts
VITE_WHATSAPP_BUSINESS_ACCOUNT_ID=your_business_account_id_here

# Webhook Verify Token (Optional)
# Used to verify webhook requests from WhatsApp
# Create a secure random string for this
VITE_WHATSAPP_WEBHOOK_TOKEN=your_webhook_token_here

# For Twilio WhatsApp API:
# Twilio Account SID
# Get this from: Twilio Console → Account → Account SID
VITE_TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Twilio Auth Token
# Get this from: Twilio Console → Account → Auth Token
VITE_TWILIO_AUTH_TOKEN=your_auth_token_here

# Twilio WhatsApp Phone Number (format: whatsapp:+14155238886 or +14155238886)
# Get this from: Twilio Console → Phone Numbers → Manage → Active Numbers
VITE_WHATSAPP_PHONE_NUMBER_ID=whatsapp:+14155238886

# Twilio SMS Phone Number (Optional - for SMS fallback)
# Required if your WhatsApp number doesn't support SMS
# Get this from: Twilio Console → Phone Numbers → Buy a Number
VITE_TWILIO_SMS_NUMBER=+14155551234

# Twilio Messaging Service SID (Optional - alternative to SMS number)
# Use this instead of VITE_TWILIO_SMS_NUMBER if you have a Messaging Service
# Get this from: Twilio Console → Messaging → Services
VITE_TWILIO_MESSAGING_SERVICE_SID=MGxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

## Manual Setup Steps

### Step 1: Create `.env` File

**Windows (PowerShell):**
```powershell
cd "C:\Users\USER\Downloads\documentium-arc-main\documentium-arc-main"
New-Item -Path .env -ItemType File
```

**Windows (Command Prompt):**
```cmd
cd C:\Users\USER\Downloads\documentium-arc-main\documentium-arc-main
type nul > .env
```

**Mac/Linux:**
```bash
cd /path/to/project
touch .env
```

### Step 2: Add Content to `.env`

Open `.env` in your text editor and paste the configuration above, then:

- **For Development/Testing**: Leave WhatsApp variables empty (uses Mock Mode)
- **For Production**: Replace `your_access_token_here` etc. with your actual credentials

### Step 3: Restart Dev Server

After creating/updating `.env`, restart your development server:

```bash
npm run dev
```

## Configuration Modes

### Mock Mode (Default)
- No WhatsApp API key needed
- Uses simulated WhatsApp messages
- Perfect for development and testing
- Simply leave WhatsApp variables empty or don't create `.env`

### Production Mode
- Requires WhatsApp Business API credentials
- Connects to real WhatsApp Business API
- Fill in all WhatsApp variables in `.env`
- See `WHATSAPP_API_SETUP.md` for detailed setup instructions

## Priority Order

The app checks configuration in this order:

1. **Environment Variables** (`.env` file) - Highest priority, most secure
2. **Browser localStorage** (Settings page) - For development/testing
3. **Mock Mode** (default) - No configuration needed

## Security Notes

- ✅ `.env` file is automatically ignored by git (in `.gitignore`)
- ✅ Never commit `.env` file to version control
- ✅ Keep API keys secure and rotate them regularly
- ✅ Use different keys for development and production
- ✅ The `.env.example` template is safe to commit (no real values)

## Troubleshooting

### `.env` file not working?
1. Make sure file is named exactly `.env` (not `.env.txt` or `env`)
2. Ensure file is in the project root directory
3. Restart dev server after creating/updating `.env`
4. Check browser console for configuration logs

### Settings page shows "Using Environment Variables"?
- This means `.env` file is detected and active
- Settings fields will be read-only
- To change config, edit `.env` file and restart server

### Want to switch back to Mock Mode?
- Delete or comment out WhatsApp variables in `.env`
- Or delete `.env` file entirely
- Restart dev server

### SMS Fallback Not Working?
If you see error `21660` when SMS fallback is triggered:
1. **Get an SMS-capable number:**
   - Go to Twilio Console → Phone Numbers → Buy a Number
   - Purchase a number that supports SMS
   - Add to `.env`: `VITE_TWILIO_SMS_NUMBER=+14155551234`

2. **Or use a Messaging Service:**
   - Go to Twilio Console → Messaging → Services
   - Create a new Messaging Service
   - Add your phone numbers to the service
   - Add to `.env`: `VITE_TWILIO_MESSAGING_SERVICE_SID=MGxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`

3. **Restart your dev server** after adding the SMS configuration

## Example `.env` Files

### Development (Mock Mode)
```env
VITE_INSFORGE_API_URL=https://g66k8v5h.us-east.insforge.app
# WhatsApp variables left empty = Mock Mode
```

### Production
```env
VITE_INSFORGE_API_URL=https://g66k8v5h.us-east.insforge.app
VITE_WHATSAPP_API_KEY=EAAxxxxxxxxxxxxx
VITE_WHATSAPP_PHONE_NUMBER_ID=123456789012345
VITE_WHATSAPP_BUSINESS_ACCOUNT_ID=987654321098765
VITE_WHATSAPP_WEBHOOK_TOKEN=my_secure_random_token_12345
```

---

**Need Help?** See `ENV_VARIABLES.md` for detailed documentation.

