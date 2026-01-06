# Fix Insforge Connection

## ✅ Problem

The Insforge MCP tool shows "not connected" or connection issues.

## 🔧 Quick Fix

### Step 1: Verify Environment Variables

Check your `.env` file has:
```env
VITE_INSFORGE_API_URL=https://cnyssbz5.us-east.insforge.app
VITE_INSFORGE_API_KEY=ik_f5331d67a4cbd30c0bbced0d56eaa60e
```

### Step 2: Restart Dev Server

After verifying `.env` file:
```bash
# Stop current server (Ctrl+C)
npm run dev
```

Or if npm doesn't work:
```bash
D:\NodeJS\npm.cmd run dev
```

### Step 3: Test Connection

1. **Open your app**: `http://localhost:8080`
2. **Go to** `/auth` page
3. **Try signing in** - this will test the connection
4. **Check browser console** - should see connection logs

### Step 4: Verify MCP Tool Connection

For the MCP tool in Cursor:
1. **Check MCP settings** - Make sure Insforge MCP is enabled
2. **Verify API URL** - Should be: `https://cnyssbz5.us-east.insforge.app`
3. **Verify API Key** - Should be: `ik_f5331d67a4cbd30c0bbced0d56eaa60e`

## 🔍 Connection Test

Run this to test the connection:
```bash
node test-insforge-connection.js
```

Or if you have dotenv installed:
```bash
npm install dotenv
node test-insforge-connection.js
```

## 📋 Troubleshooting

### Issue: "Not connected" in MCP Tools

**Solution:**
1. Check `.env` file has correct values
2. Restart dev server
3. Restart Cursor/IDE
4. Check MCP tool settings

### Issue: Connection timeout

**Solution:**
1. Check internet connection
2. Verify Insforge URL is correct: `https://cnyssbz5.us-east.insforge.app`
3. Check if Insforge service is up

### Issue: Authentication errors

**Solution:**
1. Sign in to your app at `/auth`
2. Check browser console for errors
3. Verify API key is correct

## ✅ Verification

After fixing:

1. ✅ **Dev server running** - `npm run dev` works
2. ✅ **Environment variables loaded** - Check `.env` file
3. ✅ **Can sign in** - Go to `/auth` and sign in
4. ✅ **No connection errors** - Check browser console
5. ✅ **MCP tool connected** - Shows connected in MCP Tools

## 📝 Files Reference

- **Connection Test**: `test-insforge-connection.js`
- **Insforge Config**: `src/integrations/insforge.ts`
- **Environment File**: `.env`
- **MCP Config**: Check Cursor MCP settings

---

**Status**: ✅ Connection configuration ready  
**Next**: Restart dev server and test connection  
**After**: MCP tool should show connected!

