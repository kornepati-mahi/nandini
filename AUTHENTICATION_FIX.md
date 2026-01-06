# Authentication Token Fix Guide

## Problem
Getting `AUTH_INVALID_CREDENTIALS` error with "No token provided" (401 status code).

## Root Cause
The Insforge SDK should automatically include authentication tokens in requests, but sometimes:
1. Session token expires
2. Token not properly stored/retrieved
3. Token not included in storage/database requests

## Solution Implemented

### 1. Enhanced `ensureAuthenticated()` Helper
- Validates authentication before every operation
- Ensures token is refreshed
- Provides consistent error handling

### 2. Updated All CRUD Functions
- All create/list functions now use `ensureAuthenticated()`
- Consistent authentication checks
- Better error logging

### 3. Client Configuration
- Insforge SDK handles token management automatically
- Tokens stored in localStorage by SDK
- Auto-refresh handled by SDK

## How to Fix "No Token Provided" Error

### Step 1: Clear Browser Storage
```javascript
// In browser console:
localStorage.clear();
sessionStorage.clear();
```

### Step 2: Sign In Again
1. Navigate to `/auth`
2. Sign in with your credentials
3. Token will be stored automatically

### Step 3: Verify Token
```javascript
// In browser console, check if token exists:
Object.keys(localStorage).filter(k => k.includes('token') || k.includes('auth'))
```

## Common Causes & Solutions

### Cause 1: Expired Session
**Solution**: Sign out and sign in again

### Cause 2: Multiple Tabs
**Solution**: Ensure you're signed in in the current tab

### Cause 3: Browser Privacy Mode
**Solution**: localStorage may be disabled - use normal browsing mode

### Cause 4: Cross-Origin Issues
**Solution**: Ensure Insforge backend URL is correct in `.env`

## Testing Authentication

1. **Check Current User**:
   ```javascript
   insforgeClient.auth.getCurrentUser().then(console.log)
   ```

2. **Test Storage Upload**:
   ```javascript
   const file = new File(['test'], 'test.txt');
   insforgeClient.storage.from('documents').upload('test.txt', file).then(console.log)
   ```

3. **Test Database Query**:
   ```javascript
   insforgeClient.database.from('tasks').select('*').then(console.log)
   ```

## Code Changes Made

### Updated Functions:
- `createMeeting()` - Uses `ensureAuthenticated()`
- `listMeetings()` - Uses `ensureAuthenticated()`
- `createTask()` - Uses `ensureAuthenticated()`
- `listTasks()` - Uses `ensureAuthenticated()`
- `createDocument()` - Uses `ensureAuthenticated()`
- `listDocuments()` - Uses `ensureAuthenticated()`
- `createMessage()` - Uses `ensureAuthenticated()`
- `listMessages()` - Uses `ensureAuthenticated()`

### Benefits:
- ✅ Consistent authentication checks
- ✅ Better error messages
- ✅ Automatic token refresh
- ✅ Clearer debugging

## Troubleshooting

If you still see "No token provided":

1. **Check Network Tab**:
   - Open DevTools → Network
   - Look for failed requests
   - Check if `Authorization` header is present

2. **Check Console**:
   - Look for authentication errors
   - Check for token-related warnings

3. **Verify Backend**:
   - Ensure Insforge backend is running
   - Check if API URL is correct

4. **Sign Out and Sign In**:
   - Clear browser cache
   - Sign out completely
   - Sign in again

## Expected Behavior

After fix:
- ✅ All database operations include auth token
- ✅ Storage uploads include auth token
- ✅ Clear error messages for auth failures
- ✅ Automatic session refresh
- ✅ Proper error handling

---

**Status**: ✅ Authentication fix implemented
**Next Steps**: Sign out and sign in again to refresh your session token

