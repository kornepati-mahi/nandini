/**
 * Task Automation Service
 * 
 * Automatically processes tasks and sends WhatsApp messages when officers are mentioned
 * - Extracts officer names from instructions
 * - Looks up phone numbers from officer database
 * - Sends WhatsApp messages dynamically
 * - Calculates SLA deadlines
 * - Schedules reminders
 */

import { 
  createTask, 
  findOfficerByName, 
  createAuditLog, 
  createReminder,
  type Task,
  type Officer,
  type ParsedAction
} from './insforge';
import { insforgeClient } from './insforge';
import { sendWhatsAppMessage, getWhatsAppConfig } from './whatsapp-api';
import { parseWhatsAppMessage } from './whatsapp-mock';

/**
 * Extract officer names and phone numbers from instruction text
 */
export async function extractOfficerInfo(text: string): Promise<{
  officerName?: string;
  phoneNumber?: string;
  officer?: Officer;
  extractedFromContent?: boolean;
}> {
  // Common government officer titles/roles
  const officerPatterns = [
    /(?:call|contact|meet|inform|notify|update)\s+(?:the\s+)?(?:district\s+)?(?:chief\s+)?(?:minister|cm|collector|secretary|cmo|rto|dmo|dsp|sp)/gi,
    /(?:district\s+)?(?:chief\s+)?(?:minister|cm|collector|secretary|cmo|rto|dmo|dsp|sp)/gi,
    /(?:mr\.|mrs\.|ms\.|dr\.)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/g,
  ];

  let officerName: string | undefined;
  let officer: Officer | null = null;

  // Try to find officer name from patterns
  for (const pattern of officerPatterns) {
    const matches = text.match(pattern);
    if (matches && matches.length > 0) {
      // Extract the officer title/name
      const match = matches[0];
      // Clean up the match
      const cleaned = match.replace(/(?:call|contact|meet|inform|notify|update|the|district|chief)\s+/gi, '').trim();
      officerName = cleaned;
      
      // Try to find officer in database by name/role
      officer = await findOfficerByName(cleaned);
      if (officer) {
        break;
      }
    }
  }

  // Extract phone number from text dynamically (Indian format)
  // Support multiple formats: "From: +91 6301400137", "+91 6301400137", "6301400137", etc.
  const phonePatterns = [
    /From:\s*(?:\+91|91|0)?\s*(\d{10})/gi, // "From: +91 6301400137" format
    /Phone:\s*(?:\+91|91|0)?\s*(\d{10})/gi, // "Phone: +91 6301400137" format
    /Contact:\s*(?:\+91|91|0)?\s*(\d{10})/gi, // "Contact: +91 6301400137" format
    /Call:\s*(?:\+91|91|0)?\s*(\d{10})/gi, // "Call: +91 6301400137" format
    /(?:\+91|91|0)?\s*(\d{10})\b/g, // Standalone 10-digit number
    /(?:\+91|91|0)?\s*(\d{5}\s*\d{5})/g, // 5-5 format (e.g., "63014 00137")
    /(?:\+91|91|0)?\s*(\d{3}\s*\d{3}\s*\d{4})/g, // 3-3-4 format (e.g., "630 140 0137")
  ];

  let phoneNumber: string | undefined;
  let extractedPhoneNumber: string | undefined;
  
  for (const pattern of phonePatterns) {
    const matches = text.match(pattern);
    if (matches && matches.length > 0) {
      // Extract the phone number (first capture group or full match)
      const match = matches[0];
      // Extract digits only
      const digits = match.replace(/\D/g, '');
      
      // Validate phone number length
      if (digits.length === 10) {
        // 10-digit number: add +91 prefix
        extractedPhoneNumber = `+91${digits}`;
        phoneNumber = extractedPhoneNumber;
        console.log('[Task Automation] Extracted phone number dynamically:', phoneNumber);
        break;
      } else if (digits.length === 12 && digits.startsWith('91')) {
        // 12-digit number with country code: add + prefix
        extractedPhoneNumber = `+${digits}`;
        phoneNumber = extractedPhoneNumber;
        console.log('[Task Automation] Extracted phone number dynamically:', phoneNumber);
        break;
      } else if (digits.length === 11 && digits.startsWith('0')) {
        // 11-digit number starting with 0: remove 0 and add +91
        extractedPhoneNumber = `+91${digits.substring(1)}`;
        phoneNumber = extractedPhoneNumber;
        console.log('[Task Automation] Extracted phone number dynamically:', phoneNumber);
        break;
      }
    }
  }

  // Use officer's WhatsApp number if available
  if (officer && officer.whatsapp_number) {
    phoneNumber = officer.whatsapp_number;
  } else if (officer && officer.phone_number) {
    phoneNumber = officer.phone_number;
  }

  return {
    officerName,
    phoneNumber,
    officer: officer || undefined,
    extractedFromContent: !!extractedPhoneNumber && !officer, // True if phone extracted from content and no officer found
  };
}

