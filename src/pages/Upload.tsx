import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, ArrowRight } from "lucide-react";

const Upload = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to Documents page which has the upload functionality
    navigate("/dashboard/documents", { replace: true });
  }, [navigate]);

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-8">
        <Card className="shadow-card">
          <CardHeader className="text-center">
            <FileText className="h-16 w-16 mx-auto mb-4 text-primary" />
            <CardTitle className="text-2xl">Redirecting to Documents</CardTitle>
            <CardDescription>
              Document upload functionality is available in the Documents section
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button onClick={() => navigate("/dashboard/documents")}>
              Go to Documents
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Upload;
