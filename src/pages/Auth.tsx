import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText } from "lucide-react";
import { getCurrentUser, insforgeClient } from "@/integrations/insforge";
import { useToast } from "@/hooks/use-toast";

const Auth = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");

  useEffect(() => {
    // Check for OAuth callback - handle redirect after OAuth
    const handleOAuthCallback = async () => {
      try {
        // Check if user is authenticated after OAuth redirect
        const { data, error, needsProfile } = await getCurrentUser();

        const errorMessage = typeof error === 'string' ? error : (error as { message?: string })?.message || '';

        if (needsProfile) {
          console.warn('Profile record missing (406). Redirecting to dashboard to trigger auto-creation.');
          navigate("/dashboard");
          return;
        }

        if (errorMessage.includes('404') || errorMessage.includes('relation') || errorMessage.includes('does not exist')) {
          console.warn('Database tables missing. Redirecting to setup...');
          navigate("/dashboard/setup");
          return;
        }

        if (!error && data?.user) {
          // User is authenticated, redirect to dashboard
          toast({
            title: "Success",
            description: `Welcome${data.profile?.nickname ? `, ${data.profile.nickname}` : ''}!`,
          });
          navigate("/dashboard", { replace: true });
          return;
        }
      } catch (err) {
        // User not authenticated, stay on auth page
        console.log('User not authenticated');
      }
    };

    handleOAuthCallback();
  }, [navigate, toast]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data, error } = await insforgeClient.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Welcome back!",
      });
      navigate("/dashboard");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to sign in';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data, error } = await insforgeClient.auth.signUp({
        email,
        password,
      });

      if (error) throw error;

      // Update profile with full name
      if (data?.user?.id && fullName) {
        await insforgeClient.auth.setProfile({
          nickname: fullName,
        });
      }

      toast({
        title: "Success",
        description: "Account created! Redirecting...",
      });
      navigate("/dashboard");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create account';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuthSignIn = async (provider: 'google' | 'github') => {
    try {
      setIsLoading(true);
      const { data, error } = await insforgeClient.auth.signInWithOAuth({
        provider,
        redirectTo: `${window.location.origin}/auth`,
        skipBrowserRedirect: false,
      });

      if (error) throw error;

      if (data?.url) {
        // Redirect to OAuth provider
        window.location.href = data.url;
      }
    } catch (error) {
      setIsLoading(false);
      const errorMessage = error instanceof Error ? error.message : `Failed to sign in with ${provider}`;
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-subtle flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-6 sm:mb-8">
          <FileText className="h-8 w-8 sm:h-10 sm:w-10 text-primary" />
          <span className="text-2xl sm:text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            RTGS Assistant
          </span>
        </Link>

        <Card className="shadow-elegant">
          <CardHeader className="text-center px-4 sm:px-6 pt-6 sm:pt-6">
            <CardTitle className="text-xl sm:text-2xl">Welcome</CardTitle>
            <CardDescription className="text-sm sm:text-base">Sign in to your account or create a new one</CardDescription>
          </CardHeader>
          <CardContent className="px-4 sm:px-6 pb-6">
            <Tabs defaultValue="signin" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin" className="text-sm sm:text-base">Sign In</TabsTrigger>
                <TabsTrigger value="signup" className="text-sm sm:text-base">Sign Up</TabsTrigger>
              </TabsList>

              <TabsContent value="signin">
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signin-email">Email</Label>
                    <Input
                      id="signin-email"
                      type="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signin-password">Password</Label>
                    <Input
                      id="signin-password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? "Signing in..." : "Sign In"}
                  </Button>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-xs sm:text-sm"
                      onClick={() => handleOAuthSignIn('google')}
                      disabled={isLoading}
                    >
                      Google
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-xs sm:text-sm"
                      onClick={() => handleOAuthSignIn('github')}
                      disabled={isLoading}
                    >
                      GitHub
                    </Button>
                  </div>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Full Name</Label>
                    <Input
                      id="signup-name"
                      type="text"
                      placeholder="John Doe"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? "Creating account..." : "Create Account"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Auth;
