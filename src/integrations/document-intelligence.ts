import { insforgeClient } from './insforge';
import { analyzeDocument, type AnalysisResult } from './ai';
import { createTask, listOfficers, type Task, type ParsedAction } from './insforge';
import { createTaskWithAutomation } from './task-automation';
import type { DocumentRecord } from './insforge';

// Dynamic import for mammoth (Word document extraction)
let mammothLib: any = null;

// Dynamic imports for PDF.js and Tesseract.js (loaded on demand)
let pdfjsLib: any = null;
let Tesseract: any = null;

/**
 * Load PDF.js library dynamically
 */
async function loadPDFJS() {
  if (pdfjsLib) return pdfjsLib;
  
  try {
    // Import pdfjs-dist
    const pdfjs = await import('pdfjs-dist');
    pdfjsLib = pdfjs;
    
    // Set worker source (required for pdf.js)
    // Use CDN for worker (most reliable in browser)
    if (typeof window !== 'undefined') {
      // Get version from pdfjs
      const version = pdfjs.version || '4.0.379';
      pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/pdf.worker.min.js`;
    }
    
    return pdfjsLib;
  } catch (error) {
    console.error('Error loading PDF.js:', error);
    throw new Error('Failed to load PDF.js library');
  }
}

/**
 * Load Tesseract.js library dynamically
 */
async function loadTesseract() {
  if (Tesseract) return Tesseract;
  
  try {
    const tesseract = await import('tesseract.js');
    Tesseract = tesseract;
    return Tesseract;
  } catch (error) {
    console.error('Error loading Tesseract.js:', error);
    throw new Error('Failed to load Tesseract.js library');
  }
}

/**
 * Extract text from PDF file using pdf.js
 * Handles both text-based PDFs and scanned PDFs (with OCR)
 */
export async function extractTextFromPDF(file: File): Promise<string> {
  return new Promise(async (resolve, reject) => {
    try {
      const reader = new FileReader();
      
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const pdfjs = await loadPDFJS();
          
          // Load PDF document
          const loadingTask = pdfjs.getDocument({ 
            data: arrayBuffer,
            useSystemFonts: true,
          });
          const pdf = await loadingTask.promise;
          
          let fullText = '';
          const numPages = pdf.numPages;
          
          // Extract text from each page
          for (let pageNum = 1; pageNum <= numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            
            // Try to extract text directly (for text-based PDFs)
            try {
              const textContent = await page.getTextContent();
              const pageText = textContent.items
                .map((item: any) => item.str)
                .join(' ')
                .trim();
              
              if (pageText.length > 10) {
                // Text-based PDF - use extracted text (minimum 10 chars to be considered valid)
                fullText += `\n--- Page ${pageNum} ---\n${pageText}\n`;
              } else {
                // Scanned PDF or low text content - need OCR
                console.log(`Page ${pageNum} appears to be scanned or has minimal text, using OCR...`);
                const ocrText = await performOCROnPDFPage(page, pageNum);
                if (ocrText && ocrText.length > 0 && !ocrText.includes('[OCR failed')) {
                  fullText += `\n--- Page ${pageNum} (OCR) ---\n${ocrText}\n`;
                } else if (pageText.length > 0) {
                  // Fallback to extracted text if OCR fails
                  fullText += `\n--- Page ${pageNum} ---\n${pageText}\n`;
                }
              }
            } catch (textError) {
              // If text extraction fails, try OCR
              console.log(`Text extraction failed for page ${pageNum}, using OCR...`);
              try {
                const ocrText = await performOCROnPDFPage(page, pageNum);
                if (ocrText && ocrText.length > 0 && !ocrText.includes('[OCR failed')) {
                  fullText += `\n--- Page ${pageNum} (OCR) ---\n${ocrText}\n`;
                } else {
                  fullText += `\n--- Page ${pageNum} ---\n[Could not extract text from this page]\n`;
                }
              } catch (ocrError) {
                console.error(`Both text extraction and OCR failed for page ${pageNum}:`, ocrError);
                fullText += `\n--- Page ${pageNum} ---\n[Could not extract text from this page]\n`;
              }
            }
          }
          
          if (fullText.trim().length === 0) {
            fullText = `[PDF: ${file.name}]\n[Note: Could not extract text from this PDF. It may be image-based and require OCR processing.]`;
          }
          
          resolve(fullText.trim());
        } catch (error) {
          console.error('Error extracting text from PDF:', error);
          reject(error);
        }
      };
      
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Perform OCR on a PDF page using Tesseract.js
 */
async function performOCROnPDFPage(page: any, pageNum: number): Promise<string> {
  try {
    const tesseract = await loadTesseract();
    
    // Render PDF page to canvas
    const viewport = page.getViewport({ scale: 2.0 }); // Higher scale for better OCR accuracy
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    if (!context) {
      throw new Error('Could not get canvas context');
    }
    
    canvas.height = viewport.height;
    canvas.width = viewport.width;
    
    // Render PDF page to canvas
    await page.render({
      canvasContext: context,
      viewport: viewport,
    }).promise;
    
    // Convert canvas to image data
    const imageData = canvas.toDataURL('image/png');
    
    // Perform OCR using Tesseract.js
    // Support both English and Telugu languages
    const { data: { text } } = await tesseract.recognize(imageData, 'eng+tel', {
      logger: (m: any) => {
        // Optional: log OCR progress
        if (m.status === 'recognizing text') {
          console.log(`OCR Progress (Page ${pageNum}): ${Math.round(m.progress * 100)}%`);
        }
      },
    });
    
    return text.trim();
  } catch (error) {
    console.error(`Error performing OCR on page ${pageNum}:`, error);
    return `[OCR failed for page ${pageNum}]`;
  }
}

/**
 * Extract text from text files
 */
export async function extractTextFromTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const text = e.target?.result as string;
      resolve(text);
    };
    
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

/**
 * Load mammoth library dynamically for Word document extraction
 */
async function loadMammoth() {
  if (mammothLib) return mammothLib;
  
  try {
    const mammoth = await import('mammoth');
    mammothLib = mammoth;
    return mammothLib;
  } catch (error) {
    console.error('Error loading mammoth library:', error);
    throw new Error('Failed to load mammoth library for Word document extraction');
  }
}

/**
 * Extract text from Word document (.docx) using mammoth
 */
export async function extractTextFromWordDocument(file: File): Promise<string> {
  try {
    const mammoth = await loadMammoth();
    
    // Read file as ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    
    // Extract text from Word document
    const result = await mammoth.extractRawText({ arrayBuffer });
    
    if (result.value) {
      return result.value.trim();
    } else {
      throw new Error('No text extracted from Word document');
    }
  } catch (error) {
    console.error('Error extracting text from Word document:', error);
    // Fallback: return error message
    throw new Error(`Failed to extract text from Word document: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Extract text from document file (supports PDF, TXT, DOCX)
 * For older .doc files, extraction is limited
 */
export async function extractDocumentText(file: File): Promise<string> {
  const fileType = file.type.toLowerCase();
  const fileName = file.name.toLowerCase();
  
  if (fileType.includes('pdf') || fileName.endsWith('.pdf')) {
    return await extractTextFromPDF(file);
  } else if (fileType.includes('text/plain') || fileName.endsWith('.txt')) {
    return await extractTextFromTextFile(file);
  } else if (fileName.endsWith('.docx') || (fileType.includes('word') && fileType.includes('document'))) {
    // For Word documents (.docx), use mammoth
    try {
      const extractedText = await extractTextFromWordDocument(file);
      // Validate that we got actual text, not just an error message
      if (extractedText && extractedText.length > 10 && !extractedText.includes('[Error:') && !extractedText.includes('[Note:')) {
        return extractedText;
      } else {
        throw new Error('Extracted text is too short or contains error markers');
      }
    } catch (error) {
      console.error('Word document extraction failed:', error);
      // Re-throw the error so it can be handled upstream
      throw new Error(`Failed to extract text from Word document (${file.name}): ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  } else if (fileName.endsWith('.doc')) {
    // Older .doc format - not easily extractable in browser
    return `[Word Document (.doc): ${file.name}]\n[Note: Older .doc format is not supported. Please convert to .docx format for text extraction.]\nFile size: ${file.size} bytes`;
  } else {
    // For other types, return basic info
    return `[Document: ${file.name}]\nType: ${file.type}\nSize: ${file.size} bytes\n[Note: Text extraction not supported for this file type]`;
  }
}

/**
 * Generate smart tags based on document content and analysis
 */
export function generateSmartTags(analysis: AnalysisResult, documentName: string): string[] {
  const tags: string[] = [];
  
  // Priority-based tags
  if (analysis.priority === 'high') {
    tags.push('#Urgent');
  } else if (analysis.priority === 'low') {
    tags.push('#Routine');
  }
  
  // Department-based tags
  if (analysis.routeTo) {
    const deptTag = `#${analysis.routeTo.replace(/\s+/g, '')}`;
    tags.push(deptTag);
  }
  
  // Action-based tags
  if (analysis.suggestedActions) {
    analysis.suggestedActions.forEach(action => {
      const actionLower = action.toLowerCase();
      if (actionLower.includes('disaster') || actionLower.includes('flood') || actionLower.includes('relief')) {
        tags.push('#DisasterRelief');
      }
      if (actionLower.includes('budget') || actionLower.includes('fund')) {
        tags.push('#Budget');
      }
      if (actionLower.includes('health') || actionLower.includes('medical')) {
        tags.push('#Health');
      }
      if (actionLower.includes('education')) {
        tags.push('#Education');
      }
      if (actionLower.includes('circular')) {
        tags.push('#Circular');
      }
      if (actionLower.includes('order')) {
        tags.push('#Order');
      }
      if (actionLower.includes('report')) {
        tags.push('#Report');
      }
      if (actionLower.includes('memo')) {
        tags.push('#Memo');
      }
    });
  }
  
  // Entity-based tags
  if (analysis.entities) {
    analysis.entities.forEach(entity => {
      if (entity.type === 'DEPARTMENT') {
        const deptTag = `#${entity.text.replace(/\s+/g, '')}`;
        if (!tags.includes(deptTag)) {
          tags.push(deptTag);
        }
      }
      if (entity.type === 'DEADLINE' || entity.type === 'DATE') {
        tags.push('#TimeSensitive');
      }
    });
  }
  
  // Year-based tags
  const yearMatch = documentName.match(/\b(20\d{2})\b/);
  if (yearMatch) {
    tags.push(`#${yearMatch[1]}`);
  }
  
  // Remove duplicates
  return [...new Set(tags)];
}

/**
 * Automatically create tasks from parsed actions in document analysis
 */
export async function createTasksFromDocument(
  document: DocumentRecord,
  analysis: AnalysisResult
): Promise<Task[]> {
  const createdTasks: Task[] = [];
  
  if (!analysis.actions || analysis.actions.length === 0) {
    return createdTasks;
  }
  
  for (const action of analysis.actions) {
    try {
      const taskData: Omit<Task, 'id' | 'created_at' | 'updated_at'> = {
        source: 'document',
        source_metadata: {
          document_id: document.id,
          document_name: document.name,
          action_index: analysis.actions.indexOf(action),
        },
        raw_text: `${action.action}${action.target ? `: ${action.target}` : ''}`,
        content: `[From Document: ${document.name}] ${action.action}${action.target ? `: ${action.target}` : ''}`,
        status: 'open',
        lifecycle_status: 'parsed',
        priority: action.priority || analysis.priority || 'medium',
        assigned_to: action.assignee,
        due_at: action.due_date,
        parsed_actions: [action],
        confidence_score: analysis.confidence_score,
        language: analysis.language,
        suggested_by: 'document_intelligence_v1',
      };
      
      const task = await createTaskWithAutomation(taskData, {
        sendWhatsApp: true,
        scheduleReminders: true,
      });
      
      createdTasks.push(task);
    } catch (error) {
      console.error('Error creating task from document action:', error);
      // Continue with other actions
    }
  }
  
  return createdTasks;
}

/**
 * Automatically route document to department/officer based on analysis
 */
export async function routeDocumentAutomatically(
  documentId: string,
  analysis: AnalysisResult
): Promise<{ success: boolean; routedTo?: string; officerId?: string; error?: string }> {
  try {
    if (!analysis.routeTo && (!analysis.routing_suggestions || analysis.routing_suggestions.length === 0)) {
      return { success: false, error: 'No routing information available' };
    }
    
    const targetDepartment = analysis.routeTo || analysis.routing_suggestions?.[0];
    if (!targetDepartment) {
      return { success: false, error: 'No department specified for routing' };
    }
    
    // Find officers in the target department
    const officers = await listOfficers();
    const departmentOfficers = officers.filter(o => 
      o.department?.toLowerCase().includes(targetDepartment.toLowerCase()) ||
      targetDepartment.toLowerCase().includes(o.department?.toLowerCase() || '')
    );
    
    // Update document with routing information
    await insforgeClient.database
      .from('documents')
      .update({
        routed_to: targetDepartment,
        status: 'routed',
      })
      .eq('id', documentId);
    
    // If officer found, assign to them
    if (departmentOfficers.length > 0) {
      const assignedOfficer = departmentOfficers[0];
      return {
        success: true,
        routedTo: targetDepartment,
        officerId: assignedOfficer.id,
      };
    }
    
    return {
      success: true,
      routedTo: targetDepartment,
    };
  } catch (error) {
    console.error('Error routing document:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to route document',
    };
  }
}

/**
 * Create reminders based on extracted deadlines
 */
export async function createRemindersFromDeadlines(
  document: DocumentRecord,
  analysis: AnalysisResult
): Promise<void> {
  try {
    if (!analysis.entities) return;
    
    const deadlineEntities = analysis.entities.filter(e => 
      e.type === 'DEADLINE' || e.type === 'DATE'
    );
    
    for (const deadline of deadlineEntities) {
      try {
        // Parse deadline date
        const deadlineDate = new Date(deadline.text);
        if (isNaN(deadlineDate.getTime())) continue;
        
        // Create reminder 1 day before deadline
        const reminderDate = new Date(deadlineDate);
        reminderDate.setDate(reminderDate.getDate() - 1);
        
        // Only create reminder if it's in the future
        if (reminderDate > new Date()) {
          await insforgeClient.database
            .from('reminders')
            .insert({
              user_id: document.user_id,
              entity_type: 'document',
              entity_id: document.id,
              method: 'push',
              offset_minutes: Math.round((reminderDate.getTime() - new Date().getTime()) / (1000 * 60)),
              status: 'pending',
            });
        }
      } catch (error) {
        console.error('Error creating reminder from deadline:', error);
        // Continue with other deadlines
      }
    }
  } catch (error) {
    console.error('Error creating reminders from deadlines:', error);
  }
}

/**
 * Enhanced document analysis with full Document Intelligence features
 */
export async function processDocumentIntelligence(
  document: DocumentRecord,
  file?: File
): Promise<{
  analysis: AnalysisResult;
  tasksCreated: Task[];
  routed: boolean;
  tags: string[];
}> {
  // Step 1: Extract text from document
  let extractedText = document.extracted_text || '';
  
  // If no extracted text and no file provided, try to download from storage
  if (!extractedText && !file && document.storage_key) {
    try {
      console.log('Downloading document from storage for text extraction...');
      const { data, error } = await insforgeClient.storage
        .from('documents')
        .download(document.storage_key);
      
      if (error) {
        console.error('Error downloading document:', error);
      } else if (data) {
        // Convert blob to File object
        const blob = new Blob([data], { type: document.file_type || 'application/octet-stream' });
        const downloadedFile = new File([blob], document.name, { type: document.file_type || 'application/octet-stream' });
        
        // Extract text from downloaded file
        extractedText = await extractDocumentText(downloadedFile);
        
        // Save extracted text to document
        await insforgeClient.database
          .from('documents')
          .update({ extracted_text: extractedText })
          .eq('id', document.id);
      }
    } catch (error) {
      console.error('Error downloading and extracting text from document:', error);
    }
  }
  
  // If still no extracted text, try extracting from provided file
  if (!extractedText && file) {
    try {
      extractedText = await extractDocumentText(file);
      
      // Validate extracted text - ensure it's not just an error message
      if (extractedText && extractedText.length > 10 && 
          !extractedText.includes('[Error:') && 
          !extractedText.includes('[Note:') &&
          !extractedText.includes('Full Word document text extraction requires')) {
        // Save extracted text to document
        await insforgeClient.database
          .from('documents')
          .update({ extracted_text: extractedText })
          .eq('id', document.id);
      } else {
        // If extraction returned an error message, treat it as failed
        extractedText = '';
        throw new Error('Text extraction returned invalid content');
      }
    } catch (error) {
      console.error('Error extracting text from provided file:', error);
      extractedText = ''; // Reset to empty so we can try download
    }
  }
  
  // Final fallback: if still no text, throw an error instead of using placeholder
  if (!extractedText || extractedText.trim().length === 0 || 
      extractedText.includes('[Error:') || 
      extractedText.includes('[Note:') ||
      extractedText.includes('Full Word document text extraction requires')) {
    const errorMsg = `Could not extract text from document "${document.name}". ` +
      `Please ensure the document is in a supported format (PDF, TXT, DOCX) and contains readable text. ` +
      `For Word documents, please use .docx format (not older .doc format).`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }
  
  // Step 2: Analyze document with AI
  const analysis = await analyzeDocument(extractedText);
  
  // Step 3: Generate smart tags
  const tags = generateSmartTags(analysis, document.name);
  
  // Step 4: Update document with analysis and tags
  await insforgeClient.database
    .from('documents')
    .update({
      analysis: analysis,
      routed_to: analysis.routeTo,
      tags: tags,
      entities: analysis.entities,
      actions: analysis.actions,
      routing_suggestions: analysis.routing_suggestions,
      confidence_score: analysis.confidence_score,
      language: analysis.language,
      extracted_text: extractedText,
      status: 'analyzed',
    })
    .eq('id', document.id);
  
  // Step 5: Create tasks from parsed actions
  const tasksCreated = await createTasksFromDocument(document, analysis);
  
  // Step 6: Automatically route document
  const routingResult = await routeDocumentAutomatically(document.id!, analysis);
  
  // Step 7: Create reminders from deadlines
  await createRemindersFromDeadlines(document, analysis);
  
  return {
    analysis,
    tasksCreated,
    routed: routingResult.success,
    tags,
  };
}

