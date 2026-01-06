import { createClient } from '@insforge/sdk';

// Get base URL from environment variable or use default
// Updated to match MCP configuration
const INSFORGE_BASE_URL = import.meta.env.VITE_INSFORGE_API_URL || 'https://6vavpf5z.us-west.insforge.app';

// Get API key from environment variable (if needed)
// Updated to match MCP configuration
const INSFORGE_API_KEY = import.meta.env.VITE_INSFORGE_API_KEY || 'ik_7c53f317f87394b0984fd534ae1f1c75';

// Create Insforge client instance
export const insforgeClient = createClient({
  baseUrl: INSFORGE_BASE_URL,
  ...(INSFORGE_API_KEY && { apiKey: INSFORGE_API_KEY })
});

// Test connection function
export const testInsforgeConnection = async () => {
  try {
    console.log('🔍 Testing Insforge connection...');
    console.log(`Base URL: ${INSFORGE_BASE_URL}`);
    console.log(`API Key: ${INSFORGE_API_KEY ? 'Set' : 'Not set'}`);

    // Try to get current user to test connection
    const { data, error } = await insforgeClient.auth.getCurrentUser();

    if (error) {
      const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
      const errorCode = (error as { code?: string }).code;
      const statusCode = (error as { statusCode?: number }).statusCode;

      if (errorCode === '42P01' || errorMessage.includes('does not exist') || errorMessage.includes('relation') || errorMessage.includes('404')) {
        console.warn('⚠️  Insforge users table is missing. Application will have limited functionality until tables are created.');
        return { connected: true, authenticated: false, error: 'MISSING_USERS_TABLE' };
      }

      // 406 Not Acceptable often means the record was expected (single) but not found
      if (statusCode === 406 || errorMessage.includes('406')) {
        console.warn('⚠️  User is authenticated but profile record is missing (406).');
        return { connected: true, authenticated: true, user: data?.user || null, needsProfile: true };
      }

      console.warn('⚠️  Connection test: Not authenticated (this is OK if not signed in)');
      return { connected: true, authenticated: false, error: null };
    }

    if (data?.user) {
      console.log('✅ Connection test: Connected and authenticated!');
      return { connected: true, authenticated: true, user: data.user };
    }

    return { connected: true, authenticated: false, error: null, needsProfile: false };
  } catch (error) {
    console.error('❌ Connection test failed:', error);
    return {
      connected: false,
      authenticated: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      needsProfile: false
    };
  }
};

export const getCurrentUser = async () => {
  try {
    const { data, error } = await insforgeClient.auth.getCurrentUser();

    if (error) {
      const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
      const statusCode = (error as { statusCode?: number }).statusCode;

      if (statusCode === 406 || errorMessage.includes('406')) {
        return { data: null, error, needsProfile: true };
      }
    }

    return { data, error, needsProfile: false };
  } catch (error) {
    return { data: null, error, needsProfile: false };
  }
};
// Helper to create profile if missing (helps resolve 406 errors)
export const createProfileIfMissing = async () => {
  try {
    const { data: sessionData } = insforgeClient.auth.getCurrentSession();
    const sessionUser = sessionData?.session?.user;

    if (sessionUser) {
      console.log('Attempting to create profile for:', sessionUser.email);

      // Use direct database insert to ensure the row is created
      const { error } = await insforgeClient.database.from('users').insert({
        id: sessionUser.id,
        email: sessionUser.email,
        nickname: sessionUser.email?.split('@')[0] || 'User',
      });

      if (error) {
        console.error('Error creating profile record:', error);
        // Fallback to setProfile in case insert is blocked but setProfile works differently
        try {
          await insforgeClient.auth.setProfile({
            nickname: sessionUser.email?.split('@')[0] || 'User',
          });
          return true;
        } catch (e) {
          return false;
        }
      }
      return true;
    }
    return false;
  } catch (error) {
    console.error('Exception in createProfileIfMissing:', error);
    return false;
  }
};
// Helper function to ensure user is authenticated before operations
// This also helps ensure the token is refreshed and included in requests
export const ensureAuthenticated = async () => {
  try {
    // Get current user - this should refresh/validate the session
    const { data: userData, error: authError } = await insforgeClient.auth.getCurrentUser();

    if (authError) {
      const errorMessage = typeof authError === 'string' ? authError : (authError as { message?: string }).message || '';
      const errorCode = (authError as { code?: string }).code;
      const statusCode = (authError as { statusCode?: number }).statusCode;

      if (errorCode === '42P01' || errorMessage.includes('does not exist') || errorMessage.includes('relation') || errorMessage.includes('404')) {
        console.error('Critical Error: Insforge users table is missing.');
        throw new Error('Database tables not found. Please visit /dashboard/setup to initialize your database.');
      }

      // If 406, the session might be valid but the profile row is missing
      if (statusCode === 406 || errorMessage.includes('406')) {
        console.warn('Session valid but profile missing (406). Attempting to auto-create...');
        const { data: sessionData } = insforgeClient.auth.getCurrentSession();
        const sessionUser = sessionData?.session?.user;

        if (sessionUser) {
          try {
            // First try direct insert
            await insforgeClient.database.from('users').insert({
              id: sessionUser.id,
              email: sessionUser.email,
              nickname: sessionUser.email?.split('@')[0] || 'User',
            });
            return sessionUser.id;
          } catch (profileError) {
            console.warn('Direct insert failed, trying setProfile fallback:', profileError);
            try {
              await insforgeClient.auth.setProfile({
                nickname: sessionUser.email?.split('@')[0] || 'User',
              });
              return sessionUser.id;
            } catch (e) {
              console.error('All profile creation attempts failed:', e);
            }
          }
        }
      }

      console.error('Authentication error:', authError);
      throw new Error('User not authenticated. Please sign in.');
    }

    if (!userData?.user?.id) {
      throw new Error('User not authenticated. Please sign in.');
    }

    // Return user ID for use in queries
    return userData.user.id;
  } catch (error) {
    console.error('ensureAuthenticated error:', error);
    throw error;
  }
};

