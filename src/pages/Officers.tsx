import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  createOfficer, 
  listOfficers, 
  updateOfficer, 
  deleteOfficer, 
  type Officer 
} from "@/integrations/insforge";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Users, Phone, Mail, Trash2, Edit, Save, X, AlertTriangle, Settings } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Link, useNavigate } from "react-router-dom";

const Officers = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tableExists, setTableExists] = useState<boolean | null>(null); // null = unknown, true = exists, false = doesn't exist
  
  // Form state
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [email, setEmail] = useState("");
  const [designation, setDesignation] = useState("");

  const refresh = async () => {
    try {
      const data = await listOfficers();
      setOfficers(data);
      setTableExists(true); // Table exists if we got data (even if empty)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load officers';
      console.error('Error loading officers:', error);
      
      // Check if it's a table not found error
      const errorObj = error as { code?: string; message?: string };
      const isTableError = 
        errorObj.code === '42P01' ||
        errorMessage.includes('does not exist') ||
        errorMessage.includes('relation') ||
        errorMessage.includes('not found') ||
        errorMessage.includes('404');
      
      if (isTableError) {
        setTableExists(false);
        toast({
          title: t('officers.tableNotFound'),
          description: t('officers.tableNotFoundDesc'),
          variant: "destructive",
        });
      } else {
        setTableExists(true); // Assume table exists for other errors
        toast({
          title: t('common.error'),
          description: t('officers.failedToLoad'),
          variant: "destructive",
        });
      }
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast({
        title: t('common.error'),
        description: t('officers.nameRequired'),
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      await createOfficer({
        name: name.trim(),
        role: role.trim() || undefined,
        department: department.trim() || undefined,
        phone_number: phoneNumber.trim() || undefined,
        whatsapp_number: whatsappNumber.trim() || phoneNumber.trim() || undefined,
        email: email.trim() || undefined,
        designation: designation.trim() || undefined,
        is_active: true,
      });

      toast({
        title: t('common.success'),
        description: t('officers.officerAdded'),
      });

      // Reset form
      setName("");
      setRole("");
      setDepartment("");
      setPhoneNumber("");
      setWhatsappNumber("");
      setEmail("");
      setDesignation("");

      await refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('officers.failedToCreate');
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (officer: Officer) => {
    setEditingId(officer.id!);
    setName(officer.name);
    setRole(officer.role || "");
    setDepartment(officer.department || "");
    setPhoneNumber(officer.phone_number || "");
    setWhatsappNumber(officer.whatsapp_number || "");
    setEmail(officer.email || "");
    setDesignation(officer.designation || "");
  };

  const handleUpdate = async () => {
    if (!editingId || !name.trim()) {
      toast({
        title: t('common.error'),
        description: t('officers.nameRequired'),
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      await updateOfficer(editingId, {
        name: name.trim(),
        role: role.trim() || undefined,
        department: department.trim() || undefined,
        phone_number: phoneNumber.trim() || undefined,
        whatsapp_number: whatsappNumber.trim() || phoneNumber.trim() || undefined,
        email: email.trim() || undefined,
        designation: designation.trim() || undefined,
      });

      toast({
        title: t('common.success'),
        description: t('officers.officerUpdated'),
      });

      setEditingId(null);
      setName("");
      setRole("");
      setDepartment("");
      setPhoneNumber("");
      setWhatsappNumber("");
      setEmail("");
      setDesignation("");

      await refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('officers.failedToUpdate');
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setName("");
    setRole("");
    setDepartment("");
    setPhoneNumber("");
    setWhatsappNumber("");
    setEmail("");
    setDesignation("");
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('officers.deleteConfirm'))) {
      return;
    }

    try {
      await deleteOfficer(id);
      toast({
        title: t('common.success'),
        description: t('officers.officerDeleted'),
      });
      await refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('officers.failedToDelete');
      toast({
        title: t('common.error'),
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">{t('officers.title')}</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            {t('officers.subtitle')}
          </p>
        </div>

        {/* Show alert if table doesn't exist */}
        {tableExists === false && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>{t('officers.tableNotFound')}</AlertTitle>
            <AlertDescription>
              {t('officers.tableNotFoundDesc')}
              <br />
              <strong>{t('officers.tableNotFoundSteps')}</strong>
              <ol className="list-decimal list-inside mt-2 space-y-1">
                <li>{t('officers.step1')}</li>
                <li>{t('officers.step2')}</li>
                <li>{t('officers.step3')}</li>
                <li>{t('officers.step4')}</li>
                <li>{t('officers.step5')}</li>
              </ol>
              <p className="mt-2 text-xs">
                {t('officers.seeInstructions')}
              </p>
              <div className="mt-3">
                <Link to="/dashboard/setup">
                  <Button variant="outline" size="sm">
                    <Settings className="h-4 w-4 mr-2" />
                    {t('officers.goToSetup')}
                  </Button>
                </Link>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              {editingId ? t('officers.editOfficer') : t('officers.addNewOfficer')}
            </CardTitle>
            <CardDescription>
              {t('officers.addOfficerDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={editingId ? handleUpdate : handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">{t('officers.name')} *</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('officers.name')}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">{t('officers.role')}</Label>
                  <Input
                    id="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder={t('officers.role')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">{t('officers.department')}</Label>
                  <Input
                    id="department"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder={t('officers.department')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="designation">{t('officers.designation')}</Label>
                  <Input
                    id="designation"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder={t('officers.designation')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">{t('officers.phoneNumber')}</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="whatsapp">{t('officers.whatsappNumber')} *</Label>
                  <Input
                    id="whatsapp"
                    type="tel"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    {t('officers.whatsappNumberHint')}
                  </p>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="email">{t('officers.email')}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('officers.email')}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={loading}>
                  {editingId ? (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      {t('officers.updateOfficer')}
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4 mr-2" />
                      {t('officers.addOfficer')}
                    </>
                  )}
                </Button>
                {editingId && (
                  <Button type="button" variant="outline" onClick={handleCancelEdit}>
                    <X className="h-4 w-4 mr-2" />
                    {t('common.cancel')}
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              {t('officers.officersList')} ({officers.length})
            </CardTitle>
            <CardDescription>{t('officers.officersListDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {officers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>{t('officers.noOfficers')}</p>
                </div>
              ) : (
                officers.map((officer) => (
                  <div
                    key={officer.id}
                    className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-4 p-4 rounded-lg border hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h3 className="font-semibold break-words">{officer.name}</h3>
                        {officer.role && (
                          <Badge variant="outline" className="flex-shrink-0">
                            {officer.role}
                          </Badge>
                        )}
                        {officer.department && (
                          <Badge variant="secondary" className="flex-shrink-0">
                            {officer.department}
                          </Badge>
                        )}
                      </div>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        {officer.whatsapp_number && (
                          <div className="flex items-center gap-1">
                            <Phone className="h-4 w-4 flex-shrink-0" />
                            <span className="break-words">{t('officers.whatsappNumber')}: {officer.whatsapp_number}</span>
                          </div>
                        )}
                        {officer.phone_number && officer.phone_number !== officer.whatsapp_number && (
                          <div className="flex items-center gap-1">
                            <Phone className="h-4 w-4 flex-shrink-0" />
                            <span className="break-words">{t('officers.phoneNumber')}: {officer.phone_number}</span>
                          </div>
                        )}
                        {officer.email && (
                          <div className="flex items-center gap-1">
                            <Mail className="h-4 w-4 flex-shrink-0" />
                            <span className="break-words">{officer.email}</span>
                          </div>
                        )}
                        {officer.designation && (
                          <div className="text-xs break-words">{t('officers.designation')}: {officer.designation}</div>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 sm:ml-4 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(officer)}
                        disabled={editingId !== null}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        {t('common.edit')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(officer.id!)}
                        disabled={editingId !== null}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Officers;

