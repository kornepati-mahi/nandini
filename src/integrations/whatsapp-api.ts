/**
 * WhatsApp Business API Integration
 * 
 * This module handles real WhatsApp Business API integration.
 * Supports both mock mode (for development) and production mode (with API key).
 * Supports both Meta WhatsApp Business API and Twilio WhatsApp API.
 * 
 * Features:
 * - WhatsApp Business API webhook handling
 * - API key authentication
 * - Message parsing and task creation
 * - Support for both mock and production modes
 * - Support for Meta and Twilio providers
 */

import { createTask } from './insforge';
import { insforgeClient } from './insforge';
import type { Task } from './insforge';
import { 
  parseWhatsAppMessage, 
  generateMockWhatsAppMessages,
  type WhatsAppMessage,
  type WhatsAppWebhookPayload 
} from './whatsapp-mock';

export type WhatsAppProvider = 'meta' | 'twilio';

export interface WhatsAppConfig {
  provider?: WhatsAppProvider;
  // Meta WhatsApp Business API credentials
  apiKey?: string;
  phoneNumberId?: string;
  businessAccountId?: string;
  webhookVerifyToken?: string;
  // Twilio WhatsApp API credentials
  twilioAccountSid?: string;
  twilioAuthToken?: string;
  twilioPhoneNumberId?: string;
  twilioSMSNumber?: string; // Separate phone number for SMS (if different from WhatsApp number)
  twilioMessagingServiceSid?: string; // Twilio Messaging Service SID (alternative to From number)
  useMock?: boolean; // Use mock API for development
}

// Get WhatsApp configuration from environment variables (priority) or localStorage
export function getWhatsAppConfig(): WhatsAppConfig {
  // Priority 1: Check environment variables (most secure, production-ready)
  const envProvider = import.meta.env.VITE_WHATSAPP_PROVIDER as WhatsAppProvider | undefined;
  const envApiKey = import.meta.env.VITE_WHATSAPP_API_KEY;
  const envPhoneNumberId = import.meta.env.VITE_WHATSAPP_PHONE_NUMBER_ID;
  const envBusinessAccountId = import.meta.env.VITE_WHATSAPP_BUSINESS_ACCOUNT_ID;
  const envWebhookToken = import.meta.env.VITE_WHATSAPP_WEBHOOK_TOKEN;

  // Twilio credentials
  const envTwilioAccountSid = import.meta.env.VITE_TWILIO_ACCOUNT_SID;
  const envTwilioAuthToken = import.meta.env.VITE_TWILIO_AUTH_TOKEN;
  const envTwilioPhoneNumberId = import.meta.env.VITE_WHATSAPP_PHONE_NUMBER_ID; // Can be used for Twilio too
  const envTwilioSMSNumber = import.meta.env.VITE_TWILIO_SMS_NUMBER; // Separate SMS number
  const envTwilioMessagingServiceSid = import.meta.env.VITE_TWILIO_MESSAGING_SERVICE_SID; // Messaging Service SID

  // Check for Twilio provider
  if (envProvider === 'twilio' && envTwilioAccountSid && envTwilioAuthToken && envTwilioPhoneNumberId) {
    console.log('[WhatsApp] Using Twilio provider with environment variables');
    return {
      provider: 'twilio',
      twilioAccountSid: envTwilioAccountSid,
      twilioAuthToken: envTwilioAuthToken,
      twilioPhoneNumberId: envTwilioPhoneNumberId,
      twilioSMSNumber: envTwilioSMSNumber,
      twilioMessagingServiceSid: envTwilioMessagingServiceSid,
      useMock: false,
    };
  }

  // Check for Meta provider
  if (envApiKey && envPhoneNumberId) {
    console.log('[WhatsApp] Using Meta provider with environment variables');
    return {
      provider: envProvider || 'meta',
      apiKey: envApiKey,
      phoneNumberId: envPhoneNumberId,
      businessAccountId: envBusinessAccountId,
      webhookVerifyToken: envWebhookToken,
      useMock: false,
    };
  }

  // Priority 2: Check localStorage (user-configured in Settings)
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('whatsapp_config');
    if (stored) {
      try {
        const config = JSON.parse(stored);
        console.log('[WhatsApp] Using localStorage configuration');
        return config;
      } catch {
        console.warn('[WhatsApp] Failed to parse stored config, using mock mode');
      }
    }
  }

  // Priority 3: Default to mock mode
  console.log('[WhatsApp] No configuration found, using mock mode');
  return { useMock: true };
}

// Save WhatsApp configuration (only if not using environment variables)
export function saveWhatsAppConfig(config: WhatsAppConfig): void {
  // Don't save if environment variables are set (they take priority)
  const envProvider = import.meta.env.VITE_WHATSAPP_PROVIDER;
  const envApiKey = import.meta.env.VITE_WHATSAPP_API_KEY;
  const envTwilioAccountSid = import.meta.env.VITE_TWILIO_ACCOUNT_SID;
  
  if (envProvider === 'twilio' && envTwilioAccountSid) {
    console.warn('[WhatsApp] Twilio environment variables detected. localStorage config will be ignored.');
    return;
  }
  
  if (envApiKey) {
    console.warn('[WhatsApp] Meta WhatsApp environment variables detected. localStorage config will be ignored.');
    return;
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem('whatsapp_config', JSON.stringify(config));
    console.log('[WhatsApp] Configuration saved to localStorage');
  }
}

// Check if using environment variables
export function isUsingEnvVars(): boolean {
  const envProvider = import.meta.env.VITE_WHATSAPP_PROVIDER;
  const envApiKey = import.meta.env.VITE_WHATSAPP_API_KEY;
  const envPhoneNumberId = import.meta.env.VITE_WHATSAPP_PHONE_NUMBER_ID;
  const envTwilioAccountSid = import.meta.env.VITE_TWILIO_ACCOUNT_SID;
  const envTwilioAuthToken = import.meta.env.VITE_TWILIO_AUTH_TOKEN;
  
  if (envProvider === 'twilio') {
    return !!(envTwilioAccountSid && envTwilioAuthToken && envPhoneNumberId);
  }
  return !!(envApiKey && envPhoneNumberId);
}

// WhatsApp Business API base URL
const WHATSAPP_API_BASE = 'https://graph.facebook.com/v18.0';

/**
 * Verify webhook signature (for production webhooks)
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  // In production, implement HMAC SHA256 verification
  // For now, return true if signature exists
  return signature !== undefined && secret !== undefined;
}

/**
 * Send message via WhatsApp Business API (Meta or Twilio)
 */
