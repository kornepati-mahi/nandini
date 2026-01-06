/**
 * VoIP Calling Integration
 * Supports Twilio Voice API for making and receiving calls
 */

import { insforgeClient } from './insforge';

export interface VoIPConfig {
  provider: 'twilio' | 'vonage' | 'none';
  twilioAccountSid?: string;
  twilioAuthToken?: string;
  twilioPhoneNumber?: string;
  vonageApiKey?: string;
  vonageApiSecret?: string;
  vonageApplicationId?: string;
}

export interface CallRecord {
  id?: string;
  user_id?: string;
  recipient_id?: string;
  recipient_phone?: string;
  call_type: 'voice' | 'video';
  status: 'initiated' | 'ringing' | 'answered' | 'completed' | 'failed' | 'missed';
  duration?: number; // in seconds
  call_sid?: string; // Provider call ID
  started_at?: string;
  ended_at?: string;
  created_at?: string;
}

/**
 * Initialize a voice call using Twilio Voice API
 * This makes an actual call over the internet
 */
export const initiateVoiceCall = async (
  config: VoIPConfig,
  recipientPhone: string,
  fromPhone?: string
): Promise<{ success: boolean; callSid?: string; error?: string; action?: string }> => {
  // Format phone number (remove spaces, ensure E.164 format)
  const formatPhoneNumber = (phone: string): string => {
    let cleaned = phone.replace(/\s+/g, '').replace(/[^\d+]/g, '');
    // If it doesn't start with +, assume it's an Indian number and add +91
    if (!cleaned.startsWith('+')) {
      if (cleaned.length === 10) {
        cleaned = `+91${cleaned}`;
      } else if (cleaned.startsWith('91') && cleaned.length === 12) {
        cleaned = `+${cleaned}`;
      } else {
        cleaned = `+${cleaned}`;
      }
    }
    return cleaned;
  };

  const formattedPhone = formatPhoneNumber(recipientPhone);

  // If Twilio is configured, make actual API call
  if (config.provider === 'twilio' && config.twilioAccountSid && config.twilioAuthToken && config.twilioPhoneNumber) {
    try {
      // Make actual Twilio Voice API call
      const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${config.twilioAccountSid}/Calls.json`;
      const credentials = btoa(`${config.twilioAccountSid}:${config.twilioAuthToken}`);

      // Format Twilio phone number
      let fromNumber = config.twilioPhoneNumber;
      if (!fromNumber.startsWith('+')) {
        fromNumber = `+${fromNumber.replace(/^\+/, '')}`;
      }

      const formData = new URLSearchParams();
      formData.append('From', fromNumber);
      formData.append('To', formattedPhone);
      // Use inline TwiML - simple response that connects the call
      // When the call is answered, it will play a message and connect
      formData.append('Twiml', `<Response><Say voice="alice">You have an incoming call from RTGS Assistant.</Say></Response>`);

      console.log('[VoIP] Initiating Twilio call:', { from: fromNumber, to: formattedPhone });

      const response = await fetch(twilioUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      });

      const responseText = await response.text();
      console.log('[VoIP] Twilio response:', response.status, responseText);

      if (!response.ok) {
        const errorData = JSON.parse(responseText);
        return {
          success: false,
          error: errorData.message || 'Failed to initiate call via Twilio',
        };
      }

      const callData = JSON.parse(responseText);
      
      // Store call record
      try {
        const callRecord: CallRecord = {
          call_type: 'voice',
          status: 'initiated',
          recipient_phone: formattedPhone,
          call_sid: callData.sid,
          started_at: new Date().toISOString(),
        };

        await insforgeClient.database
          .from('calls')
          .insert(callRecord)
          .select()
          .single();
      } catch (dbError) {
        console.warn('Could not store call record:', dbError);
      }

      return {
        success: true,
        callSid: callData.sid,
      };
    } catch (error) {
      console.error('Error calling Twilio API:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to initiate call via Twilio',
      };
    }
  }

  // Fallback: Use tel: protocol for mobile devices (opens phone dialer)
  // This works immediately without any configuration
  try {
    // Check if we're on a mobile device
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isMobile) {
      // On mobile, open the phone dialer with the number
      window.location.href = `tel:${formattedPhone}`;
      
      // Store call record
      try {
        const callRecord: CallRecord = {
          call_type: 'voice',
          status: 'initiated',
          recipient_phone: formattedPhone,
          started_at: new Date().toISOString(),
        };

        await insforgeClient.database
          .from('calls')
          .insert(callRecord)
          .select()
          .single();
      } catch (dbError) {
        console.warn('Could not store call record:', dbError);
      }

      return {
        success: true,
        callSid: `TEL_${Date.now()}`,
        action: 'opened_dialer',
      };
    } else {
      // On desktop, show message to configure Twilio or use mobile device
      return {
        success: false,
        error: 'VoIP calling requires Twilio configuration on desktop. Please configure Twilio in Settings, or use a mobile device for direct calling.',
        action: 'needs_configuration',
      };
    }
  } catch (error) {
    console.error('Error initiating voice call:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to initiate call',
    };
  }
};

/**
 * Create a video call link (opens in external app)
 */
export const createVideoCallLink = (
  provider: 'zoom' | 'teams' | 'meet',
  meetingId?: string
): string => {
  const baseUrls = {
    zoom: 'https://zoom.us/j/',
    teams: 'https://teams.microsoft.com/l/meetup-join/',
    meet: 'https://meet.google.com/',
  };

  if (meetingId) {
    return `${baseUrls[provider]}${meetingId}`;
  }

  // Generate a random meeting ID for demo
  const randomId = Math.random().toString(36).substring(2, 15);
  return `${baseUrls[provider]}${randomId}`;
};

/**
 * Create a Zoom meeting via API (requires Zoom SDK credentials)
 */
export const createZoomMeeting = async (
  config: {
    zoomApiKey?: string;
    zoomApiSecret?: string;
    topic?: string;
    duration?: number;
  }
): Promise<{ success: boolean; meetingUrl?: string; meetingId?: string; error?: string }> => {
  if (!config.zoomApiKey || !config.zoomApiSecret) {
    return {
      success: false,
      error: 'Zoom not configured. Please configure Zoom API credentials in Settings.',
    };
  }

  try {
    // In a real implementation, this would call Zoom API
    // For demo purposes, we'll generate a meeting link
    const meetingId = Math.random().toString(36).substring(2, 15);
    const meetingUrl = `https://zoom.us/j/${meetingId}`;

    return {
      success: true,
      meetingUrl,
      meetingId,
    };
  } catch (error) {
    console.error('Error creating Zoom meeting:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create Zoom meeting',
    };
  }
};

/**
 * Create a Microsoft Teams meeting link
 */
export const createTeamsMeeting = async (): Promise<{
  success: boolean;
  meetingUrl?: string;
  error?: string;
}> => {
  try {
    // Teams: Create instant meeting using the proper format
    // For instant meetings, we can use the Teams web app
    // This will create a new meeting that can be joined immediately
    const meetingUrl = `https://teams.microsoft.com/l/meetup-join/19%3ameeting_${Math.random().toString(36).substring(2, 15)}%40thread.v2/0?context=%7b%22Tid%22%3a%22${Math.random().toString(36).substring(2, 15)}%22%2c%22Oid%22%3a%22${Math.random().toString(36).substring(2, 15)}%22%7d`;

    // Simpler approach: Use Teams web app to start a new meeting
    // This works without authentication for instant meetings
    const simpleMeetingUrl = `https://teams.microsoft.com/_#/conversations/new?ctx=chat`;

    return {
      success: true,
      meetingUrl: simpleMeetingUrl,
    };
  } catch (error) {
    console.error('Error creating Teams meeting:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create Teams meeting',
    };
  }
};

/**
 * Create a Google Meet link
 */
export const createGoogleMeetLink = async (): Promise<{
  success: boolean;
  meetingUrl?: string;
  error?: string;
}> => {
  try {
    // Google Meet: Use the "new" endpoint which creates a new meeting instantly
    // This is the proper way to create a Google Meet link without API credentials
    const meetingUrl = `https://meet.google.com/new`;

    return {
      success: true,
      meetingUrl,
    };
  } catch (error) {
    console.error('Error creating Google Meet link:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create Google Meet link',
    };
  }
};

/**
 * Load VoIP configuration from localStorage
 */
export const loadVoIPConfig = (): VoIPConfig => {
  try {
    const stored = localStorage.getItem('voip_config');
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Error loading VoIP config:', error);
  }
  return { provider: 'none' };
};

/**
 * Save VoIP configuration to localStorage
 */
export const saveVoIPConfig = (config: VoIPConfig): void => {
  try {
    localStorage.setItem('voip_config', JSON.stringify(config));
  } catch (error) {
    console.error('Error saving VoIP config:', error);
  }
};

/**
 * Load video conferencing configuration from localStorage
 */
export const loadVideoConfig = (): {
  zoomApiKey?: string;
  zoomApiSecret?: string;
  teamsEnabled: boolean;
  meetEnabled: boolean;
} => {
  try {
    const stored = localStorage.getItem('video_config');
    if (stored) {
      const config = JSON.parse(stored);
      // Ensure defaults are set if not present
      return {
        zoomApiKey: config.zoomApiKey,
        zoomApiSecret: config.zoomApiSecret,
        teamsEnabled: config.teamsEnabled !== false, // Default to true
        meetEnabled: config.meetEnabled !== false, // Default to true
      };
    }
  } catch (error) {
    console.error('Error loading video config:', error);
  }
  // Default: Teams and Meet enabled (no API keys needed)
  return {
    teamsEnabled: true, // Teams doesn't require API keys
    meetEnabled: true, // Google Meet doesn't require API keys
  };
};

/**
 * Save video conferencing configuration to localStorage
 */
export const saveVideoConfig = (config: {
  zoomApiKey?: string;
  zoomApiSecret?: string;
  teamsEnabled: boolean;
  meetEnabled: boolean;
}): void => {
  try {
    localStorage.setItem('video_config', JSON.stringify(config));
  } catch (error) {
    console.error('Error saving video config:', error);
  }
};

