import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { insforgeClient } from "@/integrations/insforge";
import { Shield, FileText, Calendar, CheckSquare, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ActivityLog {
  id: string;
  type: 'meeting' | 'task' | 'document' | 'message';
  action: string;
  title: string;
  created_at: string;
}

const Audit = () => {
  const { toast } = useToast();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchActivityLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchActivityLogs = async () => {
    try {
      const { data: userData } = await insforgeClient.auth.getCurrentUser();
      if (!userData?.user?.id) {
        setIsLoading(false);
        return;
      }

      // Fetch recent activities from all tables
      const [meetings, tasks, documents, messages] = await Promise.all([
        insforgeClient.database
          .from('meetings')
          .select('id, title, created_at, status')
          .eq('user_id', userData.user.id)
          .order('created_at', { ascending: false })
          .limit(15),
        insforgeClient.database
          .from('tasks')
          .select('id, content, created_at, status')
          .eq('user_id', userData.user.id)
          .order('created_at', { ascending: false })
          .limit(15),
        insforgeClient.database
          .from('documents')
          .select('id, name, created_at, status')
          .eq('user_id', userData.user.id)
          .order('created_at', { ascending: false })
          .limit(15),
        insforgeClient.database
          .from('messages')
          .select('id, content, created_at, message_type')
          .eq('user_id', userData.user.id)
          .order('created_at', { ascending: false })
          .limit(15),
      ]);

      // Combine and format all activities
      const activities: ActivityLog[] = [
        ...(meetings.data || []).map((m: { id: string; title: string; created_at: string; status: string }) => ({
          id: m.id,
          type: 'meeting' as const,
          action: m.status === 'completed' ? 'completed' : 'scheduled',
          title: m.title,
          created_at: m.created_at,
        })),
        ...(tasks.data || []).map((t: { id: string; content: string; created_at: string; status: string }) => ({
          id: t.id,
          type: 'task' as const,
          action: t.status,
          title: t.content,
          created_at: t.created_at,
        })),
        ...(documents.data || []).map((d: { id: string; name: string; created_at: string; status: string }) => ({
          id: d.id,
          type: 'document' as const,
          action: d.status,
          title: d.name,
          created_at: d.created_at,
        })),
        ...(messages.data || []).map((m: { id: string; content: string; created_at: string; message_type: string }) => ({
          id: m.id,
          type: 'message' as const,
          action: 'sent',
          title: m.content.slice(0, 50) + (m.content.length > 50 ? '...' : ''),
          created_at: m.created_at,
        })),
      ]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 50);

      setLogs(activities);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load audit logs';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getIcon = (type: ActivityLog['type']) => {
    switch (type) {
      case 'meeting':
        return Calendar;
      case 'task':
        return CheckSquare;
      case 'document':
        return FileText;
      case 'message':
        return MessageSquare;
      default:
        return Shield;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">Audit Trail</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Complete history of all activities and changes
          </p>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading audit logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <Card className="p-8 sm:p-12 text-center">
            <Shield className="h-12 w-12 sm:h-16 sm:w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg sm:text-xl font-semibold mb-2">No audit logs yet</h3>
            <p className="text-sm sm:text-base text-muted-foreground">
              Activity will appear here as you use the platform
            </p>
          </Card>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {logs.map((log) => {
              const Icon = getIcon(log.type);
              return (
                <Card key={log.id} className="p-3 sm:p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <Icon className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium capitalize text-sm sm:text-base">
                          {log.action} {log.type}
                        </p>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-1 break-words">
                          {log.title}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap flex-shrink-0">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Audit;
