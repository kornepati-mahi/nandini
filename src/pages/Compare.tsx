import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GitCompare } from "lucide-react";

const Compare = () => {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">Document Comparison</h1>
          <p className="text-muted-foreground">
            Compare multiple documents side-by-side with AI assistance
          </p>
        </div>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Comparison Tools</CardTitle>
            <CardDescription>Select documents to compare</CardDescription>
          </CardHeader>
          <CardContent className="text-center py-12">
            <GitCompare className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">
              Comparison features will be available after uploading documents
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Compare;
