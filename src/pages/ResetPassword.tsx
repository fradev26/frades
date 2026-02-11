import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Lock, Loader2, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import fradesLogo from "@/assets/frades-logo.png";

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_REGEX = {
  uppercase: /[A-Z]/,
  lowercase: /[a-z]/,
  number: /\d/,
  special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/,
};

const validatePassword = (pwd: string) => ({
  minLength: pwd.length >= PASSWORD_MIN_LENGTH,
  hasUppercase: PASSWORD_REGEX.uppercase.test(pwd),
  hasLowercase: PASSWORD_REGEX.lowercase.test(pwd),
  hasNumber: PASSWORD_REGEX.number.test(pwd),
  hasSpecial: PASSWORD_REGEX.special.test(pwd),
});

const isPasswordValid = (pwd: string) => Object.values(validatePassword(pwd)).every(v => v);

const ResetPassword = () => {
  const { t } = useTranslation('auth');
  const { toast } = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isValidSession, setIsValidSession] = useState(false);

  useEffect(() => {
    // Check if user arrived via a valid reset link
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsValidSession(true);
      }
    });

    // Also check current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setIsValidSession(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isPasswordValid(password)) return;
    if (password !== confirmPassword) {
      toast({ title: t('validation.passwordMismatch'), variant: "destructive" });
      return;
    }

    setIsLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setIsLoading(false);

    if (error) {
      toast({ title: t('passwordResetFailed'), description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: t('passwordResetSuccess'), description: t('passwordResetSuccessDescription') });
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const checks = validatePassword(password);
  const requirements = [
    { key: 'minLength', label: 'Minimaal 8 tekens', met: checks.minLength },
    { key: 'hasUppercase', label: 'Minstens één hoofdletter (A-Z)', met: checks.hasUppercase },
    { key: 'hasLowercase', label: 'Minstens één kleine letter (a-z)', met: checks.hasLowercase },
    { key: 'hasNumber', label: 'Minstens één cijfer (0-9)', met: checks.hasNumber },
    { key: 'hasSpecial', label: 'Minstens één speciaal teken (!@#$%^&* etc)', met: checks.hasSpecial },
  ];

  if (!isValidSession) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="py-6">
          <div className="container mx-auto px-4 flex justify-center">
            <Link to="/"><img src={fradesLogo} alt="FRADES" className="h-12" /></Link>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center px-4">
          <Card className="w-full max-w-md">
            <CardContent className="pt-6 text-center space-y-4">
              <p className="text-muted-foreground">De reset-link is ongeldig of verlopen.</p>
              <Button variant="outline" onClick={() => navigate("/auth")} className="w-full">
                {t('backToLogin')}
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="py-6">
          <div className="container mx-auto px-4 flex justify-center">
            <Link to="/"><img src={fradesLogo} alt="FRADES" className="h-12" /></Link>
          </div>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold">{t('resetPassword')}</CardTitle>
            <CardDescription>{t('forgotPasswordDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">
                  <Lock className="inline w-4 h-4 mr-1" />
                  {t('newPassword')}
                </Label>
                <Input
                  id="new-password"
                  name="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {password && !isPasswordValid(password) && (
                  <div className="mt-3 p-3 rounded-lg bg-muted/50 border border-border">
                    <p className="text-xs font-medium text-foreground mb-2">Wachtwoord vereisten:</p>
                    <ul className="space-y-1.5">
                      {requirements.map((req) => (
                        <li key={req.key} className="flex items-center gap-2 text-xs">
                          {req.met ? <Check className="w-3.5 h-3.5 text-success flex-shrink-0" /> : <X className="w-3.5 h-3.5 text-destructive flex-shrink-0" />}
                          <span className={req.met ? "text-success" : "text-muted-foreground"}>{req.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-new-password">
                  <Lock className="inline w-4 h-4 mr-1" />
                  {t('confirmNewPassword')}
                </Label>
                <Input
                  id="confirm-new-password"
                  name="confirm-new-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                {confirmPassword && password !== confirmPassword && (
                  <p className="text-sm text-destructive">{t('validation.passwordMismatch')}</p>
                )}
              </div>

              <Button
                type="submit"
                variant="taxi"
                size="lg"
                className="w-full"
                disabled={isLoading || !isPasswordValid(password) || password !== confirmPassword}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t('resettingPassword')}
                  </>
                ) : (
                  t('resetPassword')
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
      <footer className="py-6 text-center text-muted-foreground text-sm">
        <p>© 2026 FRADES. Alle rechten voorbehouden.</p>
      </footer>
    </div>
  );
};

export default ResetPassword;
