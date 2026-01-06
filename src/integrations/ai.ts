import { insforgeClient } from './insforge';
import type { ExtractedEntity, ParsedAction } from './insforge';

export type AnalysisResult = {
  documentType?: "circular" | "order" | "report" | "memo" | "letter" | "other";
  summary: string;
  suggestedActions: string[];
  priority?: "low" | "medium" | "high";
  routeTo?: string;
  // Enhanced per specification
  entities?: ExtractedEntity[];
  actions?: ParsedAction[];
  routing_suggestions?: string[];
  confidence_score?: number; // 0-1
  language?: "en" | "te" | "mixed";
  // Document Intelligence specific fields
  senderName?: string; // Extracted sender/author name
  topic?: string; // Main topic/subject of the document
  purpose?: string; // Purpose of the document (e.g., "Request for funds", "Approval needed")
};

export type ScheduleSuggestion = {
  title: string;
  startsAt: string; // ISO
  attendees?: string[];
};

// Get Groq API key from environment variable
const getGroqApiKey = (): string | null => {
  return import.meta.env.VITE_GROQ_API_KEY || null;
};

// Call Groq API directly
async function callGroqAPI(messages: Array<{ role: string; content: string }>, maxTokens: number = 800): Promise<string> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    throw new Error('Groq API key not configured');
  }

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.1-70b-versatile', // Using Groq's fast model
      messages: messages,
      temperature: 0.7,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' }, // Request JSON response
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Groq API error: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || '{}';
}

// Document analysis using Groq API (if configured) or Insforge AI
// Enhanced per specification with entity extraction and structured actions
export async function analyzeDocument(text: string): Promise<AnalysisResult> {
  try {
    // Language detection (basic)
    const hasTelugu = /[\u0C00-\u0C7F]/.test(text);
    const hasEnglish = /[a-zA-Z]/.test(text);
    const language: "en" | "te" | "mixed" = hasTelugu && hasEnglish ? "mixed" : 
                                            hasTelugu ? "te" : "en";

    const systemPrompt = `You are an AI Document Intelligence assistant for government officers. Your job is to:
1. Analyze received documents (letters, reports, forms, emails)
2. Extract key details: sender name, date, topic, and purpose
3. Suggest actions based on document content (e.g., "Forward to Finance Department", "Schedule a meeting", "Approve request")
4. Tag and route documents to appropriate departments

First, identify the document type: "circular", "order", "report", "memo", "letter", or "other".
Then extract all relevant information.

Respond in JSON format with:
- documentType: "circular" | "order" | "report" | "memo" | "letter" | "other"
- senderName: Name of the sender/author (if mentioned in document)
- topic: Main topic/subject of the document (e.g., "Fund request for hospital construction")
- purpose: Purpose of the document (e.g., "Request for funds", "Approval needed", "Information sharing")
- summary: Brief summary (max 200 chars) describing what the document is about
- suggestedActions: Array of specific action strings like:
  * "Forward to [Department Name] Department"
  * "Schedule a meeting"
  * "Approve request"
  * "Review and respond"
  * "Assign to [Officer Name]"
- priority: "low" | "medium" | "high"
- routeTo: Department name (primary routing target based on content)
- entities: Array of {type: "DEPARTMENT"|"DATE"|"PERSON"|"LOCATION"|"ACTION"|"DEADLINE", text: string, normalized?: string}
- actions: Array of {action: string, target?: string, assignee?: string, due_date?: string, priority?: "low"|"medium"|"high"}
- routing_suggestions: Array of department names (all possible routing targets, e.g., ["Finance", "Health"])
- confidence_score: Number 0-1`;

    // Ensure we have actual content to analyze
    const contentToAnalyze = text.trim();
    if (!contentToAnalyze || contentToAnalyze.length < 10) {
      throw new Error('Document content is too short or empty. Please ensure the document contains readable text.');
    }
    
    // Remove any placeholder text that might have been included
    const cleanedText = contentToAnalyze
      .replace(/Please provide the content of the document that you would like analyzed\.?/gi, '')
      .replace(/Note: Could not extract text content from this document\.?/gi, '')
      .trim();
    
    if (cleanedText.length < 10) {
      throw new Error('Document content is too short or empty after cleaning. Please ensure the document contains readable text.');
    }
    
    const userPrompt = `Analyze this document and extract:
1. Sender name/author (if mentioned)
2. Date (if mentioned)
3. Topic (main subject)
4. Purpose (why was this document sent)
5. Key entities (departments, people, locations, dates, deadlines)
6. Suggested actions (what should be done with this document)
7. Routing suggestions (which departments should receive this)

Document content:\n\n${cleanedText.slice(0, 2000)}`;

    let content: string;

    // Try Groq API first if key is available
    const groqApiKey = getGroqApiKey();
    if (groqApiKey) {
      try {
        console.log('Using Groq API for document analysis');
        content = await callGroqAPI([
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ], 800);
      } catch (groqError) {
        console.warn('Groq API failed, falling back to Insforge AI:', groqError);
        // Fall back to Insforge AI
        const completion = await insforgeClient.ai.chat.completions.create({
          model: 'openai/gpt-4o',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.7,
          maxTokens: 800
        });
        content = completion.choices[0].message.content || '{}';
      }
    } else {
      // Use Insforge AI
      console.log('Using Insforge AI for document analysis');
      const completion = await insforgeClient.ai.chat.completions.create({
        model: 'openai/gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        maxTokens: 800
      });
      content = completion.choices[0].message.content || '{}';
    }

    try {
      const parsed = JSON.parse(content);
      
      // Calculate confidence score based on extracted data
      let confidence_score = 0.5; // Base
      if (parsed.entities && parsed.entities.length > 0) confidence_score += 0.2;
      if (parsed.actions && parsed.actions.length > 0) confidence_score += 0.2;
      if (parsed.routing_suggestions && parsed.routing_suggestions.length > 0) confidence_score += 0.1;
      confidence_score = Math.min(1.0, confidence_score);

      return {
        documentType: parsed.documentType || "other",
        senderName: parsed.senderName,
        topic: parsed.topic,
        purpose: parsed.purpose,
        summary: parsed.summary || text.slice(0, 160) + (text.length > 160 ? "…" : ""),
        suggestedActions: parsed.suggestedActions || ["Review document", "Schedule follow-up"],
        priority: parsed.priority || "medium",
        routeTo: parsed.routeTo || "General",
        entities: parsed.entities || [],
        actions: parsed.actions || [],
        routing_suggestions: parsed.routing_suggestions || [],
        confidence_score,
        language,
      };
    } catch {
      // If JSON parsing fails, return structured response with basic extraction
      const basicEntities: ExtractedEntity[] = [];
      const basicActions: ParsedAction[] = [];
      
      // Basic entity extraction (dates)
      const datePatterns = [
        /\b(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})\b/g,
        /\b(tomorrow|today|next week|next month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,
        /\b(by|before|on|after)\s+(\d{1,2}[\/-]\d{1,2})\b/gi,
      ];
      
      datePatterns.forEach(pattern => {
        const matches = text.match(pattern);
        if (matches) {
          matches.forEach(match => {
            basicEntities.push({ type: 'DATE', text: match });
          });
        }
      });
      
      // Basic action extraction
      const actionKeywords = ['submit', 'prepare', 'review', 'inspect', 'attend', 'call'];
      actionKeywords.forEach(keyword => {
        if (text.toLowerCase().includes(keyword)) {
          basicActions.push({
            action: keyword,
            priority: 'medium',
          });
        }
      });

      return {
        documentType: "other",
        senderName: undefined,
        topic: undefined,
        purpose: undefined,
        summary: content.slice(0, 160) + (content.length > 160 ? "…" : ""),
        suggestedActions: ["Schedule follow-up meeting", "Notify concerned department"],
        priority: "high",
        routeTo: "Planning",
        entities: basicEntities,
        actions: basicActions,
        routing_suggestions: ["Planning", "General"],
        confidence_score: 0.6,
        language,
      };
    }
  } catch (error) {
    console.error('AI analysis error:', error);
    // Fallback response with basic extraction
    const language: "en" | "te" | "mixed" = /[\u0C00-\u0C7F]/.test(text) ? "te" : "en";
    return {
      documentType: "other",
      senderName: undefined,
      topic: undefined,
      purpose: undefined,
      summary: text.slice(0, 160) + (text.length > 160 ? "…" : ""),
      suggestedActions: ["Schedule follow-up meeting", "Notify concerned department"],
      priority: "high",
      routeTo: "Planning",
      entities: [],
      actions: [],
      routing_suggestions: ["Planning"],
      confidence_score: 0.5,
      language,
    };
  }
}

