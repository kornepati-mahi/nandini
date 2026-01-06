import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle } from "lucide-react";

const Validation = () => {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">Document Validation</h1>
          <p className="text-muted-foreground">
            Automated validation and quality checks for your documents
          </p>
        </div>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Validation Tools</CardTitle>
            <CardDescription>Check document compliance and quality</CardDescription>
          </CardHeader>
          <CardContent className="text-center py-12">
            <CheckCircle className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">
              Validation features will be available after uploading documents
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Validation;
