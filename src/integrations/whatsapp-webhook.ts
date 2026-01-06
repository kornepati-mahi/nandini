/**
 * WhatsApp Webhook Handler for Real-Time Message Processing
 * 
 * This module handles incoming WhatsApp webhook requests and processes them in real-time.
 * For production, this would be deployed as a server endpoint.
 * For client-side demo, this simulates webhook processing.
 */

import { handleWhatsAppWebhookProduction, parseWhatsAppBusinessWebhook, type WhatsAppConfig } from './whatsapp-api';
import { insforgeClient } from './insforge';

/**
 * Simulate webhook endpoint for client-side demo
 * In production, this would be a server endpoint like: POST /api/whatsapp/webhook
 */
export async function simulateWhatsAppWebhookEndpoint(
  payload: unknown,
  signature?: string
): Promise<{
  success: boolean;
  tasksCreated: number;
  errors: string[];
}> {
  try {
    // Parse WhatsApp Business API webhook format
    const webhookPayload = parseWhatsAppBusinessWebhook(payload);
    
    if (!webhookPayload) {
      return {
        success: false,
        tasksCreated: 0,
        errors: ['Invalid webhook payload format'],
      };
    }

    // Process webhook with production handler
    const config = await import('./whatsapp-api').then(m => m.getWhatsAppConfig());
    const result = await handleWhatsAppWebhookProduction(payload, signature, config);
    
    return result;
  } catch (error) {
    console.error('[WhatsApp Webhook] Error processing webhook:', error);
    return {
      success: false,
      tasksCreated: 0,
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}

/**
 * Real-time webhook polling simulation
 * In production, this would be handled by actual webhook endpoint
 * For demo, we simulate periodic checks for new messages
 */
export function startWhatsAppWebhookPolling(
  onMessageReceived: (tasksCreated: number) => void,
  interval = 5000 // Check every 5 seconds
): () => void {
  let isPolling = true;
  let lastCheckTime = Date.now();

  const poll = async () => {
    if (!isPolling) return;

    try {
      // Verify authentication
      const { data: userData, error: authError } = await insforgeClient.auth.getCurrentUser();
      if (authError || !userData?.user?.id) {
        console.warn('[WhatsApp Webhook] Not authenticated, skipping poll');
        return;
      }

      // In production, this would fetch from your webhook endpoint
      // For demo, we simulate checking for new messages
      // You could integrate with a backend that polls WhatsApp API
      
      // Simulate: Check if there are new tasks created from WhatsApp
      // This is a placeholder - in production, implement actual webhook endpoint
      
      lastCheckTime = Date.now();
    } catch (error) {
      console.error('[WhatsApp Webhook] Polling error:', error);
    }
  };

  // Start polling
  poll();
  const intervalId = setInterval(poll, interval);

  // Return cleanup function
  return () => {
    isPolling = false;
    clearInterval(intervalId);
  };
}

/**
 * Handle incoming webhook (for production server deployment)
 * This function should be called by your backend webhook endpoint
 */
export async function handleIncomingWebhook(
  req: {
    body: unknown;
    headers: { [key: string]: string | string[] | undefined };
  },
  config?: WhatsAppConfig
): Promise<{
  success: boolean;
  tasksCreated: number;
  errors: string[];
  challenge?: string; // For webhook verification
}> {
  // Handle webhook verification (GET request)
  const mode = typeof req.body === 'object' && req.body !== null && 'hub.mode' in req.body
    ? (req.body as { 'hub.mode': string })['hub.mode']
    : null;
  
  const challenge = typeof req.body === 'object' && req.body !== null && 'hub.challenge' in req.body
    ? (req.body as { 'hub.challenge': string })['hub.challenge']
    : null;
  
  const verifyToken = typeof req.body === 'object' && req.body !== null && 'hub.verify_token' in req.body
    ? (req.body as { 'hub.verify_token': string })['hub.verify_token']
    : null;

  // Webhook verification request
  if (mode === 'subscribe') {
    const cfg = config || await import('./whatsapp-api').then(m => m.getWhatsAppConfig());
    const expectedToken = cfg.webhookVerifyToken || 'bidalert_webhook';
    
    if (verifyToken === expectedToken && challenge) {
      console.log('[WhatsApp Webhook] Verification successful');
      return {
        success: true,
        tasksCreated: 0,
        errors: [],
        challenge,
      };
    } else {
      console.error('[WhatsApp Webhook] Verification failed - token mismatch');
      return {
        success: false,
        tasksCreated: 0,
        errors: ['Invalid verify token'],
      };
    }
  }

  // Handle actual webhook message (POST request)
  const signature = typeof req.headers['x-hub-signature-256'] === 'string'
    ? req.headers['x-hub-signature-256']
    : undefined;

  const result = await simulateWhatsAppWebhookEndpoint(req.body, signature);
  
  if (result.success && result.tasksCreated > 0) {
    console.log(`[WhatsApp Webhook] Successfully created ${result.tasksCreated} tasks from WhatsApp messages`);
  }

  return result;
}