// Enhanced Types per Specification

// Participant type for meetings
export type MeetingParticipant = {
  id: string;
  role?: string;
  email?: string;
  name?: string;
};

// Reminder type for meetings and tasks
export type Reminder = {
  method: "push" | "sms" | "email";
  offset_minutes: number;
  sent_at?: string;
  status?: "pending" | "sent" | "failed";
};

// Audit log entry
export type AuditLogEntry = {
  event: string;
  by: string;
  ts: string;
  metadata?: Record<string, unknown>;
};

// Entity extraction for documents
export type ExtractedEntity = {
  type: "DEPARTMENT" | "DATE" | "PERSON" | "LOCATION" | "ACTION" | "DEADLINE";
  text: string;
  normalized?: string;
  confidence?: number;
};

// Parsed action from instructions
export type ParsedAction = {
  action: string;
  target?: string;
  assignee?: string;
  due_date?: string;
  priority?: "low" | "medium" | "high";
  status?: "pending" | "in_progress" | "completed";
};

// Instruction lifecycle status
export type InstructionLifecycleStatus =
  | "received"      // Just received, not yet parsed
  | "parsed"        // Parsed by AI, awaiting acknowledgment
  | "acknowledged"  // Acknowledged by officer
  | "assigned"      // Assigned to someone
  | "completed"    // Task completed
  | "cancelled";    // Cancelled

// Meeting type (enhanced per specification)
export type Meeting = {
  id?: string;
  user_id?: string;
  title: string;
  description?: string;
  starts_at: string; // ISO string
  ends_at?: string; // ISO string
  // Enhanced: participants as objects
  participants?: MeetingParticipant[];
  // Legacy support: keep attendees as string array for backward compatibility
  attendees?: string[];
  priority?: "normal" | "senior" | "Emergency" | "Routine" | "High";
  status?: "scheduled" | "confirmed" | "completed" | "cancelled";
  location?: string;
  ai_suggested?: boolean;
  // Enhanced: reminders array
  reminders?: Reminder[];
  // Enhanced: audit trail
  audit_trail?: AuditLogEntry[];
  created_by?: string;
  created_at?: string;
  updated_at?: string;
};

// Task/Instruction type (enhanced per specification)
export type Task = {
  id?: string;
  user_id?: string;
  // Enhanced: source as object with metadata
  source: "whatsapp" | "app" | "document";
  source_metadata?: {
    type?: string;
    from?: string;
    message_id?: string;
  };
  // Raw text from instruction
  raw_text?: string;
  content: string;
  due_at?: string; // ISO
  // Enhanced: instruction lifecycle status
  lifecycle_status?: InstructionLifecycleStatus;
  status?: "open" | "in_progress" | "done" | "cancelled";
  priority?: "low" | "medium" | "high";
  assigned_to?: string;
  reminder_at?: string;
  // Enhanced: confidence score from AI parsing
  confidence_score?: number; // 0-1
  // Enhanced: parsed actions array
  parsed_actions?: ParsedAction[];
  // Enhanced: SLA tracking
  sla_deadline?: string;
  escalation_level?: number;
  // Enhanced: language detection
  language?: "en" | "te" | "mixed"; // English, Telugu, or mixed
  // Enhanced: suggested by AI
  suggested_by?: string;
  created_at?: string;
  updated_at?: string;
};

