import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PenTool } from "lucide-react";

const Drafting = () => {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">AI Drafting Assistant</h1>
          <p className="text-muted-foreground">
            Generate and refine legal documents with AI assistance
          </p>
        </div>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Drafting Tools</CardTitle>
            <CardDescription>Create new documents with AI</CardDescription>
          </CardHeader>
          <CardContent className="text-center py-12">
            <PenTool className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">
              AI drafting features coming soon
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Drafting;
