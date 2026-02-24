import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { 
  User, 
  Lock, 
  AlertTriangle, 
  Settings, 
  Building2 
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn, normalizePhoneNumber } from "@/lib/utils";

type AccountSection = "personal" | "business" | "password" | "delete" | "preferences";

interface Profile {
  full_name: string | null;
  email: string;
  phone: string | null;
  company_name: string | null;
  company_vat: string | null;
}

const Account = () => {
  const { user } = useAuth();
  const { t } = useTranslation('portal');
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<AccountSection>("personal");
  const [isLoading, setIsLoading] = useState(false);
  const [profile, setProfile] = useState<Profile>({
    full_name: "",
    email: "",
    phone: "",
    company_name: "",
    company_vat: "",
  });

  // Form states
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyVat, setCompanyVat] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (user) {
      loadProfile();
    }
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error) throw error;

      if (data) {
        setProfile(data);
        const nameParts = (data.full_name || "").split(" ");
        setFirstName(nameParts[0] || "");
        setLastName(nameParts.slice(1).join(" ") || "");
        setPhone(data.phone || "");
        setCompanyName(data.company_name || "");
        setCompanyVat(data.company_vat || "");
      }
    } catch (error) {
      console.error("Error loading profile:", error);
    }
  };

  const handleUpdateProfile = async () => {
    if (!user) return;
    setIsLoading(true);

    try {
      const fullName = `${firstName} ${lastName}`.trim();
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName,
          phone: normalizePhoneNumber(phone),
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) throw error;
      toast.success(t('profileUpdated'));
      loadProfile();
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error(t('profileUpdateFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  const isValidVat = (vat: string): boolean => {
    const trimmed = vat.trim();
    return trimmed.length >= 8 && /^[A-Za-z]{2}/.test(trimmed);
  };

  const handleUpdateBusiness = async () => {
    if (!user) return;
    setIsLoading(true);

    try {
      const vatTrimmed = companyVat.trim();
      const hasBusiness = !!(companyName && vatTrimmed && isValidVat(vatTrimmed));

      if (vatTrimmed && !isValidVat(vatTrimmed)) {
        toast.error("BTW-nummer moet beginnen met 2 letters en minimaal 8 tekens bevatten (bv. BE0123456789)");
        setIsLoading(false);
        return;
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          company_name: companyName || null,
          company_vat: vatTrimmed || null,
          is_business_account: hasBusiness,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) throw error;
      toast.success(t('businessInfoUpdated'));
      loadProfile();
    } catch (error) {
      console.error("Error updating business info:", error);
      toast.error(t('businessInfoUpdateFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast.error(t('passwordMismatch'));
      return;
    }

    if (newPassword.length < 6) {
      toast.error(t('passwordMinLength'));
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;
      toast.success(t('passwordUpdated'));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error("Error changing password:", error);
      toast.error(t('passwordUpdateFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  const menuItems = [
    {
      id: "personal" as const,
      icon: User,
      title: t('personalInfo'),
      description: t('personalInfoDesc'),
    },
    {
      id: "business" as const,
      icon: Building2,
      title: t('businessInfo'),
      description: t('businessInfoDesc'),
    },
    {
      id: "preferences" as const,
      icon: Settings,
      title: t('preferences'),
      description: t('preferencesDesc'),
      link: "/portal/preferences",
    },
    {
      id: "password" as const,
      icon: Lock,
      title: t('changePassword'),
      description: t('changePasswordDesc'),
    },
    {
      id: "delete" as const,
      icon: AlertTriangle,
      title: t('deleteAccount'),
      description: t('deleteAccountDesc'),
      danger: true,
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-24">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-[320px_1fr] gap-8 max-w-5xl mx-auto">
            {/* Sidebar */}
            <Card className="h-fit">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                    <Settings className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-foreground">{t('settings')}</h2>
                    <p className="text-sm text-muted-foreground">{t('accountOptions')}</p>
                  </div>
                </div>

                <nav className="space-y-1">
                  {menuItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        if ('link' in item && item.link) {
                          navigate(item.link);
                        } else {
                          setActiveSection(item.id);
                        }
                      }}
                      className={cn(
                        "w-full flex items-start gap-3 p-3 rounded-lg text-left transition-all",
                        activeSection === item.id
                          ? "bg-foreground text-background"
                          : item.danger
                          ? "hover:bg-destructive/10 text-destructive"
                          : "hover:bg-muted text-foreground"
                      )}
                    >
                      <div
                        className={cn(
                          "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0",
                          activeSection === item.id
                            ? "bg-background/20"
                            : item.danger
                            ? "bg-destructive/10"
                            : "bg-muted"
                        )}
                      >
                        <item.icon
                          className={cn(
                            "w-4 h-4",
                            activeSection === item.id
                              ? "text-background"
                              : item.danger
                              ? "text-destructive"
                              : "text-muted-foreground"
                          )}
                        />
                      </div>
                      <div>
                        <span
                          className={cn(
                            "font-medium block",
                            item.danger && activeSection !== item.id && "text-destructive"
                          )}
                        >
                          {item.title}
                        </span>
                        <span
                          className={cn(
                            "text-sm",
                            activeSection === item.id
                              ? "text-background/70"
                              : item.danger
                              ? "text-destructive/70"
                              : "text-muted-foreground"
                          )}
                        >
                          {item.description}
                        </span>
                      </div>
                    </button>
                  ))}
                </nav>
              </CardContent>
            </Card>

            {/* Content Area */}
            <Card>
              <CardContent className="p-8">
                {/* Personal Information */}
                {activeSection === "personal" && (
                  <div>
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                        <User className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-foreground">
                          {t('personalInfo')}
                        </h2>
                        <p className="text-muted-foreground">
                          {t('personalInfoDesc')}
                        </p>
                      </div>
                    </div>

                    <Separator className="my-6" />

                    <div className="space-y-6">
                      <div>
                        <h3 className="text-lg font-medium text-foreground mb-1">
                          {t('updateProfileInfo')}
                        </h3>
                        <p className="text-sm text-muted-foreground mb-6">
                          {t('changeAccountData')}
                        </p>

                        <div className="grid md:grid-cols-2 gap-4 mb-4">
                          <div className="space-y-2">
                            <Label htmlFor="firstName">{t('firstName')}</Label>
                            <Input
                              id="firstName"
                              value={firstName}
                              onChange={(e) => setFirstName(e.target.value)}
                              placeholder="Voornaam"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="lastName">{t('lastName')}</Label>
                            <Input
                              id="lastName"
                              value={lastName}
                              onChange={(e) => setLastName(e.target.value)}
                              placeholder="Achternaam"
                            />
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 mb-6">
                          <div className="space-y-2">
                            <Label htmlFor="email">{t('emailAddress')}</Label>
                            <Input
                              id="email"
                              type="email"
                              value={user?.email || ""}
                              disabled
                              className="bg-muted"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="phone">{t('phoneNumber')}</Label>
                            <Input
                              id="phone"
                              type="tel"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              onBlur={(e) => setPhone(normalizePhoneNumber(e.target.value))}
                              placeholder="+32 470 12 34 56"
                            />
                          </div>
                        </div>

                        <Button
                          onClick={handleUpdateProfile}
                          disabled={isLoading}
                          className="w-full"
                        >
                          {t('updateProfile')}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Business Information */}
                {activeSection === "business" && (
                  <div>
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-foreground">
                          {t('businessInfo')}
                        </h2>
                        <p className="text-muted-foreground">
                          {t('businessInfoDesc')}
                        </p>
                      </div>
                    </div>

                    <Separator className="my-6" />

                    <div className="space-y-6">
                      <div>
                        <h3 className="text-lg font-medium text-foreground mb-1">
                          {t('companyDetails')}
                        </h3>
                        <p className="text-sm text-muted-foreground mb-6">
                          {t('companyDetailsUsage')}
                        </p>

                        <div className="space-y-4 mb-6">
                          <div className="space-y-2">
                            <Label htmlFor="companyName">{t('companyName')}</Label>
                            <Input
                              id="companyName"
                              value={companyName}
                              onChange={(e) => setCompanyName(e.target.value)}
                              placeholder="Uw bedrijfsnaam"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="companyVat">{t('vatNumber')}</Label>
                            <Input
                              id="companyVat"
                              value={companyVat}
                              onChange={(e) => setCompanyVat(e.target.value)}
                              placeholder="BE0123456789"
                            />
                          </div>
                        </div>

                        <Button
                          onClick={handleUpdateBusiness}
                          disabled={isLoading}
                          className="w-full"
                        >
                          {t('updateBusinessInfo')}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Change Password */}
                {activeSection === "password" && (
                  <div>
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                        <Lock className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-foreground">
                          {t('changePassword')}
                        </h2>
                        <p className="text-muted-foreground">
                          {t('changePasswordDesc')}
                        </p>
                      </div>
                    </div>

                    <Separator className="my-6" />

                    <div className="space-y-6">
                      <div>
                        <h3 className="text-lg font-medium text-foreground mb-1">
                          {t('setNewPassword')}
                        </h3>
                        <p className="text-sm text-muted-foreground mb-6">
                          {t('changeSignInPassword')}
                        </p>

                        <div className="space-y-4 mb-6">
                          <div className="space-y-2">
                            <Label htmlFor="currentPassword">{t('currentPassword')}</Label>
                            <Input
                              id="currentPassword"
                              type="password"
                              value={currentPassword}
                              onChange={(e) => setCurrentPassword(e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="newPassword">{t('newPassword')}</Label>
                            <Input
                              id="newPassword"
                              type="password"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="confirmPassword">{t('confirmNewPassword')}</Label>
                            <Input
                              id="confirmPassword"
                              type="password"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                            />
                          </div>
                        </div>

                        <Button
                          onClick={handleChangePassword}
                          disabled={isLoading || !newPassword || !confirmPassword}
                          className="w-full"
                        >
                          {t('updatePassword')}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Delete Account */}
                {activeSection === "delete" && (
                  <div>
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 rounded-lg bg-destructive/10 flex items-center justify-center">
                        <AlertTriangle className="w-6 h-6 text-destructive" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-destructive">
                          {t('deleteAccount')}
                        </h2>
                        <p className="text-muted-foreground">
                          {t('deleteAccountDesc')}
                        </p>
                      </div>
                    </div>

                    <Separator className="my-6" />

                    <div className="space-y-6">
                      <div className="p-4 rounded-lg bg-destructive/5 border border-destructive/20">
                        <h3 className="text-lg font-medium text-destructive mb-2">
                          {t('deleteWarning')}
                        </h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          {t('deleteExplanation')}
                        </p>
                        <ul className="text-sm text-muted-foreground space-y-1 mb-4">
                          <li>• {t('common:rideHistory', { defaultValue: 'All ride history will be deleted' })}</li>
                          <li>• {t('common:walletForfeited', { defaultValue: 'Wallet balance will be forfeited' })}</li>
                          <li>• {t('common:preferencesRemoved', { defaultValue: 'Saved preferences and locations will be removed' })}</li>
                          <li>• {t('common:newAccountNeeded', { defaultValue: 'You will need to create a new account to use our services' })}</li>
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="deleteConfirm">
                          {t('common:typeDelete', { defaultValue: 'Type "DELETE" to confirm' })}
                        </Label>
                        <Input
                          id="deleteConfirm"
                          placeholder="DELETE"
                          className="border-destructive/50 focus:border-destructive"
                        />
                      </div>

                      <Button
                        variant="destructive"
                        className="w-full"
                        disabled
                      >
                        {t('deleteButton')}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Account;