// Document type (enhanced per specification)
export type DocumentRecord = {
  id?: string;
  user_id?: string;
  name: string;
  storage_url?: string;
  storage_key?: string;
  file_type?: string;
  file_size?: number;
  // Enhanced: extracted text from OCR
  extracted_text?: string;
  // Enhanced: structured analysis
  analysis?: {
    summary?: string;
    suggestedActions?: string[];
    priority?: string;
    routeTo?: string;
  };
  // Enhanced: entities array
  entities?: ExtractedEntity[];
  // Enhanced: actions array
  actions?: ParsedAction[];
  routed_to?: string;
  tags?: string[];
  status?: "uploaded" | "analyzing" | "analyzed" | "routed";
  // Enhanced: confidence score
  confidence_score?: number; // 0-1
  // Enhanced: routing suggestions
  routing_suggestions?: string[];
  // Enhanced: language detection
  language?: "en" | "te" | "mixed";
  created_at?: string;
  updated_at?: string;
};

export type Message = {
  id?: string;
  user_id?: string;
  recipient_id?: string;
  content: string;
  attachment_url?: string;
  attachment_type?: string;
  message_type?: "text" | "image" | "document" | "system";
  read_at?: string;
  created_at?: string;
};

// Officer/Contact type for managing government officers
export type Officer = {
  id?: string;
  user_id?: string;
  name: string;
  role?: string; // e.g., "District CM", "CMO", "Secretary"
  department?: string;
  phone_number?: string;
  email?: string;
  whatsapp_number?: string; // WhatsApp number (may differ from phone)
  designation?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
};

// Reminder record
export type ReminderRecord = {
  id?: string;
  user_id?: string;
  entity_type: "task" | "meeting";
  entity_id: string;
  method: "push" | "sms" | "email" | "whatsapp";
  scheduled_at: string; // ISO
  sent_at?: string;
  status?: "pending" | "sent" | "failed";
  retry_count?: number;
  created_at?: string;
};

// Audit log entry
export type AuditLog = {
  id?: string;
  user_id?: string;
  entity_type: "task" | "meeting" | "document" | "message";
  entity_id?: string;
  action: string; // e.g., "created", "updated", "deleted", "sent_whatsapp"
  metadata?: Record<string, unknown>;
  created_at?: string;
};

// Meetings CRUD
export const createMeeting = async (meeting: Omit<Meeting, 'id' | 'created_at' | 'updated_at'>) => {
  const userId = await ensureAuthenticated();

  const { data, error } = await insforgeClient.database
    .from('meetings')
    .insert([{ ...meeting, user_id: userId }])
    .select()
    .single();

  if (error) {
    console.error('Create meeting error:', error);
    throw error;
  }
  return data;
};

export const listMeetings = async () => {
  const userId = await ensureAuthenticated();

  const { data, error } = await insforgeClient.database
    .from('meetings')
    .select('*')
    .eq('user_id', userId)
    .order('starts_at', { ascending: true });

  if (error) {
    console.error('List meetings error:', error);
    // If table doesn't exist (PostgreSQL error code 42P01), return empty array instead of throwing
    const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
    const errorCode = (error as { code?: string }).code;
    const statusCode = (error as { statusCode?: number }).statusCode;

    // PostgreSQL error code 42P01 = relation does not exist
    if (
      errorCode === '42P01' ||
      errorCode === 'PGRST116' ||
      statusCode === 404 ||
      errorMessage.includes('does not exist') ||
      errorMessage.includes('relation') ||
      errorMessage.includes('not found') ||
      errorMessage.includes('404')
    ) {
      console.warn('Meetings table does not exist yet. Please create it using the SQL in create-core-tables.sql or via /dashboard/setup');
      return [];
    }
    throw error;
  }
  return data || [];
};