export async function sendWhatsAppMessage(
  to: string,
  message: string,
  config?: WhatsAppConfig
): Promise<{ success: boolean; messageId?: string; error?: string; messageStatus?: string; warning?: string }> {
  const cfg = config || getWhatsAppConfig();

  // Use mock if configured
  if (cfg.useMock) {
    console.log(`[WhatsApp Mock] Sending to ${to}: ${message}`);
    return {
      success: true,
      messageId: `wa_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };
  }

  // Route to appropriate provider
  const provider = cfg.provider || (cfg.apiKey ? 'meta' : cfg.twilioAccountSid ? 'twilio' : undefined);
  
  if (provider === 'twilio') {
    return sendWhatsAppMessageTwilio(to, message, cfg);
  } else if (provider === 'meta') {
    return sendWhatsAppMessageMeta(to, message, cfg);
  }

  // Fallback to mock if no provider configured
  console.log(`[WhatsApp Mock] No provider configured, using mock mode. Sending to ${to}: ${message}`);
  return {
    success: true,
    messageId: `wa_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  };
}

/**
 * Send SMS via Twilio (fallback when WhatsApp fails)
 */
export async function sendSMSViaTwilio(
  to: string,
  message: string,
  cfg: WhatsAppConfig
): Promise<{ success: boolean; messageId?: string; error?: string; errorCode?: string; errorDetails?: any }> {
  if (!cfg.twilioAccountSid || !cfg.twilioAuthToken) {
    return {
      success: false,
      error: 'Twilio credentials not configured',
    };
  }

  try {
    // Format phone number for SMS (E.164 format: +[country code][number])
    let e164Number: string;
    
    if (to.trim().startsWith('+')) {
      const cleaned = to.replace(/[^\d+]/g, '');
      e164Number = cleaned.startsWith('+') ? cleaned : '+' + cleaned;
    } else {
      const digitsOnly = to.replace(/\D/g, '');
      if (digitsOnly.length >= 11 && digitsOnly.length <= 15) {
        e164Number = '+' + digitsOnly;
      } else if (digitsOnly.length === 10) {
        const indianMobilePrefixes = ['6', '7', '8', '9'];
        if (indianMobilePrefixes.includes(digitsOnly[0])) {
          e164Number = '+91' + digitsOnly;
        } else {
          e164Number = '+' + digitsOnly;
        }
      } else {
        return {
          success: false,
          error: `Invalid phone number format: ${to}`,
        };
      }
    }

    // Validate E.164 format
    if (!/^\+[1-9]\d{6,14}$/.test(e164Number)) {
      return {
        success: false,
        error: `Invalid E.164 phone number format: ${e164Number}`,
      };
    }

    // Determine the "From" number or Messaging Service SID for SMS
    // Priority: 1. Separate SMS number, 2. Messaging Service SID, 3. WhatsApp number (may fail)
    let fromNumber: string | undefined;
    let messagingServiceSid: string | undefined;
    
    if (cfg.twilioSMSNumber) {
      // Use separate SMS number if configured
      fromNumber = cfg.twilioSMSNumber.replace(/^whatsapp:/, ''); // Remove whatsapp: prefix if present
      console.log('[WhatsApp Twilio SMS] Using separate SMS number:', fromNumber);
    } else if (cfg.twilioMessagingServiceSid) {
      // Use Messaging Service SID if configured
      messagingServiceSid = cfg.twilioMessagingServiceSid;
      console.log('[WhatsApp Twilio SMS] Using Messaging Service SID:', messagingServiceSid);
    } else {
      // Fallback to WhatsApp number (may not work for SMS)
      fromNumber = cfg.twilioPhoneNumberId || '';
      // Remove whatsapp: prefix if present for SMS
      if (fromNumber.startsWith('whatsapp:')) {
        fromNumber = fromNumber.replace('whatsapp:', '');
      }
      console.warn('[WhatsApp Twilio SMS] ⚠️ Using WhatsApp number for SMS (may fail). Consider setting VITE_TWILIO_SMS_NUMBER or VITE_TWILIO_MESSAGING_SERVICE_SID');
    }

    // Twilio SMS API endpoint
    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${cfg.twilioAccountSid}/Messages.json`;
    const credentials = btoa(`${cfg.twilioAccountSid}:${cfg.twilioAuthToken}`);

    // Twilio expects form-encoded data for SMS
    const formData = new URLSearchParams();
    if (messagingServiceSid) {
      formData.append('MessagingServiceSid', messagingServiceSid);
    } else if (fromNumber) {
      formData.append('From', fromNumber);
    } else {
      return {
        success: false,
        error: 'No SMS number or Messaging Service configured. Please set VITE_TWILIO_SMS_NUMBER or VITE_TWILIO_MESSAGING_SERVICE_SID',
      };
    }
    formData.append('To', e164Number);
    formData.append('Body', message.substring(0, 1600)); // SMS has a 1600 character limit

    console.log('[WhatsApp Twilio SMS] Sending SMS to:', e164Number);
    if (fromNumber) {
      console.log('[WhatsApp Twilio SMS] From:', fromNumber);
    }
    if (messagingServiceSid) {
      console.log('[WhatsApp Twilio SMS] Messaging Service SID:', messagingServiceSid);
    }
    console.log('[WhatsApp Twilio SMS] API endpoint:', twilioUrl);
    console.log('[WhatsApp Twilio SMS] Request started at:', new Date().toISOString());

    // Add timeout to fetch request (30 seconds)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    let response;
    try {
      response = await fetch(twilioUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
    } catch (fetchError: any) {
      clearTimeout(timeoutId);
      if (fetchError.name === 'AbortError') {
        console.error('[WhatsApp Twilio SMS] Request timeout after 30 seconds');
        return {
          success: false,
          error: 'Request timeout: Twilio API did not respond within 30 seconds',
        };
      }
      throw fetchError;
    }

    const responseText = await response.text();
    console.log('[WhatsApp Twilio SMS] Response status:', response.status);
    console.log('[WhatsApp Twilio SMS] Response:', responseText);

    if (!response.ok) {
      let error;
      try {
        error = JSON.parse(responseText);
      } catch {
        error = { message: responseText || 'Failed to send SMS' };
      }

      console.error('[WhatsApp Twilio SMS] ❌ Error:', JSON.stringify(error, null, 2));
      
      // Provide helpful error messages for common issues
      let userMessage = error.message || 'Failed to send SMS';
      const errorCode = error.code?.toString();
      
      if (errorCode === '21660') {
        userMessage = `SMS failed: The phone number ${fromNumber || 'used'} is not configured for SMS on your Twilio account. This number may be WhatsApp-only. Please configure a separate SMS-capable number by setting VITE_TWILIO_SMS_NUMBER in your .env file, or use a Messaging Service SID by setting VITE_TWILIO_MESSAGING_SERVICE_SID.`;
        console.error('[WhatsApp Twilio SMS] 💡 Solution: Get an SMS-capable number from Twilio Console → Phone Numbers → Buy a Number, or create a Messaging Service at Twilio Console → Messaging → Services');
      } else if (errorCode === '21211') {
        userMessage = `SMS failed: Invalid 'To' phone number: ${e164Number}. Please check the phone number format.`;
      } else if (errorCode === '21608') {
        // Error 21608: Trial account trying to send to unverified number
        userMessage = `SMS failed: Trial account limitation - The recipient number ${e164Number} is not verified. Twilio trial accounts can only send SMS to verified numbers. To fix this: 1) Verify the number at https://www.twilio.com/user/account/phone-numbers/verified, or 2) Upgrade your Twilio account to send to any number.`;
        console.error('[WhatsApp Twilio SMS] 💡 Trial Account Limitation:');
        console.error('[WhatsApp Twilio SMS] 1. Verify recipient number: https://www.twilio.com/user/account/phone-numbers/verified');
        console.error('[WhatsApp Twilio SMS] 2. Or upgrade your Twilio account: https://www.twilio.com/console/billing/upgrade');
        console.error('[WhatsApp Twilio SMS] 3. Or use a verified number for testing');
      } else if (errorCode === '21614') {
        userMessage = `SMS failed: The 'To' number ${e164Number} is not a valid mobile number. SMS can only be sent to mobile numbers.`;
      }
      
      return {
        success: false,
        error: userMessage,
        errorCode: errorCode,
        errorDetails: error,
      };
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { sid: `SM${Date.now()}` };
    }

    console.log('[WhatsApp Twilio SMS] ✅ SMS sent successfully!');
    console.log('[WhatsApp Twilio SMS] SMS SID:', data.sid);
    console.log('[WhatsApp Twilio SMS] SMS Status:', data.status || 'queued');
    console.log('[WhatsApp Twilio SMS] Full response:', JSON.stringify(data, null, 2));
    return {
      success: true,
      messageId: data.sid,
    };
  } catch (error) {
    console.error('[WhatsApp Twilio SMS] Request failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
}

/**
 * Send message via Twilio WhatsApp API
 */
async function sendWhatsAppMessageTwilio(
  to: string,
  message: string,
  cfg: WhatsAppConfig
): Promise<{ success: boolean; messageId?: string; error?: string; errorCode?: string; errorDetails?: any; messageStatus?: string; warning?: string; fallbackToSMS?: boolean; smsMessageId?: string }> {
  if (!cfg.twilioAccountSid || !cfg.twilioAuthToken || !cfg.twilioPhoneNumberId) {
    return {
      success: false,
      error: 'Twilio credentials not configured. Please set VITE_TWILIO_ACCOUNT_SID, VITE_TWILIO_AUTH_TOKEN, and VITE_WHATSAPP_PHONE_NUMBER_ID',
    };
  }

  try {
    // Format phone number for Twilio (E.164 format: +[country code][number])
    // Twilio requires E.164 format: +[country code][number] (e.g., +14155551234, +919876543210)
    
    let e164Number: string;
    
    // Check if input already has + sign (E.164 format)
    if (to.trim().startsWith('+')) {
      // Already in E.164 format, just clean it (keep + and digits)
      const cleaned = to.replace(/[^\d+]/g, ''); // Keep only + and digits
      e164Number = cleaned.startsWith('+') ? cleaned : '+' + cleaned;
    } else {
      // No + sign, need to format
      const digitsOnly = to.replace(/\D/g, '');
      
      // Validate minimum length
      if (digitsOnly.length < 7) {
        return {
          success: false,
          error: `Invalid phone number format: ${to} (must be at least 7 digits). Please use E.164 format: +[country code][number] (e.g., +14155551234, +919876543210)`,
        };
      }
      
      // Check if it already has a country code
      // Country codes are 1-3 digits and start with 1-9
      // If number is 11-15 digits, it likely has a country code
      // If number is 7-10 digits, it might be missing country code
      
      if (digitsOnly.length >= 11 && digitsOnly.length <= 15) {
        // 11-15 digits: likely has country code, just add +
        e164Number = '+' + digitsOnly;
      } else if (digitsOnly.length === 10) {
        // 10 digits: ambiguous - could be with or without country code
        // Common patterns:
        // - Indian numbers: 10 digits (country code 91 is separate)
        // - US numbers: 10 digits (country code 1 is separate)
        // - Other countries: varies
        
        // For backward compatibility, assume Indian number (91) if:
        // 1. Starts with 6, 7, 8, or 9 (common Indian mobile prefixes)
        // 2. Or starts with any digit (most Indian numbers are 10 digits)
        // But warn user to use E.164 format for clarity
        
        const indianMobilePrefixes = ['6', '7', '8', '9'];
        if (indianMobilePrefixes.includes(digitsOnly[0])) {
          // Likely Indian mobile number (starts with 6-9)
          console.warn(`[WhatsApp Twilio] 10-digit number detected: ${to}. Assuming India country code (91). For international numbers, please use E.164 format: +[country code][number] (e.g., +919876543210, +14155551234)`);
          e164Number = '+91' + digitsOnly;
        } else {
          // Starts with 0-5, could be Indian landline or other country
          // For safety, assume it's already complete (has country code) and add +
          // But this might be wrong, so warn the user
          console.warn(`[WhatsApp Twilio] 10-digit number detected: ${to}. Adding + prefix. If this fails, please use E.164 format: +[country code][number] (e.g., +919876543210, +14155551234)`);
          e164Number = '+' + digitsOnly;
        }
      } else if (digitsOnly.length >= 7 && digitsOnly.length <= 9) {
        // 7-9 digits: likely missing country code
        // Can't auto-detect, require user to provide full E.164 format
        return {
          success: false,
          error: `Invalid phone number format: ${to} (${digitsOnly.length} digits). Please use E.164 format with country code: +[country code][number] (e.g., +14155551234, +919876543210, +442071234567)`,
        };
      } else {
        // Too long (>15 digits) or too short (<7 digits)
        return {
          success: false,
          error: `Invalid phone number format: ${to} (${digitsOnly.length} digits, must be 7-15 digits). Please use E.164 format: +[country code][number] (e.g., +14155551234, +919876543210)`,
        };
      }
    }
    
    // Validate E.164 format: + followed by country code (1-3 digits starting with 1-9) and subscriber number
    // Total length after + should be 7-15 digits (country code + subscriber number)
    // Examples: +14155551234 (US), +919876543210 (India), +442071234567 (UK)
    if (!/^\+[1-9]\d{6,14}$/.test(e164Number)) {
      return {
        success: false,
        error: `Invalid E.164 phone number format: ${e164Number}. Must be +[country code][number] with 7-15 total digits after + (e.g., +14155551234, +919876543210, +442071234567)`,
      };
    }
    
    // Extract phone number from Twilio phone number ID (format: whatsapp:+14155238886)
    const fromNumber = cfg.twilioPhoneNumberId.startsWith('whatsapp:') 
      ? cfg.twilioPhoneNumberId 
      : `whatsapp:${cfg.twilioPhoneNumberId}`;

    // Twilio API endpoint
    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${cfg.twilioAccountSid}/Messages.json`;

    // Create Basic Auth header (Account SID:Auth Token)
    const credentials = btoa(`${cfg.twilioAccountSid}:${cfg.twilioAuthToken}`);

    // Twilio expects form-encoded data
    const formData = new URLSearchParams();
    formData.append('From', fromNumber);
    formData.append('To', `whatsapp:${e164Number}`);
    formData.append('Body', message.substring(0, 4096)); // WhatsApp has a 4096 character limit

    console.log('[WhatsApp Twilio] Original number:', to);
    console.log('[WhatsApp Twilio] Formatted (E.164):', e164Number);
    console.log('[WhatsApp Twilio] Sending message to:', e164Number);
    console.log('[WhatsApp Twilio] From:', fromNumber);
    console.log('[WhatsApp Twilio] API endpoint:', twilioUrl);
    console.log('[WhatsApp Twilio] Request started at:', new Date().toISOString());

    // Add timeout to fetch request (30 seconds)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    let response;
    try {
      response = await fetch(twilioUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
    } catch (fetchError: any) {
      clearTimeout(timeoutId);
      if (fetchError.name === 'AbortError') {
        console.error('[WhatsApp Twilio] Request timeout after 30 seconds');
        return {
          success: false,
          error: 'Request timeout: Twilio API did not respond within 30 seconds. Please check your network connection and try again.',
        };
      }
      throw fetchError;
    }

    const responseText = await response.text();
    console.log('[WhatsApp Twilio] Response status:', response.status);
    console.log('[WhatsApp Twilio] Response:', responseText);

    if (!response.ok) {
      let error;
      try {
        error = JSON.parse(responseText);
      } catch {
        error = { message: responseText || 'Failed to send message' };
      }

      console.error('Twilio API error:', JSON.stringify(error, null, 2));

      const errorMessage = error.message || `HTTP ${response.status}: ${response.statusText}`;
      const errorCode = error.code;

      // Provide user-friendly error messages
      let userMessage = errorMessage;
      if (errorCode === 21211) {
        userMessage = `Invalid "To" phone number format: ${e164Number}. Please use E.164 format: +[country code][number] (e.g., +14155551234, +919876543210, +442071234567)`;
      } else if (errorCode === 21212) {
        userMessage = 'Invalid "From" phone number format';
      } else if (errorCode === 21608) {
        userMessage = `Unsubscribed recipient (${e164Number}). The recipient has opted out of receiving messages from this number. They need to send "JOIN" to your Twilio WhatsApp number to opt back in.`;
      } else if (errorCode === 21610) {
        userMessage = `Message delivery failed for ${e164Number}. The recipient may not have WhatsApp or the number may be invalid.`;
      } else if (errorCode === 20003) {
        userMessage = 'Invalid Twilio credentials. Please check your Account SID and Auth Token.';
      } else if (errorCode === 21408) {
        userMessage = `Permission denied for ${e164Number}. The recipient needs to send a message to your Twilio WhatsApp number first, or you need to use a message template for the first message.`;
      } else if (errorCode === 63007) {
        userMessage = `Invalid destination number: ${e164Number}. Please verify the phone number is correct and has WhatsApp.`;
      } else if (errorCode === 63016) {
        userMessage = `Unsubscribed recipient: ${e164Number}. The recipient has opted out. They need to send "JOIN" to opt back in.`;
      } else if (errorCode === 63038 || response.status === 429) {
        userMessage = `Rate limit exceeded: Your Twilio trial account has reached the daily message limit (50 messages/day). Please upgrade your Twilio account or wait until tomorrow. For production use, upgrade to a paid Twilio account at https://www.twilio.com/pricing.`;
      }

      // Log detailed error for debugging
      console.error('[WhatsApp Twilio] Error details:', {
        errorCode,
        errorMessage,
        userMessage,
        phoneNumber: e164Number,
        fullError: JSON.stringify(error, null, 2),
      });

      return {
        success: false,
        error: userMessage,
        errorCode: errorCode?.toString(),
        errorDetails: error,
      };
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { sid: `SM${Date.now()}` };
    }

    const messageSid = data.sid || `SM${Date.now()}`;
    const messageStatus = data.status || 'queued';
    
    console.log('[WhatsApp Twilio] Message accepted. SID:', messageSid);
    console.log('[WhatsApp Twilio] Message status:', messageStatus);
    console.log('[WhatsApp Twilio] Full response:', JSON.stringify(data, null, 2));

    // Check for warning about delivery
    if (messageStatus === 'queued' || messageStatus === 'sent') {
      console.warn('[WhatsApp Twilio] ⚠️ IMPORTANT: Message accepted by Twilio, but delivery depends on:');
      console.warn('[WhatsApp Twilio] 1. 24-hour window: Recipient must have messaged you within last 24 hours');
      console.warn('[WhatsApp Twilio] 2. Opt-in: Recipient must have sent "JOIN" to your Twilio WhatsApp number');
      console.warn('[WhatsApp Twilio] 3. For first message: You may need to use a message template');
      console.warn('[WhatsApp Twilio] 4. Check message status in Twilio Console to see delivery status');
    }

    return {
      success: true,
      messageId: messageSid,
      messageStatus: messageStatus,
      warning: messageStatus === 'queued' || messageStatus === 'sent' 
        ? 'Message accepted by Twilio. Delivery depends on 24-hour window and recipient opt-in. Check Twilio Console for delivery status.'
        : undefined,
    };
  } catch (error) {
    console.error('Twilio API request failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
}

/**
 * Send message via Meta WhatsApp Business API
 */
async function sendWhatsAppMessageMeta(
  to: string,
  message: string,
  cfg: WhatsAppConfig
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  if (!cfg.apiKey || !cfg.phoneNumberId) {
    return {
      success: false,
      error: 'Meta WhatsApp credentials not configured. Please set VITE_WHATSAPP_API_KEY and VITE_WHATSAPP_PHONE_NUMBER_ID',
    };
  }

  try {
    // Clean phone number: remove all non-digits
    let phoneNumber = to.replace(/\D/g, '');
    
    // WhatsApp Business API expects phone number in international format without + or spaces
    // Format: country code + number (e.g., 916301400137 for +91 6301400137)
    
    // If phone number starts with 91 (India), keep it; otherwise add 91
    if (phoneNumber.length === 10) {
      phoneNumber = `91${phoneNumber}`; // Add country code for 10-digit numbers
    } else if (phoneNumber.startsWith('91') && phoneNumber.length === 12) {
      // Already has country code, keep as is
    } else if (phoneNumber.startsWith('91') && phoneNumber.length > 12) {
      // Take last 12 digits if longer (remove extra digits)
      phoneNumber = phoneNumber.slice(0, 12);
    } else if (phoneNumber.length > 12 && !phoneNumber.startsWith('91')) {
      // If longer than 12 and doesn't start with 91, take last 12 digits
      phoneNumber = phoneNumber.slice(-12);
    } else if (phoneNumber.length < 10) {
      // Invalid phone number
      return {
        success: false,
        error: `Invalid phone number format: ${to} (must be at least 10 digits)`,
      };
    }
    
    // Validate phone number length (should be 12 digits for India: 91 + 10 digits)
    if (phoneNumber.length !== 12) {
      return {
        success: false,
        error: `Invalid phone number length: ${phoneNumber} (expected 12 digits for India: 91 + 10 digits)`,
      };
    }
    
    // WhatsApp API expects just the digits without + or spaces
    const requestBody = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phoneNumber,
      type: 'text',
      text: {
        preview_url: false,
        body: message.substring(0, 4096), // WhatsApp has a 4096 character limit
      },
    };
    
    console.log('[WhatsApp] Sending message to:', phoneNumber);
    console.log('[WhatsApp] Original phone number:', to);
    console.log('[WhatsApp] Request body:', JSON.stringify(requestBody, null, 2));
    console.log('[WhatsApp] API endpoint:', `${WHATSAPP_API_BASE}/${cfg.phoneNumberId}/messages`);
    
    const response = await fetch(
      `${WHATSAPP_API_BASE}/${cfg.phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${cfg.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      }
    );

    const responseText = await response.text();
    console.log('[WhatsApp] Response status:', response.status);
    console.log('[WhatsApp] Response:', responseText);

    if (!response.ok) {
      let error;
      try {
        error = JSON.parse(responseText);
      } catch {
        error = { message: responseText || 'Failed to send message' };
      }
      
      // Log full error details for debugging
      console.error('WhatsApp API error (full):', JSON.stringify(error, null, 2));
      console.error('WhatsApp API error details:', {
        status: response.status,
        statusText: response.statusText,
        errorCode: error.error?.code,
        errorType: error.error?.type,
        errorMessage: error.error?.message,
        errorSubcode: error.error?.error_subcode,
        errorFbtraceId: error.error?.fbtrace_id,
        requestBody: JSON.stringify(requestBody, null, 2),
      });
      
      // Extract detailed error message
      const errorMessage = error.error?.message || error.message || `HTTP ${response.status}: ${response.statusText}`;
      const errorCode = error.error?.code;
      const errorType = error.error?.type;
      
      // Provide user-friendly error messages
      let userMessage = errorMessage;
      if (errorCode === 133010) {
        userMessage = 'WhatsApp Business Account not registered. Please verify your phone number ID in Meta Business Manager and ensure it\'s registered with WhatsApp Business API.';
      } else if (errorCode === 131000) {
        userMessage = 'Invalid phone number format or number not registered with WhatsApp Business API';
      } else if (errorCode === 131047) {
        userMessage = 'Recipient phone number not registered with WhatsApp Business API';
      } else if (errorCode === 131026) {
        userMessage = 'Message template required for this recipient';
      } else if (errorCode === 190) {
        userMessage = 'Invalid access token. Please check your WhatsApp API key.';
      } else if (errorType === 'OAuthException') {
        userMessage = `Invalid API credentials (${errorCode}). Please verify your WhatsApp API key and phone number ID in Meta Business Manager.`;
      }
      
      return {
        success: false,
        error: userMessage,
      };
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { messages: [{ id: `wa_${Date.now()}` }] };
    }
    
    return {
      success: true,
      messageId: data.messages?.[0]?.id || `wa_${Date.now()}`,
    };
  } catch (error) {
    console.error('WhatsApp API request failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
}

/**
 * Handle WhatsApp Business API webhook payload
 * Converts WhatsApp Business API format to our internal format
 */
export function parseWhatsAppBusinessWebhook(
  payload: unknown
): WhatsAppWebhookPayload | null {
  try {
    // WhatsApp Business API webhook format
    const data = payload as {
      entry?: Array<{
        changes?: Array<{
          value?: {
            messages?: Array<{
              id: string;
              from: string;
              type: string;
              text?: { body: string };
              timestamp: string;
            }>;
            contacts?: Array<{
              profile: { name: string };
              wa_id: string;
            }>;
          };
        }>;
      }>;
    };

    if (!data.entry || !Array.isArray(data.entry)) {
      return null;
    }

    const messages: WhatsAppMessage[] = [];

    for (const entry of data.entry) {
      if (!entry.changes || !Array.isArray(entry.changes)) continue;

      for (const change of entry.changes) {
        if (!change.value?.messages) continue;

        for (const msg of change.value.messages) {
          if (msg.type !== 'text' || !msg.text?.body) continue;

          // Find contact name if available
          const contact = change.value.contacts?.find(
            (c) => c.wa_id === msg.from
          );
          const fromName = contact?.profile?.name || msg.from;

          messages.push({
            id: msg.id,
            from: fromName,
            message: msg.text.body,
            timestamp: new Date(parseInt(msg.timestamp) * 1000).toISOString(),
            type: 'text',
            forwarded: false,
          });
        }
      }
    }

    return messages.length > 0 ? { messages } : null;
  } catch (error) {
    console.error('Error parsing WhatsApp webhook:', error);
    return null;
  }
}

/**
 * Handle incoming WhatsApp webhook (production)
 */
export async function handleWhatsAppWebhookProduction(
  payload: unknown,
  signature?: string,
  config?: WhatsAppConfig
): Promise<{
  success: boolean;
  tasksCreated: number;
  errors: string[];
}> {
  const cfg = config || getWhatsAppConfig();

  // Verify webhook signature if provided
  if (signature && cfg.webhookVerifyToken) {
    // In production, verify signature here
    // const isValid = verifyWebhookSignature(JSON.stringify(payload), signature, cfg.webhookVerifyToken);
    // if (!isValid) {
    //   return { success: false, tasksCreated: 0, errors: ['Invalid webhook signature'] };
    // }
  }

  // Parse WhatsApp Business API format
  const webhookPayload = parseWhatsAppBusinessWebhook(payload);
  if (!webhookPayload) {
    return {
      success: false,
      tasksCreated: 0,
      errors: ['Invalid webhook payload format'],
    };
  }

  // Process messages (reuse existing logic)
  const errors: string[] = [];
  let tasksCreated = 0;

  try {
    // Verify authentication
    const { data: userData, error: authError } = await insforgeClient.auth.getCurrentUser();
    if (authError || !userData?.user?.id) {
      throw new Error('User not authenticated');
    }

    // Process each message
    for (const message of webhookPayload.messages) {
      try {
        const parsed = parseWhatsAppMessage(message);

        // Only create task if message contains actionable content
        if (parsed.content.length > 5) {
          await createTask({
            source: parsed.source,
            content: `[WhatsApp from ${message.from}] ${parsed.content}`,
            status: 'open',
            priority: parsed.priority,
          });
          tasksCreated++;
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        errors.push(`Failed to process message ${message.id}: ${errorMsg}`);
      }
    }

    return {
      success: errors.length === 0,
      tasksCreated,
      errors,
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    return {
      success: false,
      tasksCreated,
      errors: [`Webhook processing failed: ${errorMsg}`],
    };
  }
}

/**
 * Unified webhook handler (handles both mock and production)
 */
export async function handleWhatsAppWebhook(
  payload?: unknown,
  useMock?: boolean
): Promise<{
  success: boolean;
  tasksCreated: number;
  errors: string[];
}> {
  const config = getWhatsAppConfig();
  const shouldUseMock = useMock !== undefined ? useMock : (config.useMock || !config.apiKey);

  if (shouldUseMock) {
    // Use mock handler
    const { simulateWhatsAppWebhook } = await import('./whatsapp-mock');
    const result = await simulateWhatsAppWebhook();
    return {
      success: result.success,
      tasksCreated: result.tasksCreated || 0,
      errors: result.errors || [],
    };
  }

  // Use production handler
  if (!payload) {
    return {
      success: false,
      tasksCreated: 0,
      errors: ['No webhook payload provided'],
    };
  }
  return handleWhatsAppWebhookProduction(payload, undefined, config);
}

/**
 * Test WhatsApp API connection
 */
export async function testWhatsAppConnection(
  config?: WhatsAppConfig
): Promise<{ success: boolean; message?: string }> {
  const cfg = config || getWhatsAppConfig();

  if (cfg.useMock) {
    return {
      success: true,
      message: 'Mock mode enabled - API key not required',
    };
  }

  const provider = cfg.provider || (cfg.apiKey ? 'meta' : cfg.twilioAccountSid ? 'twilio' : undefined);

  if (provider === 'twilio') {
    if (!cfg.twilioAccountSid || !cfg.twilioAuthToken) {
      return {
        success: false,
        message: 'Twilio credentials not configured',
      };
    }

    try {
      // Test by fetching account info
      const credentials = btoa(`${cfg.twilioAccountSid}:${cfg.twilioAuthToken}`);
      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${cfg.twilioAccountSid}.json`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Basic ${credentials}`,
          },
        }
      );

      if (!response.ok) {
        const error = await response.json();
        return {
          success: false,
          message: error.message || 'Failed to connect to Twilio API',
        };
      }

      return {
        success: true,
        message: 'Successfully connected to Twilio WhatsApp API',
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Connection failed',
      };
    }
  } else if (provider === 'meta') {
    if (!cfg.apiKey || !cfg.phoneNumberId) {
      return {
        success: false,
        message: 'Meta WhatsApp credentials not configured',
    };
  }

  try {
    // Test by fetching phone number info
    const response = await fetch(
      `${WHATSAPP_API_BASE}/${cfg.phoneNumberId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${cfg.apiKey}`,
        },
      }
    );

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        message: error.error?.message || 'Failed to connect to WhatsApp API',
      };
    }

    return {
      success: true,
        message: 'Successfully connected to Meta WhatsApp Business API',
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Connection failed',
      };
    }
  }

  return {
    success: false,
    message: 'No provider configured',
  };
}

/**
 * Check message delivery status from Twilio
 */
export async function checkMessageStatus(
  messageSid: string,
  config?: WhatsAppConfig
): Promise<{ success: boolean; status?: string; error?: string; details?: any }> {
  const cfg = config || getWhatsAppConfig();
  
  if (!cfg.twilioAccountSid || !cfg.twilioAuthToken) {
    return {
      success: false,
      error: 'Twilio credentials not configured',
    };
  }

  try {
    const credentials = btoa(`${cfg.twilioAccountSid}:${cfg.twilioAuthToken}`);
    const statusUrl = `https://api.twilio.com/2010-04-01/Accounts/${cfg.twilioAccountSid}/Messages/${messageSid}.json`;

    const response = await fetch(statusUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${credentials}`,
      },
    });

    const responseText = await response.text();
    
    if (!response.ok) {
      const error = JSON.parse(responseText);
      return {
        success: false,
        error: error.message || 'Failed to check message status',
      };
    }

    const data = JSON.parse(responseText);
    
    console.log('[WhatsApp Twilio] Message status:', {
      sid: data.sid,
      status: data.status,
      dateSent: data.date_sent,
      dateUpdated: data.date_updated,
      errorCode: data.error_code,
      errorMessage: data.error_message,
    });

    return {
      success: true,
      status: data.status,
      details: {
        sid: data.sid,
        status: data.status,
        dateSent: data.date_sent,
        dateUpdated: data.date_updated,
        errorCode: data.error_code,
        errorMessage: data.error_message,
        to: data.to,
        from: data.from,
      },
    };
  } catch (error) {
    console.error('[WhatsApp Twilio] Failed to check message status:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
}

/**
 * Test sending a WhatsApp message to a specific number
 * This function can be called from the browser console for testing
 */
export async function testSendWhatsAppMessage(
  phoneNumber: string,
  message: string = 'Hello, this is a test message from RTGS Assistant'
): Promise<{ success: boolean; messageId?: string; error?: string; details?: any }> {
  console.log('[WhatsApp Test] ========================================');
  console.log('[WhatsApp Test] Starting test...');
  console.log('[WhatsApp Test] Phone number:', phoneNumber);
  console.log('[WhatsApp Test] Message:', message);
  console.log('[WhatsApp Test] Timestamp:', new Date().toISOString());
  
  const config = getWhatsAppConfig();
  console.log('[WhatsApp Test] Config:', {
    provider: config.provider || (config.apiKey ? 'meta' : config.twilioAccountSid ? 'twilio' : 'mock'),
    hasApiKey: !!config.apiKey,
    hasPhoneNumberId: !!config.phoneNumberId,
    hasTwilioAccountSid: !!config.twilioAccountSid,
    useMock: config.useMock,
    phoneNumberId: config.phoneNumberId,
    twilioPhoneNumberId: config.twilioPhoneNumberId,
  });
  
  // Allow testing in mock mode (without API registration)
  const provider = config.provider || (config.apiKey ? 'meta' : config.twilioAccountSid ? 'twilio' : undefined);
  const hasValidConfig = provider === 'twilio' 
    ? (config.twilioAccountSid && config.twilioAuthToken && config.twilioPhoneNumberId)
    : provider === 'meta'
    ? (config.apiKey && config.phoneNumberId)
    : false;
  
  if (config.useMock || !hasValidConfig) {
    console.log('[WhatsApp Test] Using mock mode - simulating message send');
    console.log('[WhatsApp Test] This allows testing without WhatsApp Business API registration');
    
    // Simulate successful send in mock mode
    const mockResult = await sendWhatsAppMessage(phoneNumber, message, config);
    
    if (mockResult.success) {
      const returnValue = {
        success: true,
        messageId: mockResult.messageId,
        details: {
          phoneNumber,
          message,
          messageId: mockResult.messageId,
          mode: 'MOCK (simulated - no actual message sent)',
          note: 'To send real messages, configure WhatsApp Business API credentials',
          provider: provider || 'mock',
        },
      };
      console.log('[WhatsApp Test] Result:', JSON.stringify(returnValue, null, 2));
      return returnValue;
    } else {
      const returnValue = {
        success: false,
        error: mockResult.error || 'Failed to simulate WhatsApp message',
        details: {
          phoneNumber,
          message,
          error: mockResult.error,
          provider: provider || 'mock',
        },
      };
      console.log('[WhatsApp Test] Result:', JSON.stringify(returnValue, null, 2));
      console.log('[WhatsApp Test] ========================================');
      return returnValue;
    }
  }
  
  console.log('[WhatsApp Test] Calling sendWhatsAppMessage...');
  try {
    const result = await sendWhatsAppMessage(phoneNumber, message, config);
    console.log('[WhatsApp Test] sendWhatsAppMessage completed. Result:', result);
    
    if (result.success) {
      console.log('[WhatsApp Test] ✅ Success! Message ID:', result.messageId);
      const returnValue: any = {
        success: true,
        messageId: result.messageId,
        messageStatus: result.messageStatus,
        warning: result.warning,
        details: {
          phoneNumber,
          message,
          messageId: result.messageId,
          messageStatus: result.messageStatus,
          warning: result.warning,
          provider: provider || 'unknown',
        },
      };
      
      if (result.warning) {
        console.warn('[WhatsApp Test] ⚠️ WARNING:', result.warning);
        console.warn('[WhatsApp Test] 📋 Twilio WhatsApp Delivery Requirements:');
        console.warn('[WhatsApp Test] 1. 24-Hour Window: Recipient must have messaged you within last 24 hours');
        console.warn('[WhatsApp Test] 2. Opt-In: Recipient must send "JOIN" to your Twilio WhatsApp number');
        console.warn('[WhatsApp Test] 3. First Message: May require a message template (needs Twilio approval)');
        console.warn('[WhatsApp Test] 4. Check Status: Visit Twilio Console → Messaging → Logs to see delivery status');
        
        // Automatically check message status after 3 seconds if we have a message ID
        if (result.messageId && provider === 'twilio') {
          console.log('[WhatsApp Test] ⏳ Will check message delivery status in 3 seconds...');
          setTimeout(async () => {
            try {
              const statusResult = await checkMessageStatus(result.messageId!, config);
              console.log('[WhatsApp Test] 📊 Message Delivery Status:', statusResult);
              if (statusResult.success && statusResult.status) {
                console.log('[WhatsApp Test] Status:', statusResult.status);
                if (statusResult.details) {
                  if (statusResult.details.errorCode) {
                    console.error('[WhatsApp Test] ❌ Error Code:', statusResult.details.errorCode);
                  }
                  if (statusResult.details.errorMessage) {
                    console.error('[WhatsApp Test] ❌ Error Message:', statusResult.details.errorMessage);
                  }
                  if (statusResult.status === 'delivered') {
                    console.log('[WhatsApp Test] ✅ Message was delivered successfully!');
                  } else if (statusResult.status === 'failed' || statusResult.status === 'undelivered') {
                    console.error('[WhatsApp Test] ❌ WhatsApp message delivery failed.');
                    const errorCode = statusResult.details.errorCode;
                    
                    // Check if we should fallback to SMS
                    // Error codes that indicate delivery failure: 63015, 21408, 21610, 63007, 63016
                    const shouldFallbackToSMS = errorCode === '63015' || errorCode === '21408' || 
                                                errorCode === '21610' || errorCode === '63007' || 
                                                errorCode === '63016' || 
                                                statusResult.status === 'failed' || 
                                                statusResult.status === 'undelivered';
                    
                    if (shouldFallbackToSMS) {
                      console.log('[WhatsApp Test] 📱 WhatsApp delivery failed. Attempting SMS fallback...');
                      console.log('[WhatsApp Test] Error Code:', errorCode);
                      console.log('[WhatsApp Test] Error Message:', statusResult.details.errorMessage);
                      try {
                        console.log('[WhatsApp Test] Calling sendSMSViaTwilio...');
                        const smsResult = await sendSMSViaTwilio(phoneNumber, message, config);
                        console.log('[WhatsApp Test] SMS result received:', smsResult);
                        
                        if (smsResult.success) {
                          console.log('[WhatsApp Test] ✅✅✅ SMS sent successfully as fallback! ✅✅✅');
                          console.log('[WhatsApp Test] SMS Message ID:', smsResult.messageId);
                          console.log('[WhatsApp Test] 📱 Message was sent via SMS instead of WhatsApp');
                          returnValue.fallbackToSMS = true;
                          returnValue.smsMessageId = smsResult.messageId;
                          returnValue.details.fallbackToSMS = true;
                          returnValue.details.smsMessageId = smsResult.messageId;
                          returnValue.details.whatsappFailed = true;
                          returnValue.details.whatsappErrorCode = errorCode;
                          console.log('[WhatsApp Test] Updated Result:', JSON.stringify(returnValue, null, 2));
                        } else {
                          console.error('[WhatsApp Test] ❌ SMS fallback also failed:', smsResult.error);
                          console.error('[WhatsApp Test] SMS Error Code:', smsResult.errorCode);
                          returnValue.smsFallbackFailed = true;
                          returnValue.smsError = smsResult.error;
                          returnValue.details.smsFallbackFailed = true;
                          returnValue.details.smsError = smsResult.error;
                        }
                      } catch (smsError) {
                        console.error('[WhatsApp Test] ❌ SMS fallback exception:', smsError);
                        returnValue.smsFallbackFailed = true;
                        returnValue.smsError = smsError instanceof Error ? smsError.message : 'Unknown error';
                        returnValue.details.smsFallbackFailed = true;
                        returnValue.details.smsError = returnValue.smsError;
                      }
                    } else {
                      console.error('[WhatsApp Test] ❌ Message delivery failed. Check error details above.');
                    }
                  } else if (statusResult.status === 'sent') {
                    console.log('[WhatsApp Test] ⏳ Message sent but not yet delivered. Status may update shortly.');
                  }
                }
              }
            } catch (error) {
              console.error('[WhatsApp Test] Failed to check message status:', error);
            }
          }, 3000);
        }
      }
      
      console.log('[WhatsApp Test] Result:', JSON.stringify(returnValue, null, 2));
      console.log('[WhatsApp Test] ========================================');
      return returnValue;
    } else {
      console.error('[WhatsApp Test] ❌ Failed:', result.error);
      const returnValue = {
        success: false,
        error: result.error,
        errorCode: (result as any).errorCode,
        errorDetails: (result as any).errorDetails,
        details: {
          phoneNumber,
          message,
          error: result.error,
          errorCode: (result as any).errorCode,
          provider: provider || 'unknown',
        },
      };
      console.error('[WhatsApp Test] ❌ Failed Result:', JSON.stringify(returnValue, null, 2));
      console.log('[WhatsApp Test] ========================================');
      return returnValue;
    }
  } catch (error) {
    console.error('[WhatsApp Test] ❌ Exception caught:', error);
    const returnValue = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      details: {
        phoneNumber,
        message,
        exception: error,
        provider: provider || 'unknown',
      },
    };
    console.log('[WhatsApp Test] Result:', JSON.stringify(returnValue, null, 2));
    console.log('[WhatsApp Test] ========================================');
    return returnValue;
  }
}

// Make test function available globally for browser console testing
if (typeof window !== 'undefined') {
  // Wrap the function to ensure result is always returned and logged
  (window as any).testWhatsApp = async function(phoneNumber: string, message: string) {
    try {
      console.log('[WhatsApp] Calling testWhatsApp with:', { phoneNumber, message });
      const result = await testSendWhatsAppMessage(phoneNumber, message);
      console.log('[WhatsApp] testWhatsApp completed. Result:', result);
      return result;
    } catch (error) {
      console.error('[WhatsApp] testWhatsApp error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: { phoneNumber, message, exception: error },
      };
    }
  };
  
  // Make message status check function available globally
  (window as any).checkWhatsAppStatus = async function(messageSid: string) {
    try {
      console.log('[WhatsApp] Checking message status for:', messageSid);
      // Call checkMessageStatus directly (it's in the same file)
      const result = await checkMessageStatus(messageSid);
      console.log('[WhatsApp] Message status check result:', result);
      console.log('[WhatsApp] Status:', result.status);
      if (result.details) {
        console.log('[WhatsApp] Details:', result.details);
        if (result.details.errorCode) {
          console.log('[WhatsApp] Error Code:', result.details.errorCode);
        }
        if (result.details.errorMessage) {
          console.log('[WhatsApp] Error Message:', result.details.errorMessage);
        }
      }
      return result;
    } catch (error) {
      console.error('[WhatsApp] Status check error:', error);
      const errorResult = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
      console.log('[WhatsApp] Returning error result:', errorResult);
      return errorResult;
    }
  };
  
  // Make SMS sending function available globally for testing
  (window as any).sendSMS = async function(phoneNumber: string, message: string) {
    try {
      console.log('[WhatsApp] Sending SMS directly to:', phoneNumber);
      const config = getWhatsAppConfig();
      const result = await sendSMSViaTwilio(phoneNumber, message, config);
      console.log('[WhatsApp] SMS result:', result);
      if (result.success) {
        console.log('[WhatsApp] ✅ SMS sent successfully! Message ID:', result.messageId);
      } else {
        console.error('[WhatsApp] ❌ SMS failed:', result.error);
      }
      return result;
    } catch (error) {
      console.error('[WhatsApp] SMS error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  };
  
  console.log('[WhatsApp] Test function available: window.testWhatsApp(phoneNumber, message)');
  console.log('[WhatsApp] Status check available: window.checkWhatsAppStatus(messageSid)');
  console.log('[WhatsApp] SMS function available: window.sendSMS(phoneNumber, message)');
  console.log('[WhatsApp] Example: window.testWhatsApp("+91 6301400137", "hello mahi")');
  console.log('[WhatsApp] Example: window.checkWhatsAppStatus("SM...")');
  console.log('[WhatsApp] Example: window.sendSMS("+917288859420", "Test SMS")');
}

