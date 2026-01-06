/**
 * Mock WhatsApp API Integration
 * 
 * This module simulates WhatsApp API integration for hackathon demonstration.
 * In production, this would connect to actual WhatsApp Business API or webhook.
 * 
 * Features:
 * - Simulate receiving WhatsApp messages
 * - Auto-create tasks from WhatsApp instructions
 * - Parse WhatsApp message format
 * - Handle mentions and forwarded messages
 */

import { createTask } from './insforge';
import { insforgeClient } from './insforge';
import type { Task, ParsedAction } from './insforge';
import { createTaskWithAutomation } from './task-automation';

export interface WhatsAppMessage {
  id: string;
  from: string; // Phone number or contact name
  message: string;
  timestamp: string;
  type: 'text' | 'image' | 'document' | 'forwarded';
  forwarded?: boolean;
  mentions?: string[];
}

export interface WhatsAppWebhookPayload {
  messages: WhatsAppMessage[];
}

/**
 * Parse WhatsApp message and extract task information with confidence scoring
 * Enhanced per specification with entity extraction and confidence scoring
 */
export function parseWhatsAppMessage(message: WhatsAppMessage): {
  content: string;
  priority: Task['priority'];
  source: Task['source'];
  confidence: number; // 0-1 confidence score
  parsed_actions?: ParsedAction[]; // Extracted actions
  language?: 'en' | 'te' | 'mixed'; // Language detection
  entities?: Array<{type: string; text: string; normalized?: string}>; // Extracted entities
} {
  const text = message.message.toLowerCase();
  const originalText = message.message;
  
  // Language detection (basic)
  const hasTelugu = /[\u0C00-\u0C7F]/.test(originalText);
  const hasEnglish = /[a-zA-Z]/.test(originalText);
  const language: 'en' | 'te' | 'mixed' = hasTelugu && hasEnglish ? 'mixed' : 
                                          hasTelugu ? 'te' : 'en';
  
  // Detect priority keywords
  let priority: Task['priority'] = 'medium';
  const priorityKeywords = {
    high: ['urgent', 'asap', 'immediate', 'critical', 'emergency', 'important', 'urgently'],
    low: ['low priority', 'whenever', 'when convenient', 'no rush', 'later']
  };
  
  if (priorityKeywords.high.some(kw => text.includes(kw))) {
    priority = 'high';
  } else if (priorityKeywords.low.some(kw => text.includes(kw))) {
    priority = 'low';
  }
  
  // Clean up forwarded message prefix
  let content = message.message;
  if (message.forwarded) {
    // Remove common forwarded message prefixes
    content = content.replace(/^.*?─\s*/, '').trim();
  }
  
  // Remove mentions if present
  if (message.mentions && message.mentions.length > 0) {
    message.mentions.forEach(mention => {
      content = content.replace(`@${mention}`, '').trim();
    });
  }
  
  // Extract entities (dates, persons, departments)
  const entities: Array<{type: string; text: string; normalized?: string}> = [];
  
  // Date extraction (basic patterns)
  const datePatterns = [
    /\b(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})\b/g,
    /\b(tomorrow|today|next week|next month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,
    /\b(by|before|on|after)\s+(\d{1,2}[\/-]\d{1,2})\b/gi,
    /\b(nov|dec|jan|feb|mar|apr|may|jun|jul|aug|sep|oct)[a-z]*\s+\d{1,2}\b/gi
  ];
  
  datePatterns.forEach(pattern => {
    const matches = originalText.match(pattern);
    if (matches) {
      matches.forEach(match => {
        entities.push({ type: 'DATE', text: match });
      });
    }
  });
  
  // Department/person extraction (basic patterns)
  const departmentKeywords = ['department', 'dept', 'office', 'collector', 'cmo', 'secretary', 'minister'];
  departmentKeywords.forEach(keyword => {
    if (text.includes(keyword)) {
      entities.push({ type: 'DEPARTMENT', text: keyword });
    }
  });
  
  // Action extraction (basic patterns)
  const actionKeywords = ['review', 'submit', 'prepare', 'call', 'meet', 'discuss', 'attend', 'complete', 'send'];
  const parsed_actions: ParsedAction[] = [];
  
  actionKeywords.forEach(keyword => {
    if (text.includes(keyword)) {
      // Extract simple action
      const actionMatch = originalText.match(new RegExp(`${keyword}[^.!?]*`, 'i'));
      if (actionMatch) {
        parsed_actions.push({
          action: keyword,
          target: actionMatch[0].substring(keyword.length).trim(),
          priority: priority,
        });
      }
    }
  });
  
  // Calculate confidence score (0-1)
  // Base confidence on:
  // 1. Action keywords present (40%)
  // 2. Date/entity extraction (30%)
  // 3. Message length and structure (30%)
  let confidence = 0.5; // Base confidence
  
  if (parsed_actions.length > 0) confidence += 0.3;
  if (entities.length > 0) confidence += 0.2;
  if (content.length > 20 && content.length < 500) confidence += 0.1;
  if (priority !== 'medium') confidence += 0.1; // Priority indicates actionable content
  
  // Cap at 1.0
  confidence = Math.min(1.0, confidence);
  
  // If confidence is low, default to 0.6 minimum for actionable content
  if (parsed_actions.length > 0 && confidence < 0.6) {
    confidence = 0.6;
  }
  
  return {
    content: content.trim(),
    priority,
    source: 'whatsapp' as const,
    confidence,
    parsed_actions: parsed_actions.length > 0 ? parsed_actions : undefined,
    language,
    entities: entities.length > 0 ? entities : undefined,
  };
}