/**
 * Calculate SLA deadline based on task priority and content
 */
export function calculateSLADeadline(task: Task, createdDate: Date = new Date()): Date | null {
  // SLA rules based on priority
  const slaRules: Record<string, number> = {
    high: 24, // 24 hours for high priority
    medium: 72, // 72 hours (3 days) for medium priority
    low: 168, // 168 hours (7 days) for low priority
  };

  const priority = task.priority || 'medium';
  const hours = slaRules[priority] || 72;

  // Check if task has a due date
  if (task.due_at) {
    const dueDate = new Date(task.due_at);
    // Use earlier of: calculated SLA or due date
    const slaDate = new Date(createdDate.getTime() + hours * 60 * 60 * 1000);
    return dueDate < slaDate ? dueDate : slaDate;
  }

  // Calculate SLA deadline
  return new Date(createdDate.getTime() + hours * 60 * 60 * 1000);
}

/**
 * Schedule reminders for a task
 */
export async function scheduleTaskReminders(taskId: string, slaDeadline: Date | null): Promise<void> {
  if (!slaDeadline) return;

  const now = new Date();
  const reminderTimes = [
    { method: 'whatsapp' as const, offsetHours: 1 }, // 1 hour before
    { method: 'whatsapp' as const, offsetHours: 0.5 }, // 30 minutes before
    { method: 'push' as const, offsetHours: 0.25 }, // 15 minutes before
  ];

  for (const reminder of reminderTimes) {
    const reminderTime = new Date(slaDeadline.getTime() - reminder.offsetHours * 60 * 60 * 1000);
    
    // Only schedule if reminder time is in the future
    if (reminderTime > now) {
      try {
        await createReminder({
          entity_type: 'task',
          entity_id: taskId,
          method: reminder.method,
          scheduled_at: reminderTime.toISOString(),
          status: 'pending',
          retry_count: 0,
        });
      } catch (error) {
        console.error('Error scheduling reminder:', error);
        // Don't throw - reminder scheduling should not break task creation
      }
    }
  }
}

/**
 * Create task with automatic WhatsApp sending and automation
 */