export const updateMeeting = async (id: string, updates: Partial<Meeting>) => {
  const { data, error } = await insforgeClient.database
    .from('meetings')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const deleteMeeting = async (id: string) => {
  const { error } = await insforgeClient.database
    .from('meetings')
    .delete()
    .eq('id', id);

  if (error) throw error;
};

// Tasks CRUD
export const createTask = async (task: Omit<Task, 'id' | 'created_at' | 'updated_at'>) => {
  const userId = await ensureAuthenticated();

  // Filter out undefined/null values and only include basic fields that should exist
  // This handles backward compatibility with existing tables that don't have new columns
  const taskToInsert: Record<string, unknown> = {
    user_id: userId,
    source: task.source,
    content: task.content,
  };

  // Only include optional fields if they have values (and columns may exist)
  if (task.status) taskToInsert.status = task.status;
  if (task.priority) taskToInsert.priority = task.priority;
  if (task.due_at) taskToInsert.due_at = task.due_at;
  if (task.assigned_to) taskToInsert.assigned_to = task.assigned_to;
  if (task.reminder_at) taskToInsert.reminder_at = task.reminder_at;

  // Enhanced fields (may not exist in old schema - will be added if present)
  // These will fail gracefully if columns don't exist, but we try to include them
  if (task.source_metadata) taskToInsert.source_metadata = task.source_metadata;
  if (task.raw_text) taskToInsert.raw_text = task.raw_text;
  if (task.lifecycle_status) taskToInsert.lifecycle_status = task.lifecycle_status;
  if (task.confidence_score !== undefined) taskToInsert.confidence_score = task.confidence_score;
  if (task.parsed_actions) taskToInsert.parsed_actions = task.parsed_actions;
  if (task.sla_deadline) taskToInsert.sla_deadline = task.sla_deadline;
  if (task.escalation_level !== undefined) taskToInsert.escalation_level = task.escalation_level;
  if (task.language) taskToInsert.language = task.language;
  if (task.suggested_by) taskToInsert.suggested_by = task.suggested_by;

  try {
    const { data, error } = await insforgeClient.database
      .from('tasks')
      .insert([taskToInsert])
      .select()
      .single();

    if (error) {
      // If error is about missing columns, try again without enhanced fields
      const errorCode = (error as { code?: string }).code;
      const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';

      if (errorCode === 'PGRST204' || errorMessage.includes('column') || errorMessage.includes('schema cache')) {
        console.warn('Some enhanced columns may not exist. Creating task with basic fields only.');

        // Retry with only basic fields
        const basicTask: Record<string, unknown> = {
          user_id: userId,
          source: task.source,
          content: task.content,
          status: task.status || 'open',
          priority: task.priority || 'medium',
        };

        if (task.due_at) basicTask.due_at = task.due_at;
        if (task.assigned_to) basicTask.assigned_to = task.assigned_to;
        if (task.reminder_at) basicTask.reminder_at = task.reminder_at;

        const { data: basicData, error: basicError } = await insforgeClient.database
          .from('tasks')
          .insert([basicTask])
          .select()
          .single();

        if (basicError) {
          console.error('Create task error (basic fields):', basicError);
          throw basicError;
        }

        return basicData as Task;
      }

      console.error('Create task error:', error);
      throw error;
    }
    return data;
  } catch (error) {
    console.error('Create task error:', error);
    throw error;
  }
};

export const listTasks = async () => {
  const userId = await ensureAuthenticated();

  const { data, error } = await insforgeClient.database
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('List tasks error:', error);
    // If table doesn't exist (PostgreSQL error code 42P01), return empty array instead of throwing
    const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
    const errorCode = (error as { code?: string }).code;
    const statusCode = (error as { statusCode?: number }).statusCode;

    // PostgreSQL error code 42P01 = relation does not exist
    if (
      errorCode === '42P01' ||
      errorCode === 'PGRST116' ||
      statusCode === 404 ||
      errorMessage.includes('does not exist') ||
      errorMessage.includes('relation') ||
      errorMessage.includes('not found') ||
      errorMessage.includes('404')
    ) {
      console.warn('Tasks table does not exist yet. Please create it using the SQL in create-core-tables.sql or via /dashboard/setup');
      return [];
    }
    throw error;
  }
  return data || [];
};

