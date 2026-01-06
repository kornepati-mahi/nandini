import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { insforgeClient } from "@/integrations/insforge";
import { useToast } from "@/hooks/use-toast";
import { Settings as SettingsIcon, User, Mail, Save, MessageSquare, Key, CheckCircle, XCircle, AlertCircle, Info, Shield, Loader2, Phone, Video } from "lucide-react";
import { getWhatsAppConfig, saveWhatsAppConfig, testWhatsAppConnection, isUsingEnvVars, type WhatsAppConfig } from "@/integrations/whatsapp-api";
import { loadVoIPConfig, saveVoIPConfig, loadVideoConfig, saveVideoConfig, type VoIPConfig } from "@/integrations/voip";

const Settings = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(true);
  
  // WhatsApp API Configuration
  const [whatsappApiKey, setWhatsappApiKey] = useState("");
  const [whatsappPhoneNumberId, setWhatsappPhoneNumberId] = useState("");
  const [whatsappBusinessAccountId, setWhatsappBusinessAccountId] = useState("");
  const [whatsappWebhookToken, setWhatsappWebhookToken] = useState("");
  const [useMock, setUseMock] = useState(true);
  const [whatsappTesting, setWhatsappTesting] = useState(false);
  const [whatsappConnectionStatus, setWhatsappConnectionStatus] = useState<"unknown" | "connected" | "failed">("unknown");
  
  // VoIP Configuration
  const [voipProvider, setVoipProvider] = useState<'twilio' | 'vonage' | 'none'>('none');
  const [twilioAccountSid, setTwilioAccountSid] = useState("");
  const [twilioAuthToken, setTwilioAuthToken] = useState("");
  const [twilioPhoneNumber, setTwilioPhoneNumber] = useState("");
  
  // Video Conferencing Configuration
  const [zoomApiKey, setZoomApiKey] = useState("");
  const [zoomApiSecret, setZoomApiSecret] = useState("");
  const [teamsEnabled, setTeamsEnabled] = useState(true);
  const [meetEnabled, setMeetEnabled] = useState(true);

  useEffect(() => {
    fetchProfile();
    loadWhatsAppConfig();
    loadVoIPAndVideoConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  const loadVoIPAndVideoConfig = () => {
    const voipConfig = loadVoIPConfig();
    setVoipProvider(voipConfig.provider);
    setTwilioAccountSid(voipConfig.twilioAccountSid || "");
    setTwilioAuthToken(voipConfig.twilioAuthToken || "");
    setTwilioPhoneNumber(voipConfig.twilioPhoneNumber || "");
    
    const videoConfig = loadVideoConfig();
    setZoomApiKey(videoConfig.zoomApiKey || "");
    setZoomApiSecret(videoConfig.zoomApiSecret || "");
    setTeamsEnabled(videoConfig.teamsEnabled !== false);
    setMeetEnabled(videoConfig.meetEnabled !== false);
  };
  
  const [usingEnvVars, setUsingEnvVars] = useState(false);

  const loadWhatsAppConfig = () => {
    const envVars = isUsingEnvVars();
    setUsingEnvVars(envVars);
    
    const config = getWhatsAppConfig();
    setWhatsappApiKey(config.apiKey || "");
    setWhatsappPhoneNumberId(config.phoneNumberId || "");
    setWhatsappBusinessAccountId(config.businessAccountId || "");
    setWhatsappWebhookToken(config.webhookVerifyToken || "");
    setUseMock(config.useMock !== false && !config.apiKey);
    
    // Test connection if API key exists
    if (config.apiKey && !config.useMock) {
      testWhatsAppConnection(config).then((result) => {
        setWhatsappConnectionStatus(result.success ? "connected" : "failed");
      });
    }
  };

  const fetchProfile = async () => {
    try {
      const { data, error } = await insforgeClient.auth.getCurrentUser();
      if (error || !data?.user) {
        toast({
          title: t('common.error'),
          description: t('settings.failedToLoadProfile'),
          variant: "destructive",
        });
        return;
      }

      setEmail(data.user.email || "");
      if (data.profile) {
        setNickname(data.profile.nickname || "");
        setBio(data.profile.bio || "");
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('settings.failedToLoadProfile');
      console.error("Error fetching profile:", error);
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data, error } = await insforgeClient.auth.setProfile({
        nickname: nickname || undefined,
        bio: bio || undefined,
      });

      if (error) throw error;

      toast({
        title: t('common.success'),
        description: t('settings.profileUpdated'),
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('settings.failedToUpdateProfile');
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <SettingsIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground animate-pulse" />
            <p className="text-muted-foreground">{t('settings.loadingSettings')}</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-8 pb-8">
        {/* Header Section */}
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">{t('settings.title')}</h1>
          <p className="text-muted-foreground">{t('settings.subtitle')}</p>
        </div>

        {/* Settings Cards Grid - Side by Side */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Profile Information Card */}
          <Card className="border shadow-sm">
            <CardHeader className="pb-4 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-primary/10">
                  <User className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-lg font-semibold">{t('settings.profileInformation')}</CardTitle>
                  <CardDescription className="mt-1 text-xs">
                    {t('settings.profileInformationDesc')}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleUpdateProfile} className="space-y-5">
                {/* Email Field */}
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    {t('settings.email')}
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    disabled
                    className="bg-muted/50 cursor-not-allowed h-10"
                  />
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Info className="h-3 w-3" />
                    {t('settings.emailCannotChange')}
                  </p>
                </div>

                {/* Full Name Field */}
                <div className="space-y-2">
                  <Label htmlFor="nickname" className="text-sm font-medium">
                    {t('settings.fullName')}
                  </Label>
                  <Input
                    id="nickname"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder={t('settings.fullNamePlaceholder')}
                    className="h-10"
                  />
                </div>

                {/* Bio Field */}
                <div className="space-y-2">
                  <Label htmlFor="bio" className="text-sm font-medium">
                    {t('settings.bio')}
                  </Label>
                  <Textarea
                    id="bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder={t('settings.bioPlaceholder')}
                    className="min-h-[100px] resize-none"
                  />
                </div>

                <div className="flex justify-end pt-4 border-t">
                  <Button type="submit" disabled={isLoading} className="min-w-[140px]">
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        {t('settings.updating')}
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        {t('settings.updateProfile')}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* WhatsApp Configuration Card */}
          <Card className="border shadow-sm">
            <CardHeader className="pb-4 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-blue-500/10">
                  <MessageSquare className="h-5 w-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-lg font-semibold">{t('settings.whatsappConfig')}</CardTitle>
                  <CardDescription className="mt-1 text-xs">
                    {t('settings.whatsappConfigDesc')}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-5">
              {/* Environment Variables Alert */}
              {usingEnvVars && (
                <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
                    <div className="space-y-1">
                      <p className="font-semibold text-xs text-emerald-900 dark:text-emerald-100">
                        {t('settings.usingEnvVars')}
                      </p>
                      <p className="text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed">
                        {t('settings.usingEnvVarsDesc')}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Mode Toggle */}
              <div className="p-4 rounded-lg bg-muted/30 border">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="useMock" className="text-sm font-medium cursor-pointer">
                      {t('settings.apiMode')}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {useMock ? t('settings.apiModeMockDesc') : t('settings.apiModeProdDesc')}
                    </p>
                  </div>
                  <Button
                    variant={useMock ? "secondary" : "default"}
                    size="sm"
                    onClick={() => {
                      if (!usingEnvVars) {
                        setUseMock(!useMock);
                        if (!useMock) {
                          // Clear API key when switching to mock
                          setWhatsappApiKey("");
                          setWhatsappPhoneNumberId("");
                          setWhatsappBusinessAccountId("");
                          setWhatsappWebhookToken("");
                        }
                      }
                    }}
                    disabled={usingEnvVars}
                    className="min-w-[120px]"
                  >
                    {useMock ? t('tasks.mockMode') : t('tasks.productionMode')}
                  </Button>
                </div>
              </div>

              {/* Production API Configuration */}
              {!useMock && (
                <div className="space-y-4">
                  {/* API Access Token */}
                  <div className="space-y-2">
                    <Label htmlFor="whatsappApiKey" className="text-sm font-medium flex items-center gap-2">
                      <Key className="h-4 w-4 text-muted-foreground" />
                      {t('settings.whatsappAccessToken')} <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="whatsappApiKey"
                      type="password"
                      value={whatsappApiKey}
                      onChange={(e) => setWhatsappApiKey(e.target.value)}
                      placeholder="EAAxxxxxxxxxxxxx"
                      className="font-mono text-sm h-10"
                      disabled={usingEnvVars}
                    />
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Info className="h-3 w-3" />
                      {t('settings.whatsappAccessTokenHint')}
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {/* Phone Number ID */}
                    <div className="space-y-2">
                      <Label htmlFor="whatsappPhoneNumberId" className="text-sm font-medium">
                        {t('settings.phoneNumberId')} <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="whatsappPhoneNumberId"
                        value={whatsappPhoneNumberId}
                        onChange={(e) => setWhatsappPhoneNumberId(e.target.value)}
                        placeholder="123456789012345"
                        className="h-10"
                        disabled={usingEnvVars}
                      />
                      <p className="text-xs text-muted-foreground">
                        {t('settings.phoneNumberIdHint')}
                      </p>
                    </div>

                    {/* Business Account ID */}
                    <div className="space-y-2">
                      <Label htmlFor="whatsappBusinessAccountId" className="text-sm font-medium">
                        {t('settings.businessAccountId')} <span className="text-muted-foreground text-xs">({t('settings.optional')})</span>
                      </Label>
                      <Input
                        id="whatsappBusinessAccountId"
                        value={whatsappBusinessAccountId}
                        onChange={(e) => setWhatsappBusinessAccountId(e.target.value)}
                        placeholder="123456789012345"
                        className="h-10"
                        disabled={usingEnvVars}
                      />
                    </div>
                  </div>

                  {/* Webhook Verify Token */}
                  <div className="space-y-2">
                    <Label htmlFor="whatsappWebhookToken" className="text-sm font-medium">
                      {t('settings.webhookVerifyToken')} <span className="text-muted-foreground text-xs">({t('settings.optional')})</span>
                    </Label>
                    <Input
                      id="whatsappWebhookToken"
                      type="password"
                      value={whatsappWebhookToken}
                      onChange={(e) => setWhatsappWebhookToken(e.target.value)}
                      placeholder="your_secure_token"
                      className="font-mono text-sm h-10"
                      disabled={usingEnvVars}
                    />
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Info className="h-3 w-3" />
                      {t('settings.webhookVerifyTokenHint')}
                    </p>
                  </div>
                </div>
              )}

              {/* Connection Status & Test */}
              {!useMock && (
                <>
                  <div className="p-3.5 rounded-lg bg-muted/30 border">
                    {whatsappConnectionStatus === "connected" && (
                      <div className="flex items-center gap-2.5">
                        <CheckCircle className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-emerald-900 dark:text-emerald-100">
                            {t('settings.connectedToWhatsapp')}
                          </p>
                          <p className="text-xs text-emerald-700 dark:text-emerald-300">
                            {t('settings.connectionWorking')}
                          </p>
                        </div>
                      </div>
                    )}
                    {whatsappConnectionStatus === "failed" && (
                      <div className="flex items-center gap-2.5">
                        <XCircle className="h-4 w-4 text-destructive flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-destructive">
                            {t('settings.connectionFailed')}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {t('settings.checkApiCredentials')}
                          </p>
                        </div>
                      </div>
                    )}
                    {whatsappConnectionStatus === "unknown" && whatsappApiKey && (
                      <div className="flex items-center gap-2.5">
                        <AlertCircle className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <p className="text-sm text-muted-foreground">
                          {t('settings.clickTestConnection')}
                        </p>
                      </div>
                    )}
                    {!whatsappApiKey && (
                      <div className="flex items-center gap-2.5">
                        <Info className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <p className="text-sm text-muted-foreground">
                          {t('settings.enterApiCredentials')}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Test Connection Button */}
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={async () => {
                        setWhatsappTesting(true);
                        const config: WhatsAppConfig = {
                          apiKey: whatsappApiKey,
                          phoneNumberId: whatsappPhoneNumberId,
                          businessAccountId: whatsappBusinessAccountId,
                          webhookVerifyToken: whatsappWebhookToken,
                          useMock: false,
                        };
                        const result = await testWhatsAppConnection(config);
                        setWhatsappConnectionStatus(result.success ? "connected" : "failed");
                        toast({
                          title: result.success ? "Success" : "Error",
                          description: result.message || "Connection test completed",
                          variant: result.success ? "default" : "destructive",
                        });
                        setWhatsappTesting(false);
                      }}
                      disabled={usingEnvVars || !whatsappApiKey || !whatsappPhoneNumberId || whatsappTesting}
                      className="min-w-[140px]"
                    >
                      {whatsappTesting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          {t('settings.testing')}
                        </>
                      ) : (
                        t('settings.testConnection')
                      )}
                    </Button>
                  </div>
                </>
              )}

              {/* Save Configuration Button */}
              <div className="flex justify-end pt-4 border-t">
                <Button
                  type="button"
                  onClick={() => {
                    if (usingEnvVars) {
                      toast({
                        title: t('common.info'),
                        description: t('settings.usingEnvVarsInfo'),
                      });
                      return;
                    }
                    const config: WhatsAppConfig = {
                      apiKey: whatsappApiKey || undefined,
                      phoneNumberId: whatsappPhoneNumberId || undefined,
                      businessAccountId: whatsappBusinessAccountId || undefined,
                      webhookVerifyToken: whatsappWebhookToken || undefined,
                      useMock: useMock || (!whatsappApiKey && !whatsappPhoneNumberId),
                    };
                    saveWhatsAppConfig(config);
                    toast({
                      title: t('common.success'),
                      description: t('settings.configSaved'),
                    });
                    // Reload config
                    loadWhatsAppConfig();
                  }}
                  disabled={usingEnvVars || (!useMock && (!whatsappApiKey || !whatsappPhoneNumberId))}
                  className="min-w-[180px]"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {usingEnvVars ? t('settings.usingEnvVars') : t('settings.saveConfiguration')}
                </Button>
              </div>

              {/* Help Information */}
              <div className="p-3.5 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                <div className="flex items-start gap-2.5">
                  <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  <div className="space-y-2 text-xs">
                    <div>
                      <p className="font-semibold text-blue-900 dark:text-blue-100 mb-1.5">{t('settings.configPriority')}</p>
                      <ol className="list-decimal list-inside space-y-1 text-blue-800 dark:text-blue-200 leading-relaxed">
                        <li>{t('settings.configPriority1')}</li>
                        <li>{t('settings.configPriority2')}</li>
                        <li>{t('settings.configPriority3')}</li>
                      </ol>
                    </div>
                    <div className="pt-2 border-t border-blue-200 dark:border-blue-800">
                      <p className="font-semibold text-blue-900 dark:text-blue-100 mb-1.5">{t('settings.quickSetup')}</p>
                      <ul className="list-disc list-inside space-y-1 text-blue-800 dark:text-blue-200 leading-relaxed">
                        <li><strong>{t('settings.getApiKey')}</strong></li>
                        <li><strong>{t('settings.envVarsSetup')}</strong></li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* VoIP Configuration */}
        <Card className="border shadow-sm">
          <CardHeader className="pb-4 border-b">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-green-500/10">
                <Phone className="h-5 w-5 text-green-600" />
              </div>
              <div className="flex-1">
                <CardTitle className="text-lg font-semibold">{t('settings.voipConfig')}</CardTitle>
                <CardDescription className="mt-1 text-xs">
                  {t('settings.voipConfigDesc')}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-5">
            {/* Mobile Device Info */}
            <div className="p-3.5 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
              <div className="flex items-start gap-2.5">
                <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-blue-900 dark:text-blue-100">
                    {t('settings.voipMobileInfo')}
                  </p>
                  <p className="text-xs text-blue-800 dark:text-blue-200 leading-relaxed">
                    {t('settings.voipMobileInfoDesc')}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="voipProvider" className="text-sm font-medium">
                {t('settings.voipProvider')}
              </Label>
              <select
                id="voipProvider"
                value={voipProvider}
                onChange={(e) => setVoipProvider(e.target.value as 'twilio' | 'vonage' | 'none')}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
              >
                <option value="none">{t('settings.none')}</option>
                <option value="twilio">Twilio</option>
                <option value="vonage">Vonage</option>
              </select>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Info className="h-3 w-3" />
                {t('settings.voipProviderHint')}
              </p>
            </div>

            {voipProvider === 'twilio' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="twilioAccountSid" className="text-sm font-medium flex items-center gap-2">
                    <Key className="h-4 w-4 text-muted-foreground" />
                    {t('settings.twilioAccountSid')} <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="twilioAccountSid"
                    type="password"
                    value={twilioAccountSid}
                    onChange={(e) => setTwilioAccountSid(e.target.value)}
                    placeholder="ACxxxxxxxxxxxxx"
                    className="font-mono text-sm h-10"
                  />
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Info className="h-3 w-3" />
                    {t('settings.twilioAccountSidHint')}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="twilioAuthToken" className="text-sm font-medium">
                    {t('settings.twilioAuthToken')} <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="twilioAuthToken"
                    type="password"
                    value={twilioAuthToken}
                    onChange={(e) => setTwilioAuthToken(e.target.value)}
                    placeholder="your_auth_token"
                    className="font-mono text-sm h-10"
                  />
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Info className="h-3 w-3" />
                    {t('settings.twilioAuthTokenHint')}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="twilioPhoneNumber" className="text-sm font-medium">
                    {t('settings.twilioPhoneNumber')} <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="twilioPhoneNumber"
                    value={twilioPhoneNumber}
                    onChange={(e) => setTwilioPhoneNumber(e.target.value)}
                    placeholder="+1234567890"
                    className="h-10"
                  />
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Info className="h-3 w-3" />
                    {t('settings.twilioPhoneNumberHint')}
                  </p>
                </div>
              </div>
            )}

            {voipProvider === 'none' && (
              <div className="p-3.5 rounded-lg bg-muted/30 border">
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <p className="text-sm text-muted-foreground">
                    {t('settings.voipNotConfigured')}
                  </p>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t">
              <Button
                type="button"
                onClick={() => {
                  const config: VoIPConfig = {
                    provider: voipProvider,
                    twilioAccountSid: voipProvider === 'twilio' ? twilioAccountSid : undefined,
                    twilioAuthToken: voipProvider === 'twilio' ? twilioAuthToken : undefined,
                    twilioPhoneNumber: voipProvider === 'twilio' ? twilioPhoneNumber : undefined,
                  };
                  saveVoIPConfig(config);
                  loadVoIPAndVideoConfig();
                  toast({
                    title: t('common.success'),
                    description: t('settings.voipConfigSaved'),
                  });
                }}
                disabled={voipProvider === 'twilio' && (!twilioAccountSid || !twilioAuthToken || !twilioPhoneNumber)}
                className="min-w-[180px]"
              >
                <Save className="h-4 w-4 mr-2" />
                {t('settings.saveVoIPConfig')}
              </Button>
            </div>

            {/* Help Information */}
            {voipProvider === 'twilio' && (
              <div className="p-3.5 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                <div className="flex items-start gap-2.5">
                  <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  <div className="space-y-2 text-xs">
                    <div>
                      <p className="font-semibold text-blue-900 dark:text-blue-100 mb-1.5">{t('settings.voipQuickSetup')}</p>
                      <ul className="list-disc list-inside space-y-1 text-blue-800 dark:text-blue-200 leading-relaxed">
                        <li><strong>{t('settings.voipGetCredentials')}</strong></li>
                        <li><strong>{t('settings.voipDesktopNote')}</strong></li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Video Conferencing Configuration */}
        <Card className="border shadow-sm">
          <CardHeader className="pb-4 border-b">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-blue-500/10">
                <Video className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <CardTitle className="text-lg font-semibold">{t('settings.videoConfig')}</CardTitle>
                <CardDescription className="mt-1 text-xs">
                  {t('settings.videoConfigDesc')}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-5">
            {/* Zoom Configuration */}
            <div className="space-y-4">
              <h4 className="text-sm font-semibold">{t('settings.zoom')}</h4>
              <div className="space-y-2">
                <Label htmlFor="zoomApiKey" className="text-sm font-medium">
                  {t('settings.zoomApiKey')} <span className="text-muted-foreground text-xs">({t('settings.optional')})</span>
                </Label>
                <Input
                  id="zoomApiKey"
                  type="password"
                  value={zoomApiKey}
                  onChange={(e) => setZoomApiKey(e.target.value)}
                  placeholder="your_zoom_api_key"
                  className="font-mono text-sm h-10"
                />
                <p className="text-xs text-muted-foreground">{t('settings.zoomApiKeyHint')}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="zoomApiSecret" className="text-sm font-medium">
                  {t('settings.zoomApiSecret')} <span className="text-muted-foreground text-xs">({t('settings.optional')})</span>
                </Label>
                <Input
                  id="zoomApiSecret"
                  type="password"
                  value={zoomApiSecret}
                  onChange={(e) => setZoomApiSecret(e.target.value)}
                  placeholder="your_zoom_api_secret"
                  className="font-mono text-sm h-10"
                />
              </div>
            </div>

            {/* Teams & Google Meet */}
            <div className="space-y-4">
              <h4 className="text-sm font-semibold">{t('settings.otherProviders')}</h4>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border">
                <div>
                  <Label htmlFor="teamsEnabled" className="text-sm font-medium cursor-pointer">
                    {t('settings.microsoftTeams')}
                  </Label>
                  <p className="text-xs text-muted-foreground">{t('settings.teamsNoConfig')}</p>
                </div>
                <input
                  id="teamsEnabled"
                  type="checkbox"
                  checked={teamsEnabled}
                  onChange={(e) => setTeamsEnabled(e.target.checked)}
                  className="h-4 w-4"
                />
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border">
                <div>
                  <Label htmlFor="meetEnabled" className="text-sm font-medium cursor-pointer">
                    {t('settings.googleMeet')}
                  </Label>
                  <p className="text-xs text-muted-foreground">{t('settings.meetNoConfig')}</p>
                </div>
                <input
                  id="meetEnabled"
                  type="checkbox"
                  checked={meetEnabled}
                  onChange={(e) => setMeetEnabled(e.target.checked)}
                  className="h-4 w-4"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t">
              <Button
                type="button"
                onClick={() => {
                  saveVideoConfig({
                    zoomApiKey: zoomApiKey || undefined,
                    zoomApiSecret: zoomApiSecret || undefined,
                    teamsEnabled,
                    meetEnabled,
                  });
                  toast({
                    title: t('common.success'),
                    description: t('settings.videoConfigSaved'),
                  });
                }}
                className="min-w-[180px]"
              >
                <Save className="h-4 w-4 mr-2" />
                {t('settings.saveVideoConfig')}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* About & Information Card - Full Width */}
        <Card className="border shadow-sm">
          <CardHeader className="pb-4 border-b">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-purple-500/10">
                <Shield className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <CardTitle className="text-lg font-semibold">{t('settings.about')}</CardTitle>
                <CardDescription className="mt-1 text-xs">{t('settings.aboutDesc')}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{t('settings.version')}</p>
                <p className="text-sm font-semibold">1.0.0</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{t('settings.department')}</p>
                <p className="text-sm font-semibold">Real Time Governance Society (RTGS)</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{t('settings.government')}</p>
                <p className="text-sm font-semibold">Government of India</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Settings;
