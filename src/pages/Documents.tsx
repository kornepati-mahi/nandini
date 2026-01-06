import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { createDocument, listDocuments, updateDocument, subscribeToTable, DocumentRecord } from "@/integrations/insforge";
import { analyzeDocument } from "@/integrations/ai";
import { insforgeClient } from "@/integrations/insforge";
import { processDocumentIntelligence } from "@/integrations/document-intelligence";
import { useToast } from "@/hooks/use-toast";
import { FileText, Upload, Sparkles, FolderOpen, AlertCircle, Save, CheckCircle2 } from "lucide-react";

const Documents = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState<string | null>(null);
  const [analyzingProgress, setAnalyzingProgress] = useState<{ [key: string]: string }>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  const refresh = async () => {
    try {
      const data = await listDocuments();
      setDocuments(data);
      // Only mark as saved if they were explicitly saved before (preserve saved state)
      // Newly analyzed documents will show "Save Analysis" button
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('documents.failedToLoad');
      console.error('Error loading documents:', error);
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    // Check authentication first
    const checkAuth = async () => {
      try {
        const { data, error } = await insforgeClient.auth.getCurrentUser();
        if (error || !data?.user) {
          setIsAuthenticated(false);
          toast({
            title: t('documents.authenticationRequired'),
            description: t('documents.pleaseSignIn'),
            variant: "destructive",
          });
          navigate("/auth", { replace: true });
          return;
        }
        setIsAuthenticated(true);
        await refresh();
      } catch (error) {
        console.error('Auth check error:', error);
        setIsAuthenticated(false);
        navigate("/auth", { replace: true });
      }
    };

    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Subscribe to real-time updates (only if authenticated)
    if (!isAuthenticated) return;

    const unsubscribe = subscribeToTable('documents', (payload) => {
      if (payload.data) {
        console.log('[Documents] Documents updated:', payload.data.length);
        const updatedDocs = payload.data as DocumentRecord[];
        setDocuments(updatedDocs);
        // Preserve saved state - don't auto-mark as saved
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [isAuthenticated]);

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    setUploading(true);
    try {
      // Verify authentication before upload
      const { data: userData, error: authError } = await insforgeClient.auth.getCurrentUser();
      if (authError || !userData?.user?.id) {
        toast({
          title: t('documents.authenticationError'),
          description: t('documents.pleaseSignInUpload'),
          variant: "destructive",
        });
        setUploading(false);
        setIsAuthenticated(false);
        navigate("/auth", { replace: true });
        return;
      }

      // Upload to storage
      const fileName = `${Date.now()}-${file.name}`;
      const { data: uploadData, error: uploadError } = await insforgeClient.storage
        .from('documents')
        .upload(fileName, file);

      if (uploadError) {
        console.error('Storage upload error:', uploadError);
        // Check for authentication errors
        if (uploadError.message?.includes('token') || 
            uploadError.message?.includes('auth') || 
            uploadError.message?.includes('credentials') ||
            uploadError.message?.includes('AUTH_INVALID_CREDENTIALS') ||
            uploadError.statusCode === 401) {
          toast({
            title: t('documents.authenticationError'),
            description: t('documents.sessionExpired'),
            variant: "destructive",
          });
          setUploading(false);
          setIsAuthenticated(false);
          navigate("/auth", { replace: true });
          return;
        }
        throw uploadError;
      }

      // Create document record
      const doc = await createDocument({
        name: file.name,
        storage_url: uploadData.url,
        storage_key: uploadData.key,
        file_type: file.type,
        file_size: file.size,
        status: 'uploaded',
      });

      toast({
        title: t('common.success'),
        description: t('documents.documentUploaded'),
      });

      await refresh();

      // Auto-analyze if it's a text-based file (pass file for text extraction)
      if (file.type.includes('text') || file.type.includes('pdf') || file.name.endsWith('.pdf')) {
        // Small delay to show the uploaded state
        setTimeout(() => {
          handleAnalyze(doc.id!, file);
        }, 500);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('documents.failedToUpload');
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (docId: string, file?: File) => {
    const doc = documents.find(d => d.id === docId);
    if (!doc) {
      // Refresh to get latest document
      await refresh();
      const refreshedDoc = (await listDocuments()).find(d => d.id === docId);
      if (!refreshedDoc) return;
    }

    setAnalyzing(docId);
    try {
      // Update status to analyzing
      await updateDocument(docId, { status: 'analyzing' });
      await refresh();

      const currentDoc = documents.find(d => d.id === docId) || (await listDocuments()).find(d => d.id === docId);
      if (!currentDoc) return;

      // Use Document Intelligence to process the document
      // Set progress message for OCR
      setAnalyzingProgress({ [docId]: t('documents.extractingText') });
      
      const result = await processDocumentIntelligence(currentDoc, file);

      // Clear progress
      setAnalyzingProgress({});

      // Show success message with details
      const tasksCount = result.tasksCreated.length;
      const tagsCount = result.tags.length;
      
      toast({
        title: t('documents.analysisComplete'),
        description: t('documents.analysisCompleteWithDetails', {
          tasks: tasksCount,
          tags: tagsCount,
          routed: result.routed ? t('common.yes') : t('common.no'),
        }),
      });

      await refresh();
      
      // Don't auto-mark as saved - let user click Save button
      // The analysis is already in the database, but we want explicit user confirmation
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('documents.failedToAnalyze');
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
      await updateDocument(docId, { status: 'uploaded' });
      await refresh();
    } finally {
      setAnalyzing(null);
    }
  };

  const handleSaveAnalysis = async (docId: string) => {
    setSaving(docId);
    try {
      // The analysis is already saved, but we'll mark it as explicitly saved
      await updateDocument(docId, { status: 'analyzed' });
      
      setSaved(prev => new Set(prev).add(docId));
      
      toast({
        title: t('common.success'),
        description: t('documents.analysisSaved'),
      });

      await refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('documents.failedToSave');
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setSaving(null);
    }
  };

  // Show loading state while checking authentication
  if (isAuthenticated === null) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground animate-pulse" />
            <p className="text-muted-foreground">{t('documents.checkingAuth')}</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Don't render if not authenticated (will redirect)
  if (!isAuthenticated) {
    return null;
  }

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">{t('documents.title')}</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            {t('documents.subtitle')}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              {t('documents.uploadDocument')}
            </CardTitle>
            <CardDescription>{t('documents.uploadDocumentDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
              <label className="flex-1">
                <Input
                  id="document-upload"
                  name="document-upload"
                  type="file"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                  disabled={uploading}
                  accept=".pdf,.doc,.docx,.txt,.xls,.xlsx"
                  className="w-full cursor-pointer"
                />
              </label>
              {uploading && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Upload className="h-4 w-4 animate-pulse" />
                  <span>{t('documents.uploading')}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5" />
              {t('documents.documents')}
            </CardTitle>
            <CardDescription>{t('documents.documentsDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {documents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>{t('documents.noDocuments')}</p>
                </div>
              ) : (
                documents.map((doc) => {
                  // Parse analysis if it's a string (JSON)
                  let analysis: { summary?: string; suggestedActions?: string[]; priority?: string } | null = null;
                  if (doc.analysis) {
                    if (typeof doc.analysis === 'string') {
                      try {
                        // Try to parse JSON string
                        const parsed = JSON.parse(doc.analysis);
                        analysis = parsed;
                      } catch (e) {
                        // If parsing fails, check if it's a JSON-like string starting with "json"
                        const analysisStr = doc.analysis.toString();
                        if (analysisStr.startsWith('json') || analysisStr.startsWith('"json')) {
                          // Extract JSON part
                          const jsonMatch = analysisStr.match(/\{[\s\S]*\}/);
                          if (jsonMatch) {
                            try {
                              analysis = JSON.parse(jsonMatch[0]);
                            } catch (e2) {
                              // If still fails, use the string as-is but clean it up
                              analysis = { summary: analysisStr.replace(/^["']?json\s*/i, '').trim() };
                            }
                          } else {
                            analysis = { summary: analysisStr.replace(/^["']?json\s*/i, '').trim() };
                          }
                        } else {
                          // Not JSON, treat as plain summary
                          analysis = { summary: analysisStr };
                        }
                      }
                    } else if (typeof doc.analysis === 'object') {
                      analysis = doc.analysis as { summary?: string; suggestedActions?: string[]; priority?: string };
                    }
                  }
                  
                  // Enhanced: Display entities, actions, routing suggestions, confidence
                  const entities = doc.entities || [];
                  const actions = doc.actions || [];
                  const routingSuggestions = doc.routing_suggestions || [];
                  
                  return (
                    <div
                      key={doc.id}
                      className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-4 p-4 rounded-lg border hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                          <h3 className="font-semibold break-words">{doc.name}</h3>
                          <Badge
                            variant={
                              doc.status === 'analyzed' ? 'default' :
                              doc.status === 'analyzing' ? 'secondary' :
                              'outline'
                            }
                            className="flex-shrink-0"
                          >
                            {doc.status === 'analyzed' ? t('documents.status.analyzed') :
                             doc.status === 'analyzing' ? t('documents.status.analyzing') :
                             doc.status === 'uploaded' ? t('documents.status.uploaded') :
                             doc.status}
                          </Badge>
                          {doc.routed_to && (
                            <Badge variant="outline" className="flex-shrink-0 text-xs">
                              {t('documents.routedTo')}: {(() => {
                                const deptLower = doc.routed_to.toLowerCase();
                                return deptLower === 'planning' ? t('documents.department.planning') :
                                       deptLower === 'general' ? t('documents.department.general') :
                                       deptLower === 'finance' ? t('documents.department.finance') :
                                       deptLower === 'health' ? t('documents.department.health') :
                                       deptLower === 'education' ? t('documents.department.education') :
                                       doc.routed_to;
                              })()}
                            </Badge>
                          )}
                          {doc.confidence_score !== undefined && (
                            <Badge variant="outline" className="flex-shrink-0 text-xs">
                              {Math.round(doc.confidence_score * 100)}% {t('tasks.confidenceScore')}
                            </Badge>
                          )}
                          {doc.language && (
                            <Badge variant="outline" className="flex-shrink-0 text-xs">
                              {doc.language === 'te' ? t('tasks.telugu') : doc.language === 'mixed' ? t('tasks.mixed') : t('tasks.english')}
                            </Badge>
                          )}
                        </div>
                        
                        {analysis && (
                          <div className="mt-3 space-y-2">
                            {/* Document Intelligence: Key Details */}
                            {(analysis.senderName || analysis.topic || analysis.purpose) && (
                              <div className="mb-3 p-2 rounded-md bg-muted/50 border">
                                <p className="text-xs font-semibold mb-1.5 text-muted-foreground uppercase tracking-wide">{t('documents.keyDetails')}</p>
                                <div className="space-y-1 text-xs">
                                  {analysis.senderName && (
                                    <div className="flex items-start gap-2">
                                      <span className="font-medium text-muted-foreground min-w-[60px]">{t('documents.sender')}:</span>
                                      <span className="text-foreground">{analysis.senderName}</span>
                                    </div>
                                  )}
                                  {analysis.topic && (
                                    <div className="flex items-start gap-2">
                                      <span className="font-medium text-muted-foreground min-w-[60px]">{t('documents.topic')}:</span>
                                      <span className="text-foreground">{analysis.topic}</span>
                                    </div>
                                  )}
                                  {analysis.purpose && (
                                    <div className="flex items-start gap-2">
                                      <span className="font-medium text-muted-foreground min-w-[60px]">{t('documents.purpose')}:</span>
                                      <span className="text-foreground">{analysis.purpose}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-medium mb-1">{t('documents.summary')}:</p>
                              <p className="text-sm text-muted-foreground break-words">
                                {(() => {
                                  let summaryText = analysis.summary || '';
                                  // Clean up if it still contains JSON artifacts
                                  if (summaryText.includes('"summary"') || summaryText.includes('json')) {
                                    // Try to extract just the summary value from JSON
                                    const summaryMatch = summaryText.match(/"summary"\s*:\s*"([^"]+)"/);
                                    if (summaryMatch) {
                                      summaryText = summaryMatch[1];
                                    } else {
                                      // Remove JSON structure if present
                                      summaryText = summaryText
                                        .replace(/^["']?json\s*/i, '')
                                        .replace(/^\s*\{[\s\S]*?"summary"\s*:\s*"/, '')
                                        .replace(/"[\s\S]*$/, '')
                                        .trim();
                                    }
                                  }
                                  return summaryText;
                                })()}
                              </p>
                            </div>
                            {analysis.suggestedActions && analysis.suggestedActions.length > 0 && (
                              <div>
                                <p className="text-sm font-medium mb-1">{t('documents.suggestedActions')}:</p>
                                <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                                  {analysis.suggestedActions.map((action: string, idx: number) => (
                                    <li key={idx} className="break-words">{action}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {analysis.priority && (
                              <Badge
                                variant={
                                  analysis.priority === 'high' ? 'destructive' :
                                  analysis.priority === 'medium' ? 'default' : 'secondary'
                                }
                                className="mt-2"
                              >
                                {t('documents.priority')}: {analysis.priority === 'high' ? t('documents.priorityHigh') :
                                                           analysis.priority === 'medium' ? t('documents.priorityMedium') :
                                                           analysis.priority === 'low' ? t('documents.priorityLow') :
                                                           analysis.priority}
                              </Badge>
                            )}
                          </div>
                        )}
                        
                        {/* Enhanced: Display entities */}
                        {entities.length > 0 && (
                          <div className="mt-3">
                            <p className="text-sm font-medium mb-1">{t('documents.extractedEntities')}:</p>
                            <div className="flex flex-wrap gap-1">
                              {entities.map((entity, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {entity.type}: {entity.text}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* Enhanced: Display parsed actions */}
                        {actions.length > 0 && (
                          <div className="mt-3">
                            <p className="text-sm font-medium mb-1">{t('documents.parsedActions')}:</p>
                            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                              {actions.map((action, idx) => (
                                <li key={idx} className="break-words">
                                  <strong>{action.action}</strong>
                                  {action.target && ` ${t('documents.on')} ${action.target}`}
                                  {action.assignee && ` → ${action.assignee}`}
                                  {action.due_date && ` (${t('documents.due')}: ${action.due_date})`}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {/* Enhanced: Display routing suggestions */}
                        {routingSuggestions.length > 0 && (
                          <div className="mt-3">
                            <p className="text-sm font-medium mb-1">{t('documents.routingSuggestions')}:</p>
                            <div className="flex flex-wrap gap-1">
                              {routingSuggestions.map((dept, idx) => {
                                // Translate common department names
                                const deptLower = dept.toLowerCase();
                                const translatedDept = deptLower === 'planning' ? t('documents.department.planning') :
                                                       deptLower === 'general' ? t('documents.department.general') :
                                                       deptLower === 'finance' ? t('documents.department.finance') :
                                                       deptLower === 'health' ? t('documents.department.health') :
                                                       deptLower === 'education' ? t('documents.department.education') :
                                                       dept;
                                return (
                                  <Badge key={idx} variant="secondary" className="text-xs">
                                    {translatedDept}
                                  </Badge>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        
                        <div className="mt-2 text-xs text-muted-foreground break-words">
                          {(() => {
                            // Translate file type
                            let fileTypeDisplay = doc.file_type || '';
                            if (fileTypeDisplay.includes('text/plain') || fileTypeDisplay.includes('text')) {
                              fileTypeDisplay = t('documents.fileType.text');
                            } else if (fileTypeDisplay.includes('application/pdf') || fileTypeDisplay.includes('pdf')) {
                              fileTypeDisplay = t('documents.fileType.pdf');
                            } else if (fileTypeDisplay.includes('image')) {
                              fileTypeDisplay = t('documents.fileType.image');
                            }
                            
                            // Format file size
                            const fileSize = doc.file_size ? `${(doc.file_size / 1024).toFixed(2)} ${t('documents.kb')}` : '';
                            
                            // Format date
                            const dateStr = doc.created_at ? new Date(doc.created_at).toLocaleString() : '';
                            
                            return `${fileTypeDisplay}${fileSize ? ` • ${fileSize}` : ''}${dateStr ? ` • ${dateStr}` : ''}`;
                          })()}
                        </div>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row gap-2 sm:ml-4 flex-shrink-0">
                        {doc.status === 'uploaded' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAnalyze(doc.id!)}
                            disabled={analyzing === doc.id}
                          >
                            <Sparkles className={`h-4 w-4 mr-2 ${analyzing === doc.id ? 'animate-pulse' : ''}`} />
                            {analyzing === doc.id ? t('documents.analyzing') : t('documents.analyze')}
                          </Button>
                        )}
                        {doc.status === 'analyzing' && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled
                          >
                            <Sparkles className="h-4 w-4 mr-2 animate-pulse" />
                            {analyzingProgress[doc.id!] || t('documents.analyzing')}
                          </Button>
                        )}
                        {doc.status === 'analyzed' && !saved.has(doc.id!) && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleSaveAnalysis(doc.id!)}
                            disabled={saving === doc.id}
                            className="bg-primary"
                          >
                            {saving === doc.id ? (
                              <>
                                <Save className="h-4 w-4 mr-2 animate-pulse" />
                                {t('documents.saving')}
                              </>
                            ) : (
                              <>
                                <Save className="h-4 w-4 mr-2" />
                                {t('documents.saveAnalysis')}
                              </>
                            )}
                          </Button>
                        )}
                        {doc.status === 'analyzed' && saved.has(doc.id!) && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled
                            className="border-green-500 text-green-600"
                          >
                            <CheckCircle2 className="h-4 w-4 mr-2" />
                            {t('documents.saved')}
                          </Button>
                        )}
                        {doc.storage_key && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              try {
                                // Get authenticated download URL
                                const { data, error } = await insforgeClient.storage
                                  .from('documents')
                                  .download(doc.storage_key);

                                if (error) {
                                  console.error('Error downloading document:', error);
                                  toast({
                                    title: t('common.error'),
                                    description: error.message || t('documents.failedToDownload'),
                                    variant: "destructive",
                                  });
                                  return;
                                }

                                // Create a blob URL and open it
                                if (data) {
                                  const blob = new Blob([data], { type: doc.file_type || 'application/octet-stream' });
                                  const url = URL.createObjectURL(blob);
                                  window.open(url, '_blank');
                                  // Clean up the blob URL after a delay
                                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                                }
                              } catch (error) {
                                console.error('Error viewing document:', error);
                                toast({
                                  title: t('common.error'),
                                  description: error instanceof Error ? error.message : t('documents.failedToView'),
                                  variant: "destructive",
                                });
                              }
                            }}
                          >
                            {t('documents.view')}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Documents;