export const updateTask = async (id: string, updates: Partial<Task>) => {
  const { data, error } = await insforgeClient.database
    .from('tasks')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const deleteTask = async (id: string) => {
  const { error } = await insforgeClient.database
    .from('tasks')
    .delete()
    .eq('id', id);

  if (error) throw error;
};

// Officers/Contacts CRUD
export const createOfficer = async (officer: Omit<Officer, 'id' | 'created_at' | 'updated_at'>) => {
  const userId = await ensureAuthenticated();

  const { data, error } = await insforgeClient.database
    .from('officers')
    .insert([{ ...officer, user_id: userId }])
    .select()
    .single();

  if (error) {
    console.error('Create officer error:', error);
    throw error;
  }
  return data;
};

export const listOfficers = async () => {
  const userId = await ensureAuthenticated();

  const { data, error } = await insforgeClient.database
    .from('officers')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) {
    console.error('List officers error:', error);
    // If table doesn't exist (PostgreSQL error code 42P01), return empty array instead of throwing
    const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
    const errorCode = (error as { code?: string }).code;
    const statusCode = (error as { statusCode?: number }).statusCode;

    // PostgreSQL error code 42P01 = relation does not exist
    if (
      errorCode === '42P01' ||
      errorCode === 'PGRST116' || // PostgREST table not found code
      statusCode === 404 ||
      errorMessage.includes('does not exist') ||
      errorMessage.includes('relation') ||
      errorMessage.includes('not found') ||
      errorMessage.includes('404')
    ) {
      console.warn('Officers table does not exist yet. Please create it using the migration SQL in insforge-migrations.sql');
      return [];
    }
    throw error;
  }
  return data || [];
};

export const findOfficerByName = async (name: string): Promise<Officer | null> => {
  const userId = await ensureAuthenticated();

  try {
    // Get all officers and filter in memory (more reliable than like queries)
    const { data: allOfficers, error } = await insforgeClient.database
      .from('officers')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true);

    if (error) {
      const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
      const errorCode = (error as { code?: string }).code;
      if (
        errorCode === '42P01' ||
        errorCode === 'PGRST204' ||
        errorMessage.includes('does not exist') ||
        errorMessage.includes('relation') ||
        errorMessage.includes('not found') ||
        errorMessage.includes('schema cache')
      ) {
        console.warn('Officers table does not exist yet or query failed.');
        return null;
      }
      throw error;
    }

    if (!allOfficers || allOfficers.length === 0) {
      return null;
    }

    // Case-insensitive search in memory
    const searchName = name.toLowerCase().trim();

    // Try to find by name (case-insensitive)
    let officer = allOfficers.find((o: Officer) =>
      o.name?.toLowerCase().includes(searchName) ||
      o.name?.toLowerCase() === searchName
    );

    if (officer) return officer;

    // Try to find by role (case-insensitive)
    officer = allOfficers.find((o: Officer) =>
      o.role?.toLowerCase().includes(searchName) ||
      o.role?.toLowerCase() === searchName
    );

    if (officer) return officer;

    // Try to find by designation (case-insensitive)
    officer = allOfficers.find((o: Officer) =>
      o.designation?.toLowerCase().includes(searchName) ||
      o.designation?.toLowerCase() === searchName
    );

    return officer || null;
  } catch (error) {
    // If table doesn't exist (PostgreSQL error code 42P01), return null
    const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
    const errorCode = (error as { code?: string }).code;
    if (
      errorCode === '42P01' ||
      errorCode === 'PGRST204' ||
      errorMessage.includes('does not exist') ||
      errorMessage.includes('relation') ||
      errorMessage.includes('not found') ||
      errorMessage.includes('schema cache')
    ) {
      console.warn('Officers table does not exist yet.');
      return null;
    }
    console.error('Error finding officer:', error);
    return null; // Return null instead of throwing to prevent breaking task creation
  }
};

