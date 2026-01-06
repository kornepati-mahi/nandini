import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Search } from "lucide-react";

const Analysis = () => {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">Document Analysis</h1>
          <p className="text-muted-foreground">
            AI-powered analysis and insights for your documents
          </p>
        </div>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Analysis Tools</CardTitle>
            <CardDescription>Select a document to begin analysis</CardDescription>
          </CardHeader>
          <CardContent className="text-center py-12">
            <Search className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">
              Analysis features will be available after uploading documents
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Analysis;
