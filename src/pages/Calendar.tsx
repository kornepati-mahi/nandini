import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { suggestSchedule } from "@/integrations/ai";
import { createMeeting, listMeetings, updateMeeting, deleteMeeting, subscribeToTable, Meeting, checkMeetingConflicts, createAuditLog } from "@/integrations/insforge";
import { useToast } from "@/hooks/use-toast";
import { Calendar as CalendarIcon, Clock, MapPin, Users, Trash2, CheckCircle, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const Calendar = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [conflicts, setConflicts] = useState<Meeting[]>([]);

  const refresh = async () => {
    try {
      const data = await listMeetings();
      setMeetings(data);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load meetings';
      console.error('Error loading meetings:', error);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    refresh();
    
    // Subscribe to real-time updates
    const unsubscribe = subscribeToTable('meetings', (payload) => {
      if (payload.data) {
        console.log('[Calendar] Meetings updated:', payload.data.length);
        setMeetings(payload.data as Meeting[]);
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSuggestAndCreate = async () => {
    if (!title.trim()) {
      toast({
        title: "Error",
        description: "Please enter a meeting title",
        variant: "destructive",
      });
      return;
    }
    
    setCreating(true);
    try {
      const suggestion = await suggestSchedule({ title });
      
      // Enhanced: Check for conflicts before creating
      const conflicts = await checkMeetingConflicts(
        suggestion.startsAt,
        undefined, // No end time for now
        undefined // No exclude meeting ID
      );
      
      setConflicts(conflicts);
      
      if (conflicts.length > 0) {
        // Show conflict warning but allow creation
        toast({
          title: "Conflict Detected",
          description: `Found ${conflicts.length} conflicting meeting(s). Meeting will still be created.`,
          variant: "destructive",
        });
      }
      
      const meeting = await createMeeting({
        title: suggestion.title,
        starts_at: suggestion.startsAt,
        attendees: suggestion.attendees,
        priority: "senior",
        ai_suggested: true,
        status: "scheduled",
      });
      
      // Log meeting creation
      await createAuditLog({
        entity_type: 'meeting',
        entity_id: meeting.id,
        action: 'created',
        metadata: {
          title: meeting.title,
          starts_at: meeting.starts_at,
          conflicts_detected: conflicts.length,
        },
      });
      
      toast({
        title: "Success",
        description: conflicts.length > 0 
          ? `Meeting scheduled with AI suggestion! (${conflicts.length} conflict(s) detected)`
          : "Meeting scheduled with AI suggestion!",
      });
      
      setTitle("");
      setConflicts([]);
      await refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create meeting';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleCompleteMeeting = async (id: string) => {
    try {
      await updateMeeting(id, { status: "completed" });
      toast({
        title: "Success",
        description: "Meeting marked as completed",
      });
      await refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update meeting';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const handleDeleteMeeting = async (id: string) => {
    try {
      await deleteMeeting(id);
      toast({
        title: "Success",
        description: "Meeting deleted",
      });
      await refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete meeting';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const upcomingMeetings = meetings.filter(m => 
    m.status === 'scheduled' && new Date(m.starts_at) > new Date()
  ).sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">{t('calendar.title')}</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            {t('calendar.subtitle')}
          </p>
        </div>

        <Card>
          <CardHeader className="px-4 sm:px-6">
            <CardTitle className="text-lg sm:text-xl">{t('calendar.scheduleNewMeeting')}</CardTitle>
            <CardDescription className="text-sm">{t('calendar.scheduleNewMeetingDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 px-4 sm:px-6">
            {/* Enhanced: Show conflicts if any */}
            {conflicts.length > 0 && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Conflicts Detected</AlertTitle>
                <AlertDescription>
                  Found {conflicts.length} conflicting meeting(s):
                  <ul className="list-disc list-inside mt-2">
                    {conflicts.map((c) => (
                      <li key={c.id}>
                        {c.title} at {new Date(c.starts_at).toLocaleString()}
                      </li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                placeholder={t('calendar.meetingTitlePlaceholder')}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && onSuggestAndCreate()}
                className="w-full sm:flex-1"
              />
              <Button disabled={creating} onClick={onSuggestAndCreate} className="w-full sm:w-auto">
                {creating ? t('calendar.creating') : t('calendar.aiSuggestCreate')}
              </Button>
              <Button variant="secondary" onClick={refresh} className="w-full sm:w-auto">
                {t('common.refresh')}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              {t('calendar.upcomingMeetings')}
            </CardTitle>
            <CardDescription>{t('calendar.scheduledMeetings')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {upcomingMeetings.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CalendarIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>{t('calendar.noMeetings')}</p>
                </div>
              ) : (
                upcomingMeetings.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-4 p-4 rounded-lg border hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h3 className="font-semibold text-base sm:text-lg break-words">{m.title}</h3>
                        {m.ai_suggested && (
                          <Badge variant="secondary" className="text-xs flex-shrink-0">{t('calendar.aiSuggested')}</Badge>
                        )}
                        <Badge variant={m.priority === 'senior' ? 'destructive' : 'default'} className="flex-shrink-0">
                          {m.priority === 'senior' ? t('calendar.senior') : t('calendar.normal')}
                        </Badge>
                      </div>
                      {m.description && (
                        <p className="text-sm text-muted-foreground mb-2 break-words">{m.description}</p>
                      )}
                      <div className="flex flex-wrap gap-3 sm:gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4 flex-shrink-0" />
                          <span className="break-words">{new Date(m.starts_at).toLocaleString()}</span>
                        </div>
                        {m.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4 flex-shrink-0" />
                            <span className="break-words">{m.location}</span>
                          </div>
                        )}
                        {m.attendees && m.attendees.length > 0 && (
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4 flex-shrink-0" />
                            <span>{m.attendees.length} attendee{m.attendees.length > 1 ? 's' : ''}</span>
                          </div>
                        )}
                      </div>
                      {m.attendees && m.attendees.length > 0 && (
                        <div className="mt-2 text-xs text-muted-foreground break-words">
                          Attendees: {m.attendees.join(', ')}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 sm:ml-4 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCompleteMeeting(m.id!)}
                        className="w-full sm:w-auto"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        <span className="hidden sm:inline">{t('calendar.complete')}</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteMeeting(m.id!)}
                        className="w-full sm:w-auto"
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

export default Calendar;
