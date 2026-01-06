import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createMessage, listMessages, subscribeToTable, Message } from "@/integrations/insforge";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare, Send, Paperclip, Phone, Video, MoreVertical, Shield, Lock, Zap } from "lucide-react";
import { insforgeClient } from "@/integrations/insforge";
import {
  initiateVoiceCall,
  createZoomMeeting,
  createTeamsMeeting,
  createGoogleMeetLink,
  loadVoIPConfig,
  loadVideoConfig,
} from "@/integrations/voip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Chat = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [recipientId, setRecipientId] = useState<string | undefined>();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const refresh = async () => {
    try {
      const data = await listMessages(recipientId);
      setMessages(data);
      setTimeout(scrollToBottom, 100);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load messages';
      console.error('Error loading messages:', error);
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
    const unsubscribe = subscribeToTable('messages', (payload) => {
      if (payload.data) {
        console.log('[Chat] Messages updated:', payload.data.length);
        setMessages(payload.data as Message[]);
        setTimeout(scrollToBottom, 100);
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipientId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const send = async () => {
    if (!text.trim()) {
      toast({
        title: "Error",
        description: "Please enter a message",
        variant: "destructive",
      });
      return;
    }
    
    setLoading(true);
    try {
      // Verify authentication before sending
      const { data: userData, error: authError } = await insforgeClient.auth.getCurrentUser();
      if (authError || !userData?.user?.id) {
        toast({
          title: "Authentication Error",
          description: "Please sign in to send messages. Your session may have expired.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      await createMessage({
        content: text.trim(),
        recipient_id: recipientId,
        message_type: "text",
      });
      
      setText("");
      await refresh();
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to send message';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    try {
      setLoading(true);
      
      // Verify authentication before upload
      const { data: userData, error: authError } = await insforgeClient.auth.getCurrentUser();
      if (authError || !userData?.user?.id) {
        toast({
          title: "Authentication Error",
          description: "Please sign in to upload files. Your session may have expired.",
          variant: "destructive",
        });
        return;
      }
      
      // Upload to storage
      const fileName = `${Date.now()}-${file.name}`;
      const bucket = file.type.startsWith('image/') ? 'chat-attachments' : 'documents';
      
      // Upload with proper error handling
      const { data: uploadData, error: uploadError } = await insforgeClient.storage
        .from(bucket)
        .upload(fileName, file);

      if (uploadError) {
        console.error('Storage upload error:', uploadError);
        // Check for authentication errors
        if (uploadError.message?.includes('token') || 
            uploadError.message?.includes('auth') || 
            uploadError.message?.includes('credentials') ||
            uploadError.statusCode === 401) {
          toast({
            title: "Authentication Error",
            description: "Your session expired. Please sign in again.",
            variant: "destructive",
          });
          return;
        }
        throw uploadError;
      }

      // Create message with attachment
      await createMessage({
        content: file.name,
        attachment_url: uploadData.url,
        attachment_type: file.type,
        message_type: file.type.startsWith('image/') ? 'image' : 'document',
        recipient_id: recipientId,
      });

      toast({
        title: "Success",
        description: "File uploaded and sent",
      });
      
      await refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload file';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const [currentUserId, setCurrentUserId] = useState<string | undefined>();
  const [recipientPhone, setRecipientPhone] = useState<string>("");
  const [voipConfig, setVoipConfig] = useState(loadVoIPConfig());
  const [videoConfig, setVideoConfig] = useState(loadVideoConfig());

  useEffect(() => {
    insforgeClient.auth.getCurrentUser().then(({ data }) => {
      setCurrentUserId(data?.user?.id);
    });
    // Load configs
    setVoipConfig(loadVoIPConfig());
    setVideoConfig(loadVideoConfig());
  }, []);

  const handleVoiceCall = async () => {
    if (!recipientPhone.trim()) {
      toast({
        title: t('chat.error'),
        description: t('chat.enterPhoneNumber'),
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const result = await initiateVoiceCall(voipConfig, recipientPhone);
      if (result.success) {
        if (result.action === 'opened_dialer') {
          toast({
            title: t('chat.success'),
            description: t('chat.dialerOpened'),
          });
        } else {
          toast({
            title: t('chat.success'),
            description: t('chat.callInitiated'),
          });
        }
      } else {
        toast({
          title: t('chat.error'),
          description: result.error || t('chat.callFailed'),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: t('chat.error'),
        description: error instanceof Error ? error.message : t('chat.callFailed'),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // One-tap video conferencing - automatically selects best available provider
  const handleOneTapVideoCall = async () => {
    setLoading(true);
    try {
      let result;
      let provider: 'zoom' | 'teams' | 'meet' = 'meet';
      
      // Auto-select best available provider (priority: Zoom > Teams > Meet)
      // Default to Google Meet if nothing is configured (it works without API keys)
      if (videoConfig.zoomApiKey && videoConfig.zoomApiSecret) {
        provider = 'zoom';
        result = await createZoomMeeting({
          zoomApiKey: videoConfig.zoomApiKey,
          zoomApiSecret: videoConfig.zoomApiSecret,
        });
      } else if (videoConfig.teamsEnabled !== false) {
        // Teams enabled by default
        provider = 'teams';
        result = await createTeamsMeeting();
      } else if (videoConfig.meetEnabled !== false) {
        // Meet enabled by default
        provider = 'meet';
        result = await createGoogleMeetLink();
      } else {
        // Fallback to Google Meet if all else fails
        provider = 'meet';
        result = await createGoogleMeetLink();
      }

      if (result.success && result.meetingUrl) {
        // Open meeting immediately in new tab (one-tap behavior)
        window.open(result.meetingUrl, '_blank');
        // Automatically send meeting link as message
        await createMessage({
          content: `${t('chat.videoMeetingCreated')} (${provider}): ${result.meetingUrl}`,
          message_type: 'text',
          recipient_id: recipientId,
        });
        await refresh();
        toast({
          title: t('chat.success'),
          description: t('chat.meetingStarted'),
        });
      } else {
        toast({
          title: t('chat.error'),
          description: result.error || t('chat.meetingFailed'),
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error in one-tap video call:', error);
      toast({
        title: t('chat.error'),
        description: error instanceof Error ? error.message : t('chat.meetingFailed'),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVideoCall = async (provider: 'zoom' | 'teams' | 'meet') => {
    setLoading(true);
    try {
      let result;
      if (provider === 'zoom') {
        result = await createZoomMeeting({
          zoomApiKey: videoConfig.zoomApiKey,
          zoomApiSecret: videoConfig.zoomApiSecret,
        });
      } else if (provider === 'teams') {
        result = await createTeamsMeeting();
      } else {
        result = await createGoogleMeetLink();
      }

      if (result.success && result.meetingUrl) {
        // Open meeting in new tab
        window.open(result.meetingUrl, '_blank');
        // Send meeting link as message
        await createMessage({
          content: `${t('chat.videoMeetingCreated')} (${provider}): ${result.meetingUrl}`,
          message_type: 'text',
          recipient_id: recipientId,
        });
        await refresh();
        toast({
          title: t('chat.success'),
          description: t('chat.meetingLinkCreated'),
        });
      } else {
        toast({
          title: t('chat.error'),
          description: result.error || t('chat.meetingFailed'),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: t('chat.error'),
        description: error instanceof Error ? error.message : t('chat.meetingFailed'),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold">{t('chat.title')}</h1>
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-green-100 dark:bg-green-900/30 border border-green-300 dark:border-green-700">
              <Shield className="h-4 w-4 text-green-600 dark:text-green-400" />
              <span className="text-xs font-medium text-green-700 dark:text-green-300">{t('chat.encrypted')}</span>
            </div>
          </div>
          <p className="text-sm sm:text-base text-muted-foreground">
            {t('chat.subtitle')} {t('chat.secureNote')}
          </p>
        </div>

        {/* Communication Tools */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {/* VoIP Calling (Internet-based) */}
          <Card className="border-2 hover:border-primary/50 transition-all">
            <CardContent className="pt-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Phone className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-sm">{t('chat.voipCall')}</h3>
                  <span className="text-xs text-muted-foreground ml-auto">({t('chat.internetBased')})</span>
                </div>
                <Input
                  placeholder={t('chat.phoneNumberPlaceholder')}
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  type="tel"
                  className="h-9 text-sm"
                />
                <Button
                  onClick={handleVoiceCall}
                  disabled={loading || !recipientPhone.trim()}
                  className="w-full"
                  size="sm"
                >
                  <Phone className="h-4 w-4 mr-2" />
                  {t('chat.call')}
                </Button>
                {voipConfig.provider === 'none' && (
                  <p className="text-xs text-muted-foreground">{t('chat.configureVoIP')} ({t('chat.demoMode')})</p>
                )}
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Lock className="h-3 w-3" />
                  {t('chat.secureCall')}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* One-Tap Video Conferencing */}
          <Card className="border-2 hover:border-primary/50 transition-all">
            <CardContent className="pt-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Video className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-sm">{t('chat.videoCall')}</h3>
                  <Zap className="h-3 w-3 text-yellow-500 ml-auto" title={t('chat.oneTap')} />
                </div>
                {/* One-Tap Button - Automatically selects best provider */}
                <Button
                  onClick={handleOneTapVideoCall}
                  disabled={loading || (!videoConfig.zoomApiKey && videoConfig.teamsEnabled === false && videoConfig.meetEnabled === false)}
                  className="w-full"
                  size="sm"
                >
                  <Video className="h-4 w-4 mr-2" />
                  {t('chat.joinMeeting')}
                </Button>
                {/* Advanced: Manual provider selection */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="w-full" size="sm" disabled={loading}>
                      <MoreVertical className="h-4 w-4 mr-2" />
                      {t('chat.chooseProvider')}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {videoConfig.zoomApiKey && (
                      <DropdownMenuItem onClick={() => handleVideoCall('zoom')}>
                        <Video className="h-4 w-4 mr-2" />
                        {t('chat.zoom')}
                      </DropdownMenuItem>
                    )}
                    {videoConfig.teamsEnabled && (
                      <DropdownMenuItem onClick={() => handleVideoCall('teams')}>
                        <Video className="h-4 w-4 mr-2" />
                        {t('chat.teams')}
                      </DropdownMenuItem>
                    )}
                    {videoConfig.meetEnabled && (
                      <DropdownMenuItem onClick={() => handleVideoCall('meet')}>
                        <Video className="h-4 w-4 mr-2" />
                        {t('chat.googleMeet')}
                      </DropdownMenuItem>
                    )}
                    {!videoConfig.zoomApiKey && !videoConfig.teamsEnabled && !videoConfig.meetEnabled && (
                      <DropdownMenuItem disabled>
                        <span className="text-xs text-muted-foreground">{t('chat.configureVideo')}</span>
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions Info */}
          <Card className="border-2 bg-muted/30">
            <CardContent className="pt-6">
              <div className="space-y-2">
                <h3 className="font-semibold text-sm">{t('chat.quickActions')}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t('chat.quickActionsDesc')}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-2"
                  onClick={() => window.location.href = '/dashboard/settings'}
                >
                  {t('chat.configureSettings')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              {t('chat.messages')}
            </CardTitle>
            <CardDescription>{t('chat.messagesDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-96 overflow-auto border rounded-lg p-3 sm:p-4 space-y-3 bg-muted/30">
              {messages.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-sm sm:text-base">{t('chat.noMessages')}</p>
                </div>
              ) : (
                messages.map((m) => {
                  const isOwn = m.user_id === currentUserId;
                  return (
                    <div
                      key={m.id}
                      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[70%] rounded-lg p-2 sm:p-3 ${
                          isOwn
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted'
                        }`}
                      >
                        {m.message_type === 'image' && m.attachment_url && (
                          <img
                            src={m.attachment_url}
                            alt="Attachment"
                            className="max-w-full h-auto rounded mb-2"
                          />
                        )}
                        {m.message_type === 'document' && m.attachment_url && (
                          <div className="mb-2">
                            <a
                              href={m.attachment_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm underline"
                            >
                              📎 {m.content}
                            </a>
                          </div>
                        )}
                        {m.message_type === 'text' && (
                          <p className="text-sm break-words">{m.content}</p>
                        )}
                        <p className={`text-xs mt-1 ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                          {m.created_at ? new Date(m.created_at).toLocaleTimeString() : ''}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>
            
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                id="message-input"
                name="message-input"
                placeholder={t('chat.typeMessage')}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                disabled={loading}
                className="flex-1"
              />
              <div className="flex gap-2">
                <label>
                  <input
                    id="file-attachment"
                    name="file-attachment"
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file);
                      // Reset input to allow selecting same file again
                      e.target.value = '';
                    }}
                    accept="image/*,.pdf,.doc,.docx"
                    disabled={loading}
                  />
                  <Button type="button" variant="outline" size="icon" disabled={loading} className="flex-shrink-0">
                    <Paperclip className="h-4 w-4" />
                  </Button>
                </label>
                <Button onClick={send} disabled={loading || !text.trim()} className="flex-shrink-0">
                  <Send className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">{loading ? t('chat.sending') : t('chat.send')}</span>
                  <span className="sm:hidden">{loading ? "..." : t('chat.send')}</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Chat;