export const updateOfficer = async (id: string, updates: Partial<Officer>) => {
  const { data, error } = await insforgeClient.database
    .from('officers')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const deleteOfficer = async (id: string) => {
  const { error } = await insforgeClient.database
    .from('officers')
    .delete()
    .eq('id', id);

  if (error) throw error;
};

// Audit Logging
export const createAuditLog = async (log: Omit<AuditLog, 'id' | 'created_at'>) => {
  const userId = await ensureAuthenticated();

  try {
    const { data, error } = await insforgeClient.database
      .from('audit_logs')
      .insert([{ ...log, user_id: userId }])
      .select()
      .single();

    if (error) {
      console.error('Create audit log error:', error);
      // Don't throw - audit logging should not break main flow
      return null;
    }
    return data;
  } catch (error) {
    // If table doesn't exist (PostgreSQL error code 42P01), silently fail (audit logging shouldn't break main flow)
    const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
    const errorCode = (error as { code?: string }).code;
    if (
      errorCode === '42P01' ||
      errorMessage.includes('does not exist') ||
      errorMessage.includes('relation') ||
      errorMessage.includes('not found')
    ) {
      console.warn('Audit logs table does not exist yet. Audit logging disabled.');
      return null;
    }
    // For other errors, also don't throw (audit logging is non-critical)
    console.error('Audit log error:', error);
    return null;
  }
};

// Reminders CRUD
export const createReminder = async (reminder: Omit<ReminderRecord, 'id' | 'created_at'>) => {
  const userId = await ensureAuthenticated();

  try {
    const { data, error } = await insforgeClient.database
      .from('reminders')
      .insert([{ ...reminder, user_id: userId }])
      .select()
      .single();

    if (error) {
      console.error('Create reminder error:', error);
      // If table doesn't exist (PostgreSQL error code 42P01), silently fail (reminders are non-critical)
      const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
      const errorCode = (error as { code?: string }).code;
      if (
        errorCode === '42P01' ||
        errorMessage.includes('does not exist') ||
        errorMessage.includes('relation') ||
        errorMessage.includes('not found')
      ) {
        console.warn('Reminders table does not exist yet. Reminder scheduling disabled.');
        return null;
      }
      throw error;
    }
    return data;
  } catch (error) {
    // If table doesn't exist (PostgreSQL error code 42P01), silently fail (reminders are non-critical)
    const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
    const errorCode = (error as { code?: string }).code;
    if (
      errorCode === '42P01' ||
      errorMessage.includes('does not exist') ||
      errorMessage.includes('relation') ||
      errorMessage.includes('not found')
    ) {
      console.warn('Reminders table does not exist yet. Reminder scheduling disabled.');
      return null;
    }
    throw error;
  }
};

export const listReminders = async (entityType?: "task" | "meeting", entityId?: string) => {
  const userId = await ensureAuthenticated();

  let query = insforgeClient.database
    .from('reminders')
    .select('*')
    .eq('user_id', userId);

  if (entityType) {
    query = query.eq('entity_type', entityType);
  }

  if (entityId) {
    query = query.eq('entity_id', entityId);
  }

  const { data, error } = await query.order('scheduled_at', { ascending: true });

  if (error) {
    console.error('List reminders error:', error);
    throw error;
  }
  return data || [];
};

// Calendar conflict detection
export const checkMeetingConflicts = async (startsAt: string, endsAt?: string, excludeMeetingId?: string): Promise<Meeting[]> => {
  const userId = await ensureAuthenticated();

  let query = insforgeClient.database
    .from('meetings')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'scheduled')
    .or('status.eq.confirmed');

  // Check for time overlap
  if (endsAt) {
    query = query.or(`and(starts_at.lte.${endsAt},ends_at.gte.${startsAt})`);
  } else {
    // If no end time, check if new meeting starts within existing meeting window
    query = query.or(`and(starts_at.lte.${startsAt},ends_at.gte.${startsAt})`);
  }

  if (excludeMeetingId) {
    query = query.neq('id', excludeMeetingId);
  }

  const { data, error } = await query.order('starts_at', { ascending: true });

  if (error) {
    console.error('Check conflicts error:', error);
    return [];
  }

  return (data || []) as Meeting[];
};

// Documents CRUD
export const createDocument = async (doc: Omit<DocumentRecord, 'id' | 'created_at' | 'updated_at'>) => {
  const userId = await ensureAuthenticated();

  const { data, error } = await insforgeClient.database
    .from('documents')
    .insert([{ ...doc, user_id: userId }])
    .select()
    .single();

  if (error) {
    console.error('Create document error:', error);
    throw error;
  }
  return data;
};

export const listDocuments = async () => {
  const userId = await ensureAuthenticated();

  const { data, error } = await insforgeClient.database
    .from('documents')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('List documents error:', error);
    // If table doesn't exist (PostgreSQL error code 42P01), return empty array instead of throwing
    const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
    const errorCode = (error as { code?: string }).code;
    const statusCode = (error as { statusCode?: number }).statusCode;

    // PostgreSQL error code 42P01 = relation does not exist
    if (
      errorCode === '42P01' ||
      errorCode === 'PGRST116' ||
      statusCode === 404 ||
      errorMessage.includes('does not exist') ||
      errorMessage.includes('relation') ||
      errorMessage.includes('not found') ||
      errorMessage.includes('404')
    ) {
      console.warn('Documents table does not exist yet. Please create it using the SQL in create-core-tables.sql or via /dashboard/setup');
      return [];
    }
    throw error;
  }
  return data || [];
};

