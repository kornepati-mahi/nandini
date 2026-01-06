# WhatsApp Business API Setup Guide

## Error Code 133010: Account Not Registered

If you're seeing error code **133010: "Account not registered"**, this means your WhatsApp Business account or phone number ID is not properly registered with Meta's WhatsApp Business API.

## How to Fix Error 133010

### Step 1: Verify Your Meta Business Account

1. **Go to Meta Business Manager**: https://business.facebook.com
2. **Check Business Account Status**: Ensure your business account is verified
3. **Verify WhatsApp Business Account**: Make sure you have a WhatsApp Business Account linked

### Step 2: Register Your Phone Number

1. **Go to WhatsApp Business API Setup**:
   - Navigate to: https://business.facebook.com/settings/whatsapp-business-accounts
   - Or: Meta Business Suite → WhatsApp → Business Accounts

2. **Add/Verify Phone Number**:
   - Click "Add Phone Number" or "Verify Phone Number"
   - Enter your phone number: `+91 6301400137`
   - Verify via SMS or call
   - Wait for verification (can take a few minutes)

3. **Get Phone Number ID**:
   - After verification, go to your WhatsApp Business Account
   - Find your phone number
   - Copy the **Phone Number ID** (e.g., `843416002194625`)

### Step 3: Get Your API Credentials

1. **Get Access Token**:
   - Go to: https://developers.facebook.com/apps
   - Select your app
   - Go to "WhatsApp" → "API Setup"
   - Copy the **Temporary Access Token** (for testing)
   - Or create a **Permanent Access Token** (for production)

2. **Get Phone Number ID**:
   - In the same "API Setup" page
   - Copy the **Phone Number ID** (e.g., `843416002194625`)

### Step 4: Configure Your App

1. **Create `.env` file** in your project root:
   ```env
   VITE_WHATSAPP_API_KEY=your_access_token_here
   VITE_WHATSAPP_PHONE_NUMBER_ID=843416002194625
   VITE_WHATSAPP_BUSINESS_ACCOUNT_ID=your_business_account_id
   ```

2. **Restart your dev server**:
   ```bash
   npm run dev
   ```

### Step 5: Test Your Setup

1. **Test in Browser Console**:
   ```javascript
   window.testWhatsApp("+91 6301400137", "hello mahi")
   ```

2. **Or use the Test Button**:
   - Go to Tasks page
   - Click "Test WhatsApp (+91 6301400137)" button

## Common Issues and Solutions

### Issue 1: Phone Number Not Verified
**Solution**: Verify your phone number in Meta Business Manager

### Issue 2: Wrong Phone Number ID
**Solution**: Double-check the Phone Number ID matches your verified number

### Issue 3: Invalid Access Token
**Solution**: 
- Generate a new access token
- Ensure token has `whatsapp_business_messaging` permission
- Use a permanent token for production

### Issue 4: Phone Number Not Registered
**Solution**: 
- Register your phone number in Meta Business Manager
- Wait for verification to complete
- Ensure the number is active and can receive SMS

## Verification Checklist

- [ ] Meta Business Account is verified
- [ ] WhatsApp Business Account is created
- [ ] Phone number is verified in Meta Business Manager
- [ ] Phone Number ID is correct (matches verified number)
- [ ] Access Token is valid and has correct permissions
- [ ] `.env` file has correct credentials
- [ ] Dev server restarted after updating `.env`

## Testing

After setup, test with:
```javascript
// In browser console
window.testWhatsApp("+91 6301400137", "hello mahi")
```

Expected result:
- ✅ Success: Message sent successfully
- ❌ Error 133010: Account not registered (follow steps above)
- ❌ Error 190: Invalid access token (check API key)
- ❌ Error 131047: Recipient not registered (recipient needs WhatsApp)

## Need Help?

1. **Check Meta Business Manager**: https://business.facebook.com
2. **WhatsApp Business API Docs**: https://developers.facebook.com/docs/whatsapp
3. **Meta Business Support**: https://business.facebook.com/help

---

**Note**: For production use, you'll need:
- Permanent access token
- Verified business account
- Registered phone number
- Proper webhook setup for receiving messages
