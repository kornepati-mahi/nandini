import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FileText, Search, GitCompare, PenTool, CheckCircle, Shield } from "lucide-react";
import { Link } from "react-router-dom";
import { getCurrentUser, insforgeClient } from "@/integrations/insforge";

const Index = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is already authenticated
    getCurrentUser().then(({ data, error, needsProfile }) => {
      const errorMessage = typeof error === 'string' ? error : (error as { message?: string })?.message || '';

      if (needsProfile) {
        navigate("/dashboard");
        return;
      }

      if (errorMessage.includes('404') || errorMessage.includes('relation') || errorMessage.includes('does not exist')) {
        console.warn('Database tables missing. Redirecting to setup...');
        navigate("/dashboard/setup");
        return;
      }

      if (!error && data?.user) {
        // User is logged in, redirect to dashboard
        navigate("/dashboard", { replace: true });
      }
    });
  }, [navigate]);
  const features = [
    {
      icon: FileText,
      title: "Document Analysis",
      description: "AI-powered analysis of legal documents with instant insights and recommendations",
    },
    {
      icon: Search,
      title: "Smart Search & Audit",
      description: "Comprehensive audit trails and intelligent document search capabilities",
    },
    {
      icon: GitCompare,
      title: "Document Comparison",
      description: "Compare multiple documents side-by-side with AI-highlighted differences",
    },
    {
      icon: PenTool,
      title: "AI Drafting Assistant",
      description: "Generate and refine legal documents with advanced AI assistance",
    },
    {
      icon: CheckCircle,
      title: "Validation & Evaluation",
      description: "Automated validation and comprehensive evaluation of document quality",
    },
    {
      icon: Shield,
      title: "Secure & Compliant",
      description: "Enterprise-grade security with full audit trails and compliance tracking",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-subtle">
      {/* Hero Section */}
      <header className="container mx-auto px-4 py-4 sm:py-8">
        <nav className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <FileText className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
            <span className="text-xl sm:text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
              RTGS Assistant
            </span>
          </div>
          <div className="flex gap-2 sm:gap-4 w-full sm:w-auto justify-center sm:justify-end">
            <Button variant="ghost" size="sm" className="text-sm sm:text-base" asChild>
              <Link to="/auth">{t('common.signIn')}</Link>
            </Button>
            <Button size="sm" className="text-sm sm:text-base shadow-elegant" asChild>
              <Link to="/auth">{t('common.getStarted')}</Link>
            </Button>
          </div>
        </nav>
      </header>

      {/* Hero Content */}
      <section className="container mx-auto px-4 py-12 sm:py-24 text-center">
        <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
          <div className="space-y-4">
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold leading-tight tracking-tight">
              <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                AI-Powered
              </span>
              <br />
              <span className="text-foreground">Digital Personal Assistant</span>
            </h1>
            <p className="text-lg sm:text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Enhance productivity and governance efficiency with AI-driven scheduling, document handling, and communication tools for government officers.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
            <Button size="lg" className="w-full sm:w-auto text-base px-8 py-6 shadow-lg hover:shadow-xl transition-shadow" asChild>
              <Link to="/auth">{t('common.getStartedFree')}</Link>
            </Button>
            <Button size="lg" variant="outline" className="w-full sm:w-auto text-base px-8 py-6 border-2" asChild>
              <Link to="/auth">{t('common.viewDemo')}</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="container mx-auto px-4 py-16 sm:py-24">
        <div className="text-center mb-12 sm:mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 tracking-tight">Powerful Features</h2>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
            Everything you need for modern legal document management
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {features.map((feature, index) => (
            <Card
              key={index}
              className="p-8 border-2 hover:border-primary/50 hover:shadow-xl transition-all duration-300 hover:-translate-y-2 group"
            >
              <div className="h-14 w-14 rounded-xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary/20 transition-colors">
                <feature.icon className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
              <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 sm:py-24">
        <Card className="p-8 sm:p-16 text-center bg-gradient-to-br from-primary via-accent to-primary text-white shadow-2xl border-0">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 tracking-tight">{t('common.readyToGetStarted')}</h2>
          <p className="text-lg sm:text-xl mb-8 opacity-95 max-w-2xl mx-auto leading-relaxed">
            {t('index.joinThousands')}
          </p>
          <Button size="lg" variant="secondary" asChild className="shadow-xl hover:shadow-2xl text-base px-8 py-6 font-semibold">
            <Link to="/auth">{t('common.createAccount')}</Link>
          </Button>
        </Card>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-6 sm:py-8 border-t border-border">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
            <span className="text-sm sm:text-base font-semibold">RTGS Assistant</span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground text-center sm:text-left">
            © 2025 RTGS, Government of Andhra Pradesh. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