export const updateDocument = async (id: string, updates: Partial<DocumentRecord>) => {
  const { data, error } = await insforgeClient.database
    .from('documents')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
};

// Messages CRUD
export const createMessage = async (message: Omit<Message, 'id' | 'created_at'>) => {
  const userId = await ensureAuthenticated();

  const { data, error } = await insforgeClient.database
    .from('messages')
    .insert([{ ...message, user_id: userId }])
    .select()
    .single();

  if (error) {
    console.error('Create message error:', error);
    throw error;
  }
  return data;
};

export const listMessages = async (recipientId?: string) => {
  const userId = await ensureAuthenticated();

  let query = insforgeClient.database
    .from('messages')
    .select('*')
    .or(`user_id.eq.${userId},recipient_id.eq.${userId}`);

  if (recipientId) {
    query = query.or(`user_id.eq.${userId},recipient_id.eq.${recipientId}`);
  }

  const { data, error } = await query.order('created_at', { ascending: true });

  if (error) {
    console.error('List messages error:', error);
    throw error;
  }
  return data || [];
};

// Real-time subscriptions (using polling for now - can be enhanced with WebSockets)
export const subscribeToTable = (
  tableName: string,
  callback: (payload: { data: unknown[] }) => void,
  filter?: { column: string; value: string }
) => {
  let lastDataHash = '';
  let isPolling = true;
  let pollCount = 0;

  // Polling-based real-time updates
  const poll = async () => {
    if (!isPolling) return;

    try {
      // Verify authentication
      const { data: userData, error: authError } = await insforgeClient.auth.getCurrentUser();
      if (authError || !userData?.user?.id) {
        console.warn(`[${tableName}] Not authenticated for subscription, skipping poll ${pollCount}`);
        return;
      }

      // Build query
      let query = insforgeClient.database.from(tableName).select('*');

      if (filter) {
        query = query.eq(filter.column, filter.value);
      } else {
        query = query.eq('user_id', userData.user.id);
      }

      // Execute query
      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        console.error(`[${tableName}] Subscription error:`, error);
        // If table doesn't exist, just log warning and don't throw
        const errorMessage = typeof error === 'string' ? error : (error as { message?: string }).message || '';
        const errorCode = (error as { code?: string }).code;
        const statusCode = (error as { statusCode?: number }).statusCode;

        if (
          errorCode === '42P01' ||
          errorCode === 'PGRST116' ||
          statusCode === 404 ||
          errorMessage.includes('does not exist') ||
          errorMessage.includes('relation') ||
          errorMessage.includes('not found') ||
          errorMessage.includes('404')
        ) {
          console.warn(`[${tableName}] Table does not exist yet. Please create it using the SQL in create-core-tables.sql or via /dashboard/setup`);
        }
        return;
      }

      // Normalize data array to ensure consistent ordering for hash comparison
      const normalizedData = (data || []).map((item: unknown) => {
        // Sort object keys for consistent JSON stringification
        if (typeof item === 'object' && item !== null) {
          return Object.keys(item).sort().reduce((acc, key) => {
            acc[key] = (item as Record<string, unknown>)[key];
            return acc;
          }, {} as Record<string, unknown>);
        }
        return item;
      });

      // Create a hash of the data to detect changes
      const dataHash = JSON.stringify(normalizedData);

      // Only call callback if data changed
      if (dataHash !== lastDataHash) {
        pollCount++;
        console.log(`[${tableName}] Data changed (poll #${pollCount}), updating...`);
        lastDataHash = dataHash;
        callback({ data: data || [] });
      }
    } catch (error) {
      console.error(`[${tableName}] Subscription error:`, error);
    }
  };

  // Initial poll with small delay to ensure auth is ready
  setTimeout(() => {
    poll();
  }, 500);

  // Set up interval - use a conservative 20s for free tier stability
  const interval = setInterval(poll, 20000); // Poll every 20 seconds

  return () => {
    console.log(`[${tableName}] Unsubscribing from real-time updates`);
    isPolling = false;
    clearInterval(interval);
  };
};
