import { ReactNode, useEffect, useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getCurrentUser, insforgeClient, createProfileIfMissing } from "@/integrations/insforge";
import {
  FileText,
  Upload,
  Calendar,
  CheckSquare,
  MessageSquare,
  Phone,
  Settings,
  LogOut,
  Menu,
  X,
  Home,
  Users,
  Languages,
  Search,
  Star,
  MoreVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface DashboardLayoutProps {
  children: ReactNode;
}

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [user, setUser] = useState<{ email?: string; nickname?: string } | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState(i18n.language || 'en');

  useEffect(() => {
    setCurrentLanguage(i18n.language || 'en');
  }, [i18n.language]);

  useEffect(() => {
    getCurrentUser().then(async ({ data, error, needsProfile }) => {
      const errorMessage = typeof error === 'string' ? error : (error as { message?: string })?.message || '';
      const statusCode = (error as { statusCode?: number })?.statusCode;

      // Handle 406 or explicit needsProfile flag
      if (statusCode === 406 || errorMessage.includes('406') || needsProfile) {
        const retryFlag = `profile_retry_${data?.user?.id || 'unknown'}`;
        const hasRetried = sessionStorage.getItem(retryFlag);

        if (hasRetried) {
          console.error('Profile creation already attempted and still failing. Likely missing "users" table.');
          navigate("/dashboard/setup");
          return;
        }

        console.warn('Profile record missing (406). Attempting to create one...');
        sessionStorage.setItem(retryFlag, 'true');

        const success = await createProfileIfMissing();
        if (success) {
          console.log('Profile created successfully. Refreshing...');
          window.location.reload();
        } else {
          console.error('Failed to auto-create profile. Redirecting to setup.');
          navigate("/dashboard/setup");
        }
        return;
      }

      if (errorMessage.includes('404') || errorMessage.includes('relation') || errorMessage.includes('does not exist')) {
        navigate("/dashboard/setup");
        return;
      }

      if (error || !data?.user) {
        navigate("/auth");
      } else {
        setUser({
          email: data.user.email,
          nickname: data.profile?.nickname || data.user.email,
        });
      }
    });
  }, [navigate]);

  const handleSignOut = async () => {
    await insforgeClient.auth.signOut();
    toast({
      title: t('auth.signOut'),
      description: "You have been successfully signed out",
    });
    navigate("/auth");
  };

  const navItems = [
    { icon: Home, label: t('nav.dashboard'), path: "/dashboard" },
    { icon: Calendar, label: t('nav.calendar'), path: "/dashboard/calendar" },
    { icon: CheckSquare, label: t('nav.tasks'), path: "/dashboard/tasks" },
    { icon: Phone, label: t('nav.chat'), path: "/dashboard/chat" },
    { icon: Upload, label: t('nav.documents'), path: "/dashboard/documents" },
    { icon: Users, label: t('nav.officers'), path: "/dashboard/officers" },
    { icon: Settings, label: t('nav.settings'), path: "/dashboard/settings" },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-sidebar border-r-2 border-sidebar-border">
        <div className="p-6 border-b-2 border-sidebar-border">
          <Link to="/dashboard" className="flex items-center gap-3 group">
            <div className="h-10 w-10 rounded-lg bg-sidebar-primary flex items-center justify-center group-hover:scale-110 transition-transform">
              <FileText className="h-6 w-6 text-sidebar-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-sidebar-foreground tracking-tight">RTGS Assistant</span>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-all duration-200 font-medium ${isActive(item.path)
                ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm border-l-4 border-sidebar-primary"
                : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:translate-x-1"
                }`}
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          {/* User Info */}
          <div className="mb-3 px-3">
            <p className="text-sm font-medium text-sidebar-foreground truncate">
              {user?.nickname || user?.email || "User"}
            </p>
          </div>

          {/* Logout Button */}
          <Button
            variant="ghost"
            className="w-full justify-start"
            onClick={handleSignOut}
          >
            <LogOut className="h-5 w-5 mr-3" />
            {t('nav.logout')}
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 bg-sidebar border-b border-sidebar-border z-50">
        <div className="flex items-center justify-between p-4 gap-2">
          <Link to="/dashboard" className="flex items-center gap-2 flex-1 min-w-0">
            <FileText className="h-6 w-6 text-sidebar-primary flex-shrink-0" />
            <span className="font-bold text-sidebar-foreground truncate">RTGS Assistant</span>
          </Link>

          {/* Language Selector - Mobile */}
          <Select
            value={currentLanguage}
            onValueChange={(value) => {
              setCurrentLanguage(value);
              i18n.changeLanguage(value);
              localStorage.setItem('i18nextLng', value);
              toast({
                title: t('common.success'),
                description: t('settings.languageChanged'),
                duration: 2000,
              });
            }}
          >
            <SelectTrigger className="w-[100px] h-9 bg-sidebar-accent/50 border-sidebar-border">
              <div className="flex items-center gap-1">
                <Languages className="h-3.5 w-3.5" />
                <SelectValue>
                  {currentLanguage === 'en' ? 'EN' : 'TE'}
                </SelectValue>
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">
                <div className="flex items-center gap-2">
                  <span>🇬🇧</span>
                  <span>{t('common.english')}</span>
                </div>
              </SelectItem>
              <SelectItem value="te">
                <div className="flex items-center gap-2">
                  <span>🇮🇳</span>
                  <span>{t('common.telugu')}</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="flex-shrink-0"
          >
            {isMenuOpen ? <X /> : <Menu />}
          </Button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="absolute top-full left-0 right-0 bg-sidebar border-b border-sidebar-border shadow-lg">
            <nav className="p-4">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg mb-1 transition-colors ${isActive(item.path)
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                    }`}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              ))}

              {/* Language Selector in Mobile Menu */}
              <div className="mt-4 mb-2 px-3">
                <div className="flex items-center gap-2 mb-2">
                  <Languages className="h-4 w-4 text-sidebar-foreground" />
                  <span className="text-sm font-medium text-sidebar-foreground">{t('common.language')}</span>
                </div>
                <Select
                  value={currentLanguage}
                  onValueChange={(value) => {
                    setCurrentLanguage(value);
                    i18n.changeLanguage(value);
                    localStorage.setItem('i18nextLng', value);
                    toast({
                      title: t('common.success'),
                      description: t('settings.languageChanged'),
                      duration: 2000,
                    });
                  }}
                >
                  <SelectTrigger className="w-full bg-sidebar-accent/50 border-sidebar-border">
                    <SelectValue>
                      {currentLanguage === 'en' ? '🇬🇧 English' : '🇮🇳 తెలుగు'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">
                      <div className="flex items-center gap-2">
                        <span>🇬🇧</span>
                        <span>{t('common.english')}</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="te">
                      <div className="flex items-center gap-2">
                        <span>🇮🇳</span>
                        <span>{t('common.telugu')}</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                variant="ghost"
                className="w-full justify-start mt-2"
                onClick={handleSignOut}
              >
                <LogOut className="h-5 w-5 mr-3" />
                {t('nav.logout')}
              </Button>
            </nav>
          </div>
        )}
      </div>

      {/* Desktop Top Header */}
      <div className="hidden md:flex flex-col flex-1">
        {/* Top Header Bar */}
        <header className="h-16 border-b-2 border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex items-center justify-between px-6 sticky top-0 z-40 shadow-sm">
          <div className="flex items-center gap-4 flex-1">
            {/* Search Bar - Optional, can be added later */}
            {/* <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('common.search')}
                className="pl-10"
              />
            </div> */}
          </div>

          {/* Top Right Actions */}
          <div className="flex items-center gap-2">
            {/* Language Selector - Top Right */}
            <Select
              value={currentLanguage}
              onValueChange={(value) => {
                setCurrentLanguage(value);
                i18n.changeLanguage(value);
                localStorage.setItem('i18nextLng', value);
                toast({
                  title: t('common.success'),
                  description: t('settings.languageChanged'),
                  duration: 2000,
                });
              }}
            >
              <SelectTrigger className="w-[140px] h-9">
                <div className="flex items-center gap-2">
                  <Languages className="h-4 w-4" />
                  <SelectValue>
                    {currentLanguage === 'en' ? '🇬🇧 English' : '🇮🇳 తెలుగు'}
                  </SelectValue>
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">
                  <div className="flex items-center gap-2">
                    <span>🇬🇧</span>
                    <span>{t('common.english')}</span>
                  </div>
                </SelectItem>
                <SelectItem value="te">
                  <div className="flex items-center gap-2">
                    <span>🇮🇳</span>
                    <span>{t('common.telugu')}</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>

            {/* Optional: Star/Favorites button */}
            {/* <Button variant="ghost" size="icon" className="h-9 w-9">
              <Star className="h-4 w-4" />
            </Button> */}

            {/* Optional: More menu */}
            {/* <Button variant="ghost" size="icon" className="h-9 w-9">
              <MoreVertical className="h-4 w-4" />
            </Button> */}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto bg-background">
          <div className="p-6 md:p-8 lg:p-10 max-w-7xl mx-auto w-full">{children}</div>
        </main>
      </div>

      {/* Mobile Main Content */}
      <main className="md:hidden flex-1 mt-16 bg-background">
        <div className="p-4 sm:p-6">{children}</div>
      </main>
    </div>
  );
};

export default DashboardLayout;
