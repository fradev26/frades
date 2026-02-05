import { useState, useEffect } from "react";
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

type AccountSection = "personal" | "business" | "password" | "delete";

interface Profile {
  full_name: string | null;
  email: string;
  phone: string | null;
  company_name: string | null;
  company_vat: string | null;
}

const Account = () => {
  const { user } = useAuth();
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

  // Always show business section so users can add business details later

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
      toast.success("Profiel bijgewerkt");
      loadProfile();
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Profiel bijwerken mislukt");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateBusiness = async () => {
    if (!user) return;
    setIsLoading(true);

    try {
      const hasBusiness = !!(companyName || companyVat);
      const { error } = await supabase
        .from("profiles")
        .update({
          company_name: companyName || null,
          company_vat: companyVat || null,
          is_business_account: hasBusiness,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) throw error;
      toast.success("Zakelijke gegevens bijgewerkt");
      loadProfile();
    } catch (error) {
      console.error("Error updating business info:", error);
      toast.error("Zakelijke gegevens bijwerken mislukt");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast.error("Wachtwoorden komen niet overeen");
      return;
    }

    if (newPassword.length < 6) {
      toast.error("Wachtwoord moet minimaal 6 tekens bevatten");
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;
      toast.success("Wachtwoord bijgewerkt");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error("Error changing password:", error);
      toast.error("Wachtwoord wijzigen mislukt");
    } finally {
      setIsLoading(false);
    }
  };

  const menuItems = [
    {
      id: "personal" as const,
      icon: User,
      title: "Persoonlijke Gegevens",
      description: "Beheer je profiel en contactgegevens",
    },
    {
      id: "business" as const,
      icon: Building2,
      title: "Zakelijke Gegevens",
      description: "Beheer je bedrijfsgegevens voor facturatie",
    },
    {
      id: "password" as const,
      icon: Lock,
      title: "Wachtwoord Wijzigen",
      description: "Werk je accountbeveiliging bij",
    },
    {
      id: "delete" as const,
      icon: AlertTriangle,
      title: "Account Verwijderen",
      description: "Verwijder je account permanent",
      danger: true,
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-12">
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
                    <h2 className="font-semibold text-foreground">Settings</h2>
                    <p className="text-sm text-muted-foreground">Account Options</p>
                  </div>
                </div>

                <nav className="space-y-1">
                  {menuItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setActiveSection(item.id)}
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
                          Personal Information
                        </h2>
                        <p className="text-muted-foreground">
                          Update your profile details and contact information
                        </p>
                      </div>
                    </div>

                    <Separator className="my-6" />

                    <div className="space-y-6">
                      <div>
                        <h3 className="text-lg font-medium text-foreground mb-1">
                          Update your profile information
                        </h3>
                        <p className="text-sm text-muted-foreground mb-6">
                          Change your account data
                        </p>

                        <div className="grid md:grid-cols-2 gap-4 mb-4">
                          <div className="space-y-2">
                            <Label htmlFor="firstName">First name</Label>
                            <Input
                              id="firstName"
                              value={firstName}
                              onChange={(e) => setFirstName(e.target.value)}
                              placeholder="John"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="lastName">Last name</Label>
                            <Input
                              id="lastName"
                              value={lastName}
                              onChange={(e) => setLastName(e.target.value)}
                              placeholder="Doe"
                            />
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 mb-6">
                          <div className="space-y-2">
                            <Label htmlFor="email">Email address</Label>
                            <Input
                              id="email"
                              type="email"
                              value={user?.email || ""}
                              disabled
                              className="bg-muted"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="phone">Phone number</Label>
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
                          Update profile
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
                          Business Information
                        </h2>
                        <p className="text-muted-foreground">
                          Manage your company details for invoicing
                        </p>
                      </div>
                    </div>

                    <Separator className="my-6" />

                    <div className="space-y-6">
                      <div>
                        <h3 className="text-lg font-medium text-foreground mb-1">
                          Company details
                        </h3>
                        <p className="text-sm text-muted-foreground mb-6">
                          This information will be used for invoices
                        </p>

                        <div className="space-y-4 mb-6">
                          <div className="space-y-2">
                            <Label htmlFor="companyName">Company name</Label>
                            <Input
                              id="companyName"
                              value={companyName}
                              onChange={(e) => setCompanyName(e.target.value)}
                              placeholder="ACME Corporation"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="companyVat">VAT number</Label>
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
                          Update business information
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
                          Change Password
                        </h2>
                        <p className="text-muted-foreground">
                          Update your password to keep your account secure
                        </p>
                      </div>
                    </div>

                    <Separator className="my-6" />

                    <div className="space-y-6">
                      <div>
                        <h3 className="text-lg font-medium text-foreground mb-1">
                          Set new account password
                        </h3>
                        <p className="text-sm text-muted-foreground mb-6">
                          Change sign in access password
                        </p>

                        <div className="space-y-4 mb-6">
                          <div className="space-y-2">
                            <Label htmlFor="currentPassword">Current password</Label>
                            <Input
                              id="currentPassword"
                              type="password"
                              value={currentPassword}
                              onChange={(e) => setCurrentPassword(e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="newPassword">New password</Label>
                            <Input
                              id="newPassword"
                              type="password"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="confirmPassword">Retype password</Label>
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
                          Change password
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
                          Delete Account
                        </h2>
                        <p className="text-muted-foreground">
                          Permanently remove your account and all data
                        </p>
                      </div>
                    </div>

                    <Separator className="my-6" />

                    <div className="space-y-6">
                      <div className="p-4 rounded-lg bg-destructive/5 border border-destructive/20">
                        <h3 className="text-lg font-medium text-destructive mb-2">
                          Warning: This action cannot be undone
                        </h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          Once you delete your account, all of your data will be
                          permanently removed. This includes your ride history,
                          preferences, and saved locations.
                        </p>
                        <ul className="text-sm text-muted-foreground space-y-1 mb-4">
                          <li>• All ride history will be deleted</li>
                          <li>• Wallet balance will be forfeited</li>
                          <li>• Saved preferences and locations will be removed</li>
                          <li>• You will need to create a new account to use our services</li>
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="deleteConfirm">
                          Type "DELETE" to confirm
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
                        Delete my account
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
