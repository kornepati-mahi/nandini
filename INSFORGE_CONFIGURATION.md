# Insforge Configuration

## Updated Configuration

Your Insforge instance has been configured with:

- **API Base URL**: `https://cnyssbz5.us-east.insforge.app`
- **API Key**: `ik_f5331d67a4cbd30c0bbced0d56eaa60e`

## Environment Variables

Create a `.env` file in the project root with:

```env
# Insforge Backend API URL
VITE_INSFORGE_API_URL=https://cnyssbz5.us-east.insforge.app

# Insforge API Key (optional - may be needed for admin operations)
VITE_INSFORGE_API_KEY=ik_f5331d67a4cbd30c0bbced0d56eaa60e

# WhatsApp Business API (Optional)
# VITE_WHATSAPP_API_KEY=your_access_token_here
# VITE_WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id_here
```

## Code Updates

The Insforge client has been updated to:
- Use the correct API base URL (`https://cnyssbz5.us-east.insforge.app`)
- Support API key if provided via environment variable
- Default to the new URL if no environment variable is set

## Next Steps

1. **Create `.env` file** (if not exists) with the values above
2. **Restart dev server** (`npm run dev`)
3. **Create tables** using one of these methods:
   - Use Database Setup page: `/dashboard/setup`
   - Run SQL in Insforge Dashboard: `https://cnyssbz5.us-east.insforge.app`
   - Use SQL from `insforge-migrations.sql`

## Insforge Install Command

If you want to use the Insforge CLI tool:

```bash
npx @insforge/install --client cursor --env API_KEY=ik_f5331d67a4cbd30c0bbced0d56eaa60e --env API_BASE_URL=https://cnyssbz5.us-east.insforge.app
```

This may help set up tables automatically if Insforge supports it.

## Verification

After creating tables:
1. Go to `/dashboard/setup` in your app
2. Click "Refresh" to check table status
3. All tables should show "Exists" status

---

**Status**: ✅ Configuration updated to use correct Insforge instance  
**URL**: `https://cnyssbz5.us-east.insforge.app`  
**API Key**: Configured (if needed)

