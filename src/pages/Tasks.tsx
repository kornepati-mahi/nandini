import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { createTask, listTasks, updateTask, deleteTask, subscribeToTable, Task, insforgeClient } from "@/integrations/insforge";
import { useToast } from "@/hooks/use-toast";
import { CheckSquare, Plus, Trash2, Clock, MessageSquare, Zap, Settings, CheckCircle, XCircle, Key } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { simulateWhatsAppWebhook, generateMockWhatsAppMessages } from "@/integrations/whatsapp-mock";
import { getWhatsAppConfig, testWhatsAppConnection } from "@/integrations/whatsapp-api";
import { createTaskWithAutomation } from "@/integrations/task-automation";

const Tasks = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [whatsappConfig, setWhatsappConfig] = useState(getWhatsAppConfig());

  const refresh = async () => {
    try {
      const data = await listTasks();
      setTasks(data);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('common.error');
      console.error('Error loading tasks:', error);
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    refresh();
    // Reload WhatsApp config
    setWhatsappConfig(getWhatsAppConfig());
    
    // Subscribe to real-time updates for tasks
    let previousTaskIds = new Set<string>();
    
    const unsubscribe = subscribeToTable('tasks', (payload) => {
      if (payload.data) {
        const newTasks = payload.data as Task[];
        console.log('[Tasks] Tasks updated:', newTasks.length);
        
        // Detect new WhatsApp tasks and show real-time notification
        const currentTaskIds = new Set(newTasks.map(t => t.id).filter(Boolean));
        const newWhatsappTasks = newTasks.filter(
          t => t.source === 'whatsapp' && t.id && !previousTaskIds.has(t.id)
        );
        
        if (newWhatsappTasks.length > 0) {
          const latestTask = newWhatsappTasks[0];
          toast({
            title: `✨ ${t('tasks.newWhatsappTask')}`,
            description: `${t('tasks.taskCreatedFromWhatsapp')} - ${latestTask.content.slice(0, 60)}${latestTask.content.length > 60 ? '...' : ''}`,
          });
        }
        
        // Update state and previous IDs
        setTasks(newTasks);
        previousTaskIds = currentTaskIds;
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addFromWhatsApp = async () => {
    if (!text.trim()) {
      toast({
        title: t('common.error'),
        description: t('tasks.addTaskDesc'),
        variant: "destructive",
      });
      return;
    }
    
    setLoading(true);
    try {
      // Verify authentication before creating task
      const { data: userData, error: authError } = await insforgeClient.auth.getCurrentUser();
      if (authError || !userData?.user?.id) {
        toast({
          title: t('common.error'),
          description: t('auth.signIn'),
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Use automation service to automatically send WhatsApp and schedule reminders
      const newTask = await createTaskWithAutomation({
        source: "whatsapp",
        content: text.trim(),
        status: "open",
        priority: "medium",
      }, {
        sendWhatsApp: true, // Automatically send WhatsApp if officer found
        scheduleReminders: true, // Schedule reminders
      });
      
      // Check if WhatsApp was sent
      const whatsappSent = (newTask.source_metadata as Record<string, unknown>)?.whatsapp_sent as boolean | undefined;
      const officerFound = (newTask.source_metadata as Record<string, unknown>)?.officer_name as string | undefined;
      const phoneNumber = (newTask.source_metadata as Record<string, unknown>)?.officer_phone as string | undefined;
      
      // Show dynamic WhatsApp sending status
      const whatsappSentDynamically = (newTask.source_metadata as Record<string, unknown>)?.sent_dynamically as boolean | undefined;
      const extractedFromContent = (newTask.source_metadata as Record<string, unknown>)?.extracted_from_content as boolean | undefined;
      const setupRequired = (newTask.source_metadata as Record<string, unknown>)?.setup_required as boolean | undefined;
      
      // Check audit logs for WhatsApp failure details
      const whatsappError = (newTask.source_metadata as Record<string, unknown>)?.whatsapp_error as string | undefined;
      const isAccountError = whatsappError?.includes('Account not registered') || 
                            whatsappError?.includes('133010') ||
                            setupRequired;
      
      toast({
        title: whatsappSent ? `✅ ${t('common.success')}` : `⚠️ ${t('tasks.tasks')} ${t('common.create')}`,
        description: whatsappSent 
          ? `${t('tasks.taskCreatedSuccess')} ${extractedFromContent ? t('tasks.addTaskDesc') : ''} ${phoneNumber || officerFound || 'recipient'}`
          : phoneNumber 
            ? isAccountError
              ? `📱 ${t('tasks.taskCreatedSuccess')}. ${t('officers.phoneNumber')}: ${phoneNumber}\n⚠️ WhatsApp API ${t('settings.failedToLoadProfile')}.`
              : `📱 ${t('tasks.taskCreatedSuccess')}. ${t('officers.phoneNumber')}: ${phoneNumber} (WhatsApp ${t('common.no')} - ${t('settings.checkApiCredentials')})`
            : officerFound 
              ? `👤 ${t('tasks.taskCreatedSuccess')}. ${t('officers.name')}: ${officerFound} (${t('officers.phoneNumber')} ${t('common.no')})`
              : t('tasks.taskCreatedSuccess'),
        variant: whatsappSent ? "default" : "default",
        duration: isAccountError ? 8000 : 5000, // Show longer if setup required
      });
      
      setText("");
      await refresh();
    } catch (error) {
      console.error('Error creating task:', error);
      const errorMessage = error instanceof Error ? error.message : t('tasks.addTask');
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: Task['status']) => {
    try {
      await updateTask(id, { status: newStatus });
      toast({
        title: t('common.success'),
        description: t('tasks.taskStatusUpdated'),
      });
      await refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('tasks.addTask');
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTask(id);
      toast({
        title: t('common.success'),
        description: t('tasks.taskDeleted'),
      });
      await refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('tasks.addTask');
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const filteredTasks = filterStatus === "all" 
    ? tasks 
    : tasks.filter(t => t.status === filterStatus);

  const openTasks = tasks.filter(t => t.status === 'open').length;
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
  const doneTasks = tasks.filter(t => t.status === 'done').length;

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">{t('tasks.title')}</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            {t('tasks.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{t('tasks.openTasks')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{openTasks}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{t('tasks.inProgress')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{inProgressTasks}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{t('tasks.completed')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{doneTasks}</div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              {t('tasks.addTaskFromWhatsApp')}
            </CardTitle>
            <CardDescription>{t('tasks.addTaskDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* WhatsApp API Integration */}
            <div className={`border rounded-lg p-4 ${
              whatsappConfig.useMock 
                ? "bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800" 
                : "bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800"
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <MessageSquare className={`h-5 w-5 flex-shrink-0 ${
                    whatsappConfig.useMock 
                      ? "text-blue-600 dark:text-blue-400" 
                      : "text-green-600 dark:text-green-400"
                  }`} />
                  <h4 className={`font-semibold text-sm sm:text-base break-words ${
                    whatsappConfig.useMock 
                      ? "text-blue-900 dark:text-blue-100" 
                      : "text-green-900 dark:text-green-100"
                  }`}>
                    {t('tasks.whatsappIntegration')} {whatsappConfig.useMock ? `(${t('tasks.mockMode')})` : `(${t('tasks.productionMode')})`}
                  </h4>
                </div>
                {!whatsappConfig.useMock && whatsappConfig.apiKey && (
                  <div className="flex items-center gap-1 text-green-600 dark:text-green-400 flex-shrink-0">
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-xs font-medium whitespace-nowrap">{t('tasks.apiConfigured')}</span>
                  </div>
                )}
              </div>
              <p className={`text-sm mb-3 ${
                whatsappConfig.useMock 
                  ? "text-blue-700 dark:text-blue-300" 
                  : "text-green-700 dark:text-green-300"
              }`}>
                {whatsappConfig.useMock 
                  ? t('tasks.mockModeDesc')
                  : t('tasks.productionModeDesc')}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    try {
                      setLoading(true);
                      await simulateWhatsAppWebhook();
                      toast({
                        title: t('common.success'),
                        description: t('tasks.simulateWebhookSuccess'),
                      });
                      await refresh();
                    } catch (error) {
                      toast({
                        title: t('common.error'),
                        description: error instanceof Error ? error.message : t('tasks.simulateWebhook'),
                        variant: "destructive",
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                  disabled={loading}
                  className="text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700"
                >
                  <Zap className="h-4 w-4 mr-2" />
                  {t('tasks.simulateWebhook')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    try {
                      const mockMessages = generateMockWhatsAppMessages();
                      const preview = mockMessages.map(m => `From: ${m.from}\n${m.message}`).join('\n\n---\n\n');
                      setText(preview);
                      toast({
                        title: t('common.success'),
                        description: `${mockMessages.length} ${t('tasks.mockMessagesLoaded')}`,
                      });
                    } catch (error) {
                      toast({
                        title: t('common.error'),
                        description: error instanceof Error ? error.message : t('tasks.loadMockMessages'),
                        variant: "destructive",
                      });
                    }
                  }}
                  disabled={loading}
                  className="text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700"
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  {t('tasks.loadMockMessages')}
                </Button>
              </div>
            </div>
            
            <Textarea
              placeholder={t('tasks.taskContentPlaceholder')}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full min-h-[100px] resize-y"
              disabled={loading}
            />
            <div className="flex flex-col sm:flex-row gap-2">
              <Button disabled={loading || !text.trim()} onClick={addFromWhatsApp} className="w-full sm:w-auto flex-1 sm:flex-initial">
                <Plus className="h-4 w-4 mr-2" />
                {loading ? t('tasks.adding') : t('tasks.addTask')}
              </Button>
              <Button variant="secondary" onClick={refresh} disabled={loading} className="w-full sm:w-auto">
                {t('tasks.refresh')}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5" />
                {t('tasks.tasks')}
              </CardTitle>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder={t('tasks.filterByStatus')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('tasks.allTasks')}</SelectItem>
                  <SelectItem value="open">{t('tasks.open')}</SelectItem>
                  <SelectItem value="in_progress">{t('tasks.inProgress')}</SelectItem>
                  <SelectItem value="done">{t('tasks.done')}</SelectItem>
                  <SelectItem value="cancelled">{t('tasks.cancelled')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredTasks.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>{t('tasks.noTasks')}</p>
                </div>
              ) : (
                filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-4 p-4 rounded-lg border hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <Badge variant="outline" className="text-xs flex-shrink-0">
                          {task.source}
                        </Badge>
                        {/* Enhanced: Display lifecycle status */}
                        {task.lifecycle_status && (
                          <Badge 
                            variant={
                              task.lifecycle_status === 'completed' ? 'default' :
                              task.lifecycle_status === 'assigned' ? 'secondary' :
                              task.lifecycle_status === 'acknowledged' ? 'default' :
                              task.lifecycle_status === 'parsed' ? 'secondary' :
                              'outline'
                            }
                            className="flex-shrink-0 text-xs"
                          >
                            {task.lifecycle_status}
                          </Badge>
                        )}
                        <Badge
                          variant={
                            task.priority === 'high' ? 'destructive' :
                            task.priority === 'medium' ? 'default' : 'secondary'
                          }
                          className="flex-shrink-0"
                        >
                          {task.priority || 'medium'}
                        </Badge>
                        {/* Enhanced: Display confidence score */}
                        {task.confidence_score !== undefined && (
                          <Badge variant="outline" className="flex-shrink-0 text-xs">
                            {Math.round(task.confidence_score * 100)}% {t('tasks.confidenceScore')}
                          </Badge>
                        )}
                        {/* Enhanced: Display language */}
                        {task.language && (
                          <Badge variant="outline" className="flex-shrink-0 text-xs">
                            {task.language === 'te' ? t('tasks.telugu') : task.language === 'mixed' ? t('tasks.mixed') : t('tasks.english')}
                          </Badge>
                        )}
                      </div>
                      <p className="font-medium mb-1 break-words">{task.content}</p>
                      {/* Enhanced: Display raw text if different from content */}
                      {task.raw_text && task.raw_text !== task.content && (
                        <div className="text-xs text-muted-foreground mb-1 italic break-words">
                          {t('tasks.original')}: {task.raw_text}
                        </div>
                      )}
                      {/* Enhanced: Display parsed actions */}
                      {task.parsed_actions && task.parsed_actions.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs font-medium mb-1">{t('tasks.parsedActions')}:</p>
                          <ul className="list-disc list-inside text-xs text-muted-foreground space-y-1">
                            {task.parsed_actions.map((action, idx) => (
                              <li key={idx} className="break-words">
                                <strong>{action.action}</strong>
                                {action.target && ` - ${action.target}`}
                                {action.assignee && ` → ${action.assignee}`}
                                {action.due_date && ` (${t('tasks.due')}: ${action.due_date})`}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {task.due_at && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground flex-wrap mt-1">
                          <Clock className="h-4 w-4 flex-shrink-0" />
                          <span className="break-words">{t('tasks.due')}: {new Date(task.due_at).toLocaleString()}</span>
                        </div>
                      )}
                      {task.sla_deadline && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground flex-wrap mt-1">
                          <Clock className="h-4 w-4 flex-shrink-0" />
                          <span className="break-words">{t('tasks.sla')}: {new Date(task.sla_deadline).toLocaleString()}</span>
                        </div>
                      )}
                      {task.assigned_to && (
                        <div className="text-sm text-muted-foreground mt-1 break-words">
                          {t('tasks.assignedTo')}: {task.assigned_to}
                        </div>
                      )}
                      {task.suggested_by && (
                        <div className="text-xs text-muted-foreground mt-1 break-words">
                          {t('tasks.suggestedBy')}: {task.suggested_by}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 sm:ml-4 flex-shrink-0">
                      <Select
                        value={task.status}
                        onValueChange={(value) => handleStatusChange(task.id!, value as Task['status'])}
                      >
                        <SelectTrigger className="w-full sm:w-[140px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="open">{t('tasks.open')}</SelectItem>
                          <SelectItem value="in_progress">{t('tasks.inProgress')}</SelectItem>
                          <SelectItem value="done">{t('tasks.done')}</SelectItem>
                          <SelectItem value="cancelled">{t('tasks.cancelled')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(task.id!)}
                        className="flex-shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Tasks;
