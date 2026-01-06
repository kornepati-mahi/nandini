import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  checkAllTables,
  getTableSQL,
  getAllTablesSQL,
  getAddMissingColumnsSQL,
  copySQLToClipboard,
  type TableStatus
} from "@/integrations/table-setup";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, Copy, Database, ExternalLink, RefreshCw } from "lucide-react";

const TableSetup = () => {
  const { toast } = useToast();
  const [tables, setTables] = useState<TableStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedTable, setCopiedTable] = useState<string | null>(null);

  const checkTables = async () => {
    setLoading(true);
    try {
      const statuses = await checkAllTables();
      setTables(statuses);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to check tables';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkTables();
  }, []);

  const handleCopySQL = async (tableName: string) => {
    const sql = getTableSQL(tableName);
    const success = await copySQLToClipboard(sql);

    if (success) {
      setCopiedTable(tableName);
      toast({
        title: "Copied!",
        description: `SQL for ${tableName} table copied to clipboard`,
      });
      setTimeout(() => setCopiedTable(null), 2000);
    } else {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleCopyAllSQL = async () => {
    const sql = getAllTablesSQL();
    const success = await copySQLToClipboard(sql);

    if (success) {
      toast({
        title: "Copied!",
        description: "All SQL statements copied to clipboard",
      });
    } else {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleCopyMissingColumnsSQL = async () => {
    const sql = getAddMissingColumnsSQL();
    const success = await copySQLToClipboard(sql);

    if (success) {
      toast({
        title: "Copied!",
        description: "SQL to add missing columns copied to clipboard",
      });
    } else {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const allTablesExist = tables.length > 0 && tables.every(t => t.exists);
  const missingTables = tables.filter(t => !t.exists);

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">Database Setup</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Check and create required database tables in Insforge
          </p>
        </div>

        {allTablesExist && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertTitle>All Tables Ready</AlertTitle>
            <AlertDescription>
              All required tables exist in your Insforge database. You're all set!
            </AlertDescription>
          </Alert>
        )}

        {missingTables.length > 0 && (
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertTitle>Missing Tables - Action Required!</AlertTitle>
            <AlertDescription className="space-y-3">
              <div>
                <strong>{missingTables.length} table(s) need to be created:</strong> {missingTables.map(t => t.name).join(', ')}
              </div>
              <div className="bg-destructive/10 p-3 rounded border border-destructive/20">
                <strong className="text-sm font-semibold">Quick Fix (3 Steps):</strong>
                <ol className="list-decimal list-inside mt-2 space-y-1 text-sm">
                  <li>Click "Copy All SQL" button below</li>
                  <li>Open Insforge Dashboard (click button below)</li>
                  <li>Paste SQL in SQL Editor and execute</li>
                </ol>
              </div>
              <div className="text-xs text-muted-foreground">
                See <code className="bg-destructive/20 px-1 rounded">STEP_BY_STEP_FIX.md</code> for detailed instructions.
              </div>
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Table Status
                </CardTitle>
                <CardDescription>Check which tables exist in your Insforge database</CardDescription>
              </div>
              <Button onClick={checkTables} disabled={loading} variant="outline" size="sm">
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {tables.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Click "Refresh" to check table status</p>
                </div>
              ) : (
                tables.map((table) => (
                  <div
                    key={table.name}
                    className="flex items-center justify-between p-4 rounded-lg border"
                  >
                    <div className="flex items-center gap-3">
                      {table.exists ? (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-600" />
                      )}
                      <div>
                        <div className="font-semibold">{table.name}</div>
                        {table.error && (
                          <div className="text-xs text-muted-foreground">{table.error}</div>
                        )}
                      </div>
                    </div>
                    <Badge variant={table.exists ? 'default' : 'destructive'}>
                      {table.exists ? 'Exists' : 'Missing'}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {missingTables.length > 0 && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Create Missing Tables</CardTitle>
                <CardDescription>
                  Copy the SQL and run it in your Insforge Dashboard SQL Editor
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Button onClick={handleCopyAllSQL} variant="outline">
                    <Copy className="h-4 w-4 mr-2" />
                    Copy All SQL
                  </Button>
                  <Button
                    onClick={() => window.open('https://6vavpf5z.us-west.insforge.app', '_blank')}
                    variant="outline"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Open Insforge Dashboard
                  </Button>
                </div>

                <div className="space-y-3">
                  {missingTables.map((table) => (
                    <Card key={table.name}>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">{table.name} Table</CardTitle>
                          <Button
                            onClick={() => handleCopySQL(table.name)}
                            variant="outline"
                            size="sm"
                          >
                            <Copy className="h-4 w-4 mr-2" />
                            {copiedTable === table.name ? 'Copied!' : 'Copy SQL'}
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <pre className="bg-muted p-3 rounded text-xs overflow-x-auto">
                          <code>{getTableSQL(table.name)}</code>
                        </pre>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <div className="pt-4 border-t">
                  <h3 className="font-semibold text-lg mb-2">Add Missing Columns to Existing Tables</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    If your <code className="bg-muted px-1 rounded">tasks</code>, <code className="bg-muted px-1 rounded">meetings</code>, or <code className="bg-muted px-1 rounded">documents</code> tables already exist but are missing new columns (like <code className="bg-muted px-1 rounded">sla_deadline</code>), use this SQL to add them.
                  </p>
                  <div className="flex gap-2">
                    <Button onClick={handleCopyMissingColumnsSQL} variant="outline">
                      <Copy className="h-4 w-4 mr-2" />
                      Copy Missing Columns SQL
                    </Button>
                    <Button
                      onClick={() => window.open('https://6vavpf5z.us-west.insforge.app', '_blank')}
                      variant="outline"
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Open Insforge Dashboard
                    </Button>
                  </div>
                </div>

                <Alert>
                  <AlertTitle>📋 Step-by-Step Instructions</AlertTitle>
                  <AlertDescription>
                    <div className="space-y-3">
                      <div className="bg-muted/50 p-3 rounded border">
                        <strong className="text-sm font-semibold">Step 1: Copy SQL</strong>
                        <p className="text-sm mt-1">Click "Copy All SQL" button above to copy all SQL statements</p>
                      </div>
                      <div className="bg-muted/50 p-3 rounded border">
                        <strong className="text-sm font-semibold">Step 2: Open Insforge Dashboard</strong>
                        <p className="text-sm mt-1">Click "Open Insforge Dashboard" button above, or go to: <code className="bg-muted px-1 rounded">https://6vavpf5z.us-west.insforge.app</code></p>
                      </div>
                      <div className="bg-muted/50 p-3 rounded border">
                        <strong className="text-sm font-semibold">Step 3: Execute SQL</strong>
                        <ol className="list-decimal list-inside mt-1 space-y-1 text-sm">
                          <li>Navigate to <strong>SQL Editor</strong> (Database section)</li>
                          <li>Paste the SQL (Ctrl+V or Cmd+V)</li>
                          <li>Click <strong>"Run"</strong> or <strong>"Execute"</strong> button</li>
                          <li>Wait for success message</li>
                        </ol>
                      </div>
                      <div className="bg-muted/50 p-3 rounded border">
                        <strong className="text-sm font-semibold">Step 4: Verify</strong>
                        <p className="text-sm mt-1">Click "Refresh" button above to verify all tables are created ✅</p>
                      </div>
                      <div className="text-xs text-muted-foreground pt-2 border-t">
                        <strong>Note:</strong> If you get errors about missing columns (like <code className="bg-muted px-1 rounded">sla_deadline</code>), click "Copy Missing Columns SQL" above.
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default TableSetup;

