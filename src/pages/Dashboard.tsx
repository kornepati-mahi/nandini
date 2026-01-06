import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Calendar, CheckSquare, MessageSquare, TrendingUp, Clock, AlertCircle, Phone, Upload, Users, Settings, Video, Search, BarChart3, Bell } from "lucide-react";
import { Link } from "react-router-dom";
import { listMeetings, listTasks, listDocuments, subscribeToTable } from "@/integrations/insforge";
import { useToast } from "@/hooks/use-toast";

const Dashboard = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [stats, setStats] = useState({
    totalDocuments: 0,
    upcomingMeetings: 0,
    openTasks: 0,
    recentMessages: 0,
  });
  const [recentActivity, setRecentActivity] = useState<Array<{
    type: 'meeting' | 'task' | 'document';
    title: string;
    time: string;
    icon: typeof Calendar;
  }>>([]);

  const refreshStats = async () => {
    try {
      const [meetings, tasks, documents] = await Promise.all([
        listMeetings(),
        listTasks(),
        listDocuments(),
      ]);

      const now = new Date();
      const upcomingMeetings = meetings.filter(
        (m: { status: string; starts_at: string }) => m.status === 'scheduled' && new Date(m.starts_at) > now
      ).length;

      const openTasks = tasks.filter((t: { status: string }) => t.status === 'open' || t.status === 'in_progress').length;

      setStats({
        totalDocuments: documents.length,
        upcomingMeetings,
        openTasks,
        recentMessages: 0, // TODO: Get from messages API
      });

      // Combine recent activity
      const activities = [
        ...meetings.slice(0, 3).map((m: { title: string; created_at: string }) => ({
          type: 'meeting' as const,
          title: m.title,
          time: m.created_at,
          icon: Calendar,
        })),
        ...tasks.slice(0, 3).map((t: { content: string; created_at: string }) => ({
          type: 'task' as const,
          title: t.content,
          time: t.created_at,
          icon: CheckSquare,
        })),
        ...documents.slice(0, 2).map((d: { name: string; created_at: string }) => ({
          type: 'document' as const,
          title: d.name,
          time: d.created_at,
          icon: FileText,
        })),
      ]
        .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
        .slice(0, 5);

      setRecentActivity(activities);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load dashboard data';
      console.error('Error loading stats:', error);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    refreshStats();

    // Subscribe to real-time updates with initial delay to avoid race conditions
    let unsubscribe1: (() => void) | undefined;
    let unsubscribe2: (() => void) | undefined;
    let unsubscribe3: (() => void) | undefined;

    const timeout = setTimeout(() => {
      unsubscribe1 = subscribeToTable('meetings', (payload) => {
        console.log('[Dashboard] Meetings updated:', payload.data?.length);
        refreshStats();
      });
      unsubscribe2 = subscribeToTable('tasks', (payload) => {
        console.log('[Dashboard] Tasks updated:', payload.data?.length);
        refreshStats();
      });
      unsubscribe3 = subscribeToTable('documents', (payload) => {
        console.log('[Dashboard] Documents updated:', payload.data?.length);
        refreshStats();
      });
    }, 500);

    return () => {
      clearTimeout(timeout);
      if (unsubscribe1) unsubscribe1();
      if (unsubscribe2) unsubscribe2();
      if (unsubscribe3) unsubscribe3();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const quickActions = [
    {
      title: t('nav.calendar'),
      description: t('dashboard.scheduleMeetingDesc'),
      icon: Calendar,
      link: "/dashboard/calendar",
      gradient: "from-blue-500 to-blue-600",
    },
    {
      title: t('nav.tasks'),
      description: t('dashboard.addTaskDesc'),
      icon: CheckSquare,
      link: "/dashboard/tasks",
      gradient: "from-green-500 to-green-600",
    },
    {
      title: t('nav.chat'),
      description: t('dashboard.sendMessageDesc'),
      icon: Phone,
      link: "/dashboard/chat",
      gradient: "from-purple-500 to-purple-600",
    },
    {
      title: t('nav.documents'),
      description: t('dashboard.uploadDocumentDesc'),
      icon: Upload,
      link: "/dashboard/documents",
      gradient: "from-orange-500 to-orange-600",
    },
    {
      title: t('nav.officers'),
      description: t('dashboard.manageOfficersDesc'),
      icon: Users,
      link: "/dashboard/officers",
      gradient: "from-indigo-500 to-indigo-600",
    },
    {
      title: t('nav.settings'),
      description: t('dashboard.configureSettingsDesc'),
      icon: Settings,
      link: "/dashboard/settings",
      gradient: "from-gray-500 to-gray-600",
    },
  ];

  const commonTasks = [
    {
      title: t('dashboard.startVideoCall'),
      description: t('dashboard.startVideoCallDesc'),
      icon: Video,
      link: "/dashboard/chat",
      gradient: "from-pink-500 to-pink-600",
      action: () => {
        // Navigate to chat and trigger video call
        window.location.href = "/dashboard/chat";
      },
    },
    {
      title: t('dashboard.viewPendingTasks'),
      description: t('dashboard.viewPendingTasksDesc'),
      icon: AlertCircle,
      link: "/dashboard/tasks?status=open",
      gradient: "from-red-500 to-red-600",
    },
    {
      title: t('dashboard.searchDocuments'),
      description: t('dashboard.searchDocumentsDesc'),
      icon: Search,
      link: "/dashboard/documents",
      gradient: "from-cyan-500 to-cyan-600",
    },
    {
      title: t('dashboard.viewAnalytics'),
      description: t('dashboard.viewAnalyticsDesc'),
      icon: BarChart3,
      link: "/dashboard",
      gradient: "from-teal-500 to-teal-600",
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header Section */}
        <div className="space-y-2">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{t('dashboard.title')}</h1>
          <p className="text-base text-muted-foreground max-w-2xl">
            {t('dashboard.subtitle')}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          <Card className="border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg group">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {t('dashboard.totalDocuments')}
              </CardTitle>
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <FileText className="h-5 w-5 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-1">{stats.totalDocuments}</div>
              <p className="text-xs text-muted-foreground">Total documents</p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg group">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {t('dashboard.upcomingMeetings')}
              </CardTitle>
              <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                <Calendar className="h-5 w-5 text-accent" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-1">{stats.upcomingMeetings}</div>
              <p className="text-xs text-muted-foreground">Scheduled meetings</p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg group">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {t('dashboard.openTasks')}
              </CardTitle>
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <CheckSquare className="h-5 w-5 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-1">{stats.openTasks}</div>
              <p className="text-xs text-muted-foreground">Active tasks</p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg group">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {t('dashboard.recentMessages')}
              </CardTitle>
              <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                <MessageSquare className="h-5 w-5 text-accent" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-1">{stats.recentMessages}</div>
              <p className="text-xs text-muted-foreground">Recent messages</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t('dashboard.quickActions')}</h2>
            <p className="text-sm text-muted-foreground mt-1">Get started with common tasks</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {quickActions.map((action, index) => (
              <Card
                key={index}
                className="group border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-pointer overflow-hidden"
              >
                <CardHeader className="relative">
                  <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${action.gradient} opacity-10 group-hover:opacity-20 transition-opacity rounded-full -mr-16 -mt-16`} />
                  <div className={`relative w-14 h-14 rounded-xl bg-gradient-to-br ${action.gradient} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                    <action.icon className="h-7 w-7 text-white" />
                  </div>
                  <CardTitle className="text-lg font-semibold">{action.title}</CardTitle>
                  <CardDescription className="text-sm leading-relaxed">{action.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild className="w-full font-medium">
                    <Link to={action.link}>{t('common.getStarted')}</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Common Tasks */}
        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t('dashboard.commonTasks')}</h2>
            <p className="text-sm text-muted-foreground mt-1">{t('dashboard.commonTasksDesc')}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {commonTasks.map((task, index) => (
              <Card
                key={index}
                className="group border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-pointer overflow-hidden"
              >
                <CardHeader className="relative">
                  <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${task.gradient} opacity-10 group-hover:opacity-20 transition-opacity rounded-full -mr-16 -mt-16`} />
                  <div className={`relative w-14 h-14 rounded-xl bg-gradient-to-br ${task.gradient} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                    <task.icon className="h-7 w-7 text-white" />
                  </div>
                  <CardTitle className="text-lg font-semibold">{task.title}</CardTitle>
                  <CardDescription className="text-sm leading-relaxed">{task.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild className="w-full font-medium">
                    <Link to={task.link}>{t('common.getStarted')}</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <Card className="border-2">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-primary" />
                  </div>
                  {t('dashboard.recentActivity')}
                </CardTitle>
                <CardDescription className="mt-2">{t('dashboard.recentActivityDesc')}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="h-8 w-8 opacity-50" />
                </div>
                <p className="font-medium">{t('dashboard.noActivity')}</p>
                <p className="text-sm mt-1">Start using the app to see activity here</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentActivity.map((activity, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-4 p-4 rounded-lg border-2 hover:border-primary/30 hover:bg-accent/30 transition-all duration-200 group"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <activity.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{activity.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        <span className="capitalize">{activity.type}</span> • {new Date(activity.time).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