/**
 * Simulate receiving WhatsApp messages via webhook
 * In production, this would be called by WhatsApp webhook
 */
export async function handleWhatsAppWebhook(payload: WhatsAppWebhookPayload): Promise<{
  success: boolean;
  tasksCreated: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let tasksCreated = 0;
  
  try {
    // Verify authentication
    const { data: userData, error: authError } = await insforgeClient.auth.getCurrentUser();
    if (authError || !userData?.user?.id) {
      throw new Error('User not authenticated');
    }
    
    // Process each message
    for (const message of payload.messages) {
      try {
        const parsed = parseWhatsAppMessage(message);
        
        // Only create task if message contains actionable content
        // Enhanced: Use confidence threshold (0.5 minimum)
        // Enhanced: Use automation service for automatic WhatsApp sending
        if (parsed.content.length > 5 && parsed.confidence >= 0.5) {
          await createTaskWithAutomation({
            source: parsed.source,
            source_metadata: {
              type: message.type,
              from: message.from,
              message_id: message.id,
            },
            raw_text: message.message,
            content: `[WhatsApp from ${message.from}] ${parsed.content}`,
            status: 'open',
            lifecycle_status: parsed.confidence >= 0.7 ? 'parsed' : 'received', // High confidence = auto-parsed
            priority: parsed.priority,
            confidence_score: parsed.confidence,
            parsed_actions: parsed.parsed_actions,
            language: parsed.language,
            suggested_by: 'nlp_pipeline_v1',
          }, {
            sendWhatsApp: true, // Automatically send WhatsApp if officer found
            scheduleReminders: true, // Schedule reminders
          });
          tasksCreated++;
        } else if (parsed.content.length > 5) {
          // Low confidence - create but mark for review
          await createTaskWithAutomation({
            source: parsed.source,
            source_metadata: {
              type: message.type,
              from: message.from,
              message_id: message.id,
            },
            raw_text: message.message,
            content: `[WhatsApp from ${message.from}] ${parsed.content}`,
            status: 'open',
            lifecycle_status: 'received', // Needs review
            priority: parsed.priority,
            confidence_score: parsed.confidence,
            language: parsed.language,
            suggested_by: 'nlp_pipeline_v1',
          }, {
            sendWhatsApp: true, // Still try to send WhatsApp
            scheduleReminders: true,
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
 * Simulate sending WhatsApp message (for demo purposes)
 */
export async function sendWhatsAppMessage(to: string, message: string): Promise<{
  success: boolean;
  messageId?: string;
}> {
  // In production, this would call WhatsApp Business API
  // For demo, we'll simulate successful send
  console.log(`[WhatsApp Mock] Sending to ${to}: ${message}`);
  
  return {
    success: true,
    messageId: `wa_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  };
}

/**
 * Create sample WhatsApp messages for demonstration
 */
export function generateMockWhatsAppMessages(): WhatsAppMessage[] {
  return [
    {
      id: `wa_${Date.now()}_1`,
      from: '+91 98765 43210',
      message: 'Urgent: Please review the quarterly report and submit by EOD',
      timestamp: new Date().toISOString(),
      type: 'text',
      forwarded: false,
    },
    {
      id: `wa_${Date.now()}_2`,
      from: 'CMO Office',
      message: 'Meeting scheduled with Chief Secretary tomorrow at 10 AM. Please confirm attendance.',
      timestamp: new Date().toISOString(),
      type: 'text',
      forwarded: true,
    },
    {
      id: `wa_${Date.now()}_3`,
      from: '+91 91234 56789',
      message: 'District Collector meeting - need to discuss revenue collection targets',
      timestamp: new Date().toISOString(),
      type: 'text',
      forwarded: false,
      mentions: ['Collector'],
    },
  ];
}

/**
 * Demo function to simulate incoming WhatsApp webhook
 */
export async function simulateWhatsAppWebhook(): Promise<{
  success: boolean;
  tasksCreated: number;
  errors: string[];
}> {
  const mockMessages = generateMockWhatsAppMessages();
  const result = await handleWhatsAppWebhook({ messages: mockMessages });
  
  console.log('[WhatsApp Mock] Webhook simulation result:', result);
  
  if (result.success) {
    console.log(`[WhatsApp Mock] Successfully created ${result.tasksCreated} tasks`);
  } else {
    console.error('[WhatsApp Mock] Errors:', result.errors);
  }
  
  return result;
}