// AI-powered schedule suggestion
export async function suggestSchedule(context: {
  title: string;
  attendees?: string[];
  preferredWindow?: { from: string; to: string };
}): Promise<ScheduleSuggestion> {
  try {
    const completion = await insforgeClient.ai.chat.completions.create({
      model: 'openai/gpt-4o',
      messages: [
        {
          role: 'system',
          content: 'You are an AI scheduling assistant for government officers. Suggest optimal meeting times based on context. Respond in JSON format with: title, startsAt (ISO timestamp), and attendees (array).'
        },
        {
          role: 'user',
          content: `Suggest a meeting time for: "${context.title}". ${context.attendees ? `Attendees: ${context.attendees.join(', ')}.` : ''} ${context.preferredWindow ? `Preferred window: ${context.preferredWindow.from} to ${context.preferredWindow.to}` : 'Schedule in the next 2-3 business days during working hours (9 AM - 5 PM).'}`
        }
      ],
      temperature: 0.7,
      maxTokens: 300
    });

    const content = completion.choices[0].message.content || '{}';
    try {
      const parsed = JSON.parse(content);
      return {
        title: parsed.title || context.title,
        startsAt: parsed.startsAt || new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        attendees: parsed.attendees || context.attendees || []
      };
    } catch {
      // Fallback: schedule 2 hours from now
      const baseStart = context.preferredWindow?.from || new Date().toISOString();
      const start = new Date(baseStart);
      start.setHours(start.getHours() + 2);
      return { 
        title: context.title, 
        startsAt: start.toISOString(), 
        attendees: context.attendees || [] 
      };
    }
  } catch (error) {
    console.error('AI schedule suggestion error:', error);
    // Fallback
    const baseStart = context.preferredWindow?.from || new Date().toISOString();
    const start = new Date(baseStart);
    start.setHours(start.getHours() + 2);
    return { 
      title: context.title, 
      startsAt: start.toISOString(), 
      attendees: context.attendees || [] 
    };
  }
}