export async function createTaskWithAutomation(
  taskData: Omit<Task, 'id' | 'created_at' | 'updated_at'>,
  options: {
    sendWhatsApp?: boolean;
    scheduleReminders?: boolean;
  } = {}
): Promise<Task> {
  // Verify authentication first
  try {
    const { data: userData, error: authError } = await insforgeClient.auth.getCurrentUser();
    if (authError || !userData?.user?.id) {
      throw new Error('User not authenticated. Please sign in to create tasks.');
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
    console.error('[Task Automation] Authentication error:', errorMessage);
    throw new Error(`Authentication required: ${errorMessage}`);
  }

  const { sendWhatsApp = true, scheduleReminders = true } = options;

  // Extract officer info from task content
  const officerInfo = await extractOfficerInfo(taskData.content);
  
  // Calculate SLA deadline
  const slaDeadline = calculateSLADeadline(taskData);
  
  // Only include enhanced fields if they exist (for backward compatibility)
  const taskToCreate: Omit<Task, 'id' | 'created_at' | 'updated_at'> = {
    ...taskData,
    // Only add sla_deadline if calculated (column may not exist in old schema)
    ...(slaDeadline && { sla_deadline: slaDeadline.toISOString() }),
  };

  // Create task (will handle missing columns gracefully)
  const task = await createTask(taskToCreate);

  // Log task creation
  await createAuditLog({
    entity_type: 'task',
    entity_id: task.id,
    action: 'created',
    metadata: {
      source: taskData.source,
      priority: taskData.priority,
      has_officer: !!officerInfo.officer,
      has_phone: !!officerInfo.phoneNumber,
    },
  });

  // Send WhatsApp message dynamically if phone number available (from officer or extracted from text)
  if (sendWhatsApp && officerInfo.phoneNumber) {
    try {
      // Create dynamic WhatsApp message content based on task
      let messageContent = `📋 Task Created\n\n`;
      messageContent += `Task: ${taskData.content}\n`;
      
      if (taskData.priority && taskData.priority !== 'medium') {
        messageContent += `Priority: ${taskData.priority.toUpperCase()}\n`;
      }
      
      if (task.due_at) {
        messageContent += `Due: ${new Date(task.due_at).toLocaleString()}\n`;
      }
      
      if (slaDeadline) {
        messageContent += `SLA Deadline: ${slaDeadline.toLocaleString()}\n`;
      }
      
      if (officerInfo.officer) {
        messageContent += `\nAssigned to: ${officerInfo.officer.name}`;
        if (officerInfo.officer.role) {
          messageContent += ` (${officerInfo.officer.role})`;
        }
      }
      
      messageContent += `\n\nTask ID: ${task.id.substring(0, 8)}...`;

      const config = getWhatsAppConfig();
      console.log('[Task Automation] Sending WhatsApp dynamically to:', officerInfo.phoneNumber);
      console.log('[Task Automation] Message content:', messageContent);
      
      const result = await sendWhatsAppMessage(officerInfo.phoneNumber, messageContent, config);

      if (result.success) {
        // Log WhatsApp sent dynamically
        console.log('[Task Automation] ✅ WhatsApp sent successfully to:', officerInfo.phoneNumber);
        console.log('[Task Automation] Message ID:', result.messageId);
        
        await createAuditLog({
          entity_type: 'task',
          entity_id: task.id,
          action: 'sent_whatsapp',
          metadata: {
            recipient: officerInfo.officer?.name || 'Unknown',
            phone_number: officerInfo.phoneNumber,
            message_id: result.messageId,
            sent_dynamically: true,
            extracted_from_content: officerInfo.extractedFromContent || false,
          },
        });

        // Update task with WhatsApp info
        if (!task.source_metadata) {
          task.source_metadata = {} as Record<string, unknown>;
        }
        (task.source_metadata as Record<string, unknown>).whatsapp_sent = true;
        (task.source_metadata as Record<string, unknown>).whatsapp_message_id = result.messageId;
        if (officerInfo.officer) {
          (task.source_metadata as Record<string, unknown>).officer_name = officerInfo.officer.name;
        }
        (task.source_metadata as Record<string, unknown>).officer_phone = officerInfo.phoneNumber;
      } else {
        // Log WhatsApp failure with detailed error
        console.error('[Task Automation] WhatsApp send failed:', {
          phoneNumber: officerInfo.phoneNumber,
          error: result.error,
          taskId: task.id,
        });
        
        // Check if it's an account registration error
        const isAccountError = result.error?.includes('Account not registered') || 
                              result.error?.includes('133010') ||
                              result.error?.includes('not registered');
        
        await createAuditLog({
          entity_type: 'task',
          entity_id: task.id,
          action: 'whatsapp_failed',
          metadata: {
            recipient: officerInfo.officer?.name || 'Unknown',
            phone_number: officerInfo.phoneNumber,
            error: result.error,
            error_details: result.error,
            is_account_error: isAccountError,
            setup_required: isAccountError,
          },
        });
        
        // Don't fail task creation - WhatsApp is optional
        console.warn('[Task Automation] Task created successfully, but WhatsApp failed. Task ID:', task.id);
      }
    } catch (error) {
      console.error('Error sending WhatsApp:', error);
      // Log error but don't fail task creation
      await createAuditLog({
        entity_type: 'task',
        entity_id: task.id,
        action: 'whatsapp_error',
        metadata: {
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      });
    }
  }

  // Schedule reminders if SLA deadline exists
  if (scheduleReminders && slaDeadline && task.id) {
    await scheduleTaskReminders(task.id, slaDeadline);
  }

  return task;
}

/**
 * Process parsed actions from instruction and create tasks with automation
 */
export async function processParsedActions(
  actions: ParsedAction[],
  sourceTask: Task
): Promise<Task[]> {
  const createdTasks: Task[] = [];

  for (const action of actions) {
    try {
      // Create task for each parsed action
      const taskData: Omit<Task, 'id' | 'created_at' | 'updated_at'> = {
        source: sourceTask.source,
        source_metadata: sourceTask.source_metadata,
        raw_text: action.target || action.action,
        content: `${action.action}${action.target ? `: ${action.target}` : ''}`,
        status: 'open',
        lifecycle_status: 'parsed',
        priority: action.priority || sourceTask.priority || 'medium',
        assigned_to: action.assignee,
        due_at: action.due_date,
        parsed_actions: [action],
        confidence_score: sourceTask.confidence_score,
        language: sourceTask.language,
        suggested_by: 'action_extractor_v1',
      };

      // Calculate SLA for this action
      const slaDeadline = calculateSLADeadline(taskData);
      if (slaDeadline) {
        taskData.sla_deadline = slaDeadline.toISOString();
      }

      // Create task with automation
      const task = await createTaskWithAutomation(taskData, {
        sendWhatsApp: true,
        scheduleReminders: true,
      });

      createdTasks.push(task);
    } catch (error) {
      console.error('Error processing parsed action:', error);
      // Continue with other actions
    }
  }

  return createdTasks;
}

