import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { Mail, Lock, User, Loader2, Building2, Check, X, Apple, Phone, Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { cn, normalizePhoneNumber } from "@/lib/utils";

// Password requirements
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

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(PASSWORD_MIN_LENGTH),
});

const BELGIAN_PHONE_REGEX = /^\+32[1-9]\d{7,8}$/;
const validateBelgianPhone = (phone: string): boolean => BELGIAN_PHONE_REGEX.test(normalizePhoneNumber(phone));

const signupSchemaBase = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(1).refine(validateBelgianPhone, "Invalid Belgian phone number"),
  password: z.string().refine(isPasswordValid, "Password does not meet requirements"),
  confirmPassword: z.string().min(PASSWORD_MIN_LENGTH),
  isBusiness: z.boolean(),
  companyName: z.string().optional(),
  companyVat: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "",
  path: ["confirmPassword"],
}).refine((data) => !data.isBusiness || (data.companyName && data.companyName.length >= 2), {
  message: "",
  path: ["companyName"],
});

interface AuthFormProps {
  onSuccess?: () => void;
}

interface FormErrors {
  email?: string;
  password?: string;
  fullName?: string;
  phone?: string;
  confirmPassword?: string;
  companyName?: string;
  companyVat?: string;
}

const LANGUAGE_OPTIONS = [
  { value: "nl", label: "Nederlands" },
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "de", label: "Deutsch" },
];

// Password Requirements Display Component
const PasswordRequirementsList = ({ password, t }: { password: string; t: (key: string) => string }) => {
  const checks = validatePassword(password);
  const requirements = [
    { key: 'minLength', label: t('passwordMinLength'), met: checks.minLength },
    { key: 'hasUppercase', label: t('passwordUppercase'), met: checks.hasUppercase },
    { key: 'hasLowercase', label: t('passwordLowercase'), met: checks.hasLowercase },
    { key: 'hasNumber', label: t('passwordNumber'), met: checks.hasNumber },
    { key: 'hasSpecial', label: t('passwordSpecial'), met: checks.hasSpecial },
  ];

  return (
    <ul className="space-y-1.5">
      {requirements.map((req) => (
        <li key={req.key} className="flex items-center gap-2 text-xs">
          {req.met ? (
            <Check className="w-3.5 h-3.5 text-success flex-shrink-0" />
          ) : (
            <X className="w-3.5 h-3.5 text-destructive flex-shrink-0" />
          )}
          <span className={req.met ? "text-success" : "text-muted-foreground"}>
            {req.label}
          </span>
        </li>
      ))}
    </ul>
  );
};

const AuthForm = ({ onSuccess }: AuthFormProps) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isAppleLoading, setIsAppleLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  const { t, i18n } = useTranslation('auth');

  // Form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [isBusiness, setIsBusiness] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [companyVat, setCompanyVat] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  const clearErrors = () => setErrors({});

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();

    const result = loginSchema.safeParse({ email, password });
    if (!result.success) {
      const formattedErrors: FormErrors = {};
      result.error.errors.forEach((err) => {
        const path = err.path[0] as keyof FormErrors;
        if (path === 'email') formattedErrors[path] = t('validation.emailRequired');
        if (path === 'password') formattedErrors[path] = t('validation.passwordMin');
      });
      setErrors(formattedErrors);
      return;
    }

    setIsLoading(true);
    const { error } = await signIn(email, password);
    setIsLoading(false);

    if (error) {
      toast({
        title: t('loginFailed'),
        description: error.message === "Invalid login credentials" 
          ? t('invalidCredentials') 
          : error.message,
        variant: "destructive",
      });
      return;
    }

    toast({
      title: t('welcomeBack'),
      description: t('loginSuccess'),
    });

    onSuccess?.();
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();

    const result = signupSchemaBase.safeParse({ 
      email, password, fullName, phone, confirmPassword, isBusiness,
      companyName: isBusiness ? companyName : undefined,
      companyVat: isBusiness ? companyVat : undefined,
    });
    if (!result.success) {
      const formattedErrors: FormErrors = {};
      result.error.errors.forEach((err) => {
        const path = err.path[0] as keyof FormErrors;
        if (path === 'email') formattedErrors[path] = t('validation.emailRequired');
        if (path === 'password') formattedErrors[path] = t('passwordNotMeetRequirements');
        if (path === 'fullName') formattedErrors[path] = t('validation.nameMin');
        if (path === 'phone') formattedErrors[path] = t('phoneHelp');
        if (path === 'confirmPassword') formattedErrors[path] = t('validation.passwordMismatch');
        if (path === 'companyName') formattedErrors[path] = t('validation.companyRequired');
      });
      setErrors(formattedErrors);
      return;
    }

    const normalizedPhone = normalizePhoneNumber(phone);
    
    setIsLoading(true);
    const { error } = await signUp(
      email, password, fullName, normalizedPhone,
      isBusiness,
      isBusiness ? companyName : undefined,
      isBusiness ? companyVat : undefined,
      preferredLanguage || undefined
    );
    setIsLoading(false);

    if (error) {
      let message = error.message;
      if (error.message.includes("already registered")) {
        message = t('emailAlreadyRegistered');
      }
      toast({
        title: t('registrationFailed'),
        description: message,
        variant: "destructive",
      });
      return;
    }

    // Apply selected language immediately
    if (preferredLanguage) {
      i18n.changeLanguage(preferredLanguage);
    }

    toast({
      title: t('accountCreated'),
      description: t('welcomeMessage'),
    });

    onSuccess?.();
  };

  const handleAppleSignIn = async () => {
    setIsAppleLoading(true);
    try {
      const { error } = await lovable.auth.signInWithOAuth("apple", {
        redirect_uri: window.location.origin,
      });

      if (error) {
        toast({ title: t('loginFailed'), description: error.message || "Apple Sign In failed", variant: "destructive" });
        setIsAppleLoading(false);
        return;
      }

      toast({ title: t('welcomeBack'), description: "Signed in with Apple" });
      onSuccess?.();
    } catch (err) {
      toast({ title: t('loginFailed'), description: err instanceof Error ? err.message : "Apple Sign In failed", variant: "destructive" });
      setIsAppleLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();
    
    if (!email || !z.string().email().safeParse(email).success) {
      setErrors({ email: t('validation.emailRequired') });
      return;
    }
    
    setIsLoading(true);
    const { supabase } = await import("@/integrations/supabase/client");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setIsLoading(false);
    
    if (error) {
      toast({ title: t('passwordResetFailed'), description: error.message, variant: "destructive" });
      return;
    }
    
    setResetEmailSent(true);
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setIsForgotPassword(false);
    setResetEmailSent(false);
    clearErrors();
    setEmail("");
    setPassword("");
    setFullName("");
    setConfirmPassword("");
    setIsBusiness(false);
    setCompanyName("");
    setCompanyVat("");
    setPhone("");
    setPreferredLanguage("");
  };

  return (
    <Card className="w-full max-w-md mx-auto relative z-10">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold">
          {isForgotPassword ? t('forgotPasswordTitle') : isLogin ? t('login') : t('register')}
        </CardTitle>
        <CardDescription>
          {isForgotPassword ? t('forgotPasswordDescription') : isLogin ? t('loginDescription') : t('registerDescription')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isForgotPassword ? (
          resetEmailSent ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground">{t('resetLinkSent')}</h3>
              <p className="text-sm text-muted-foreground">{t('resetLinkSentDescription')}</p>
              <Button variant="outline" className="w-full" onClick={() => { setIsForgotPassword(false); setResetEmailSent(false); }}>
                {t('backToLogin')}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reset-email">
                  <Mail className="inline w-4 h-4 mr-1" />
                  {t('email')}
                </Label>
                <Input id="reset-email" name="email" type="email" placeholder={t('emailPlaceholder')} autoComplete="username email" value={email} onChange={(e) => setEmail(e.target.value)} />
                {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
              </div>

              <Button type="submit" variant="taxi" size="lg" className="w-full" disabled={isLoading}>
                {isLoading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />{t('sendingResetLink')}</>) : t('sendResetLink')}
              </Button>

              <div className="text-center">
                <button type="button" onClick={() => { setIsForgotPassword(false); clearErrors(); }} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                  {t('backToLogin')}
                </button>
              </div>
            </form>
          )
        ) : isLogin ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="login-email">
                <Mail className="inline w-4 h-4 mr-1" />
                {t('email')}
              </Label>
              <Input id="email" name="email" type="email" placeholder={t('emailPlaceholder')} autoComplete="username email" value={email} onChange={(e) => setEmail(e.target.value)} />
              {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="login-password">
                <Lock className="inline w-4 h-4 mr-1" />
                {t('password')}
              </Label>
              <Input id="password" name="password" type="password" placeholder={t('passwordPlaceholder')} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={() => { setIsForgotPassword(true); clearErrors(); }} className="text-xs text-muted-foreground hover:text-primary transition-colors">
                {t('forgotPassword')}
              </button>
            </div>

            <Button type="submit" variant="taxi" size="lg" className="w-full" disabled={isLoading}>
              {isLoading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />{t('loggingIn')}</>) : t('loginButton')}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleSignup} className="space-y-4">
            {/* Account Type Toggle */}
            <div className="space-y-2">
              <Label>{t('accountType')}</Label>
              <div className="flex rounded-lg border border-border overflow-hidden">
                <button type="button" onClick={() => setIsBusiness(false)} className={cn("flex-1 py-2.5 px-4 text-sm font-medium transition-colors flex items-center justify-center gap-2", !isBusiness ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted")}>
                  <User className="w-4 h-4" />
                  {t('individual')}
                </button>
                <button type="button" onClick={() => setIsBusiness(true)} className={cn("flex-1 py-2.5 px-4 text-sm font-medium transition-colors flex items-center justify-center gap-2", isBusiness ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted")}>
                  <Building2 className="w-4 h-4" />
                  {t('business')}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="signup-name">
                <User className="inline w-4 h-4 mr-1" />
                {t('fullName')}
              </Label>
              <Input id="signup-name" type="text" placeholder={t('fullNamePlaceholder')} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              {errors.fullName && <p className="text-sm text-destructive">{errors.fullName}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="signup-email">
                <Mail className="inline w-4 h-4 mr-1" />
                {t('email')}
              </Label>
              <Input id="email" name="email" type="email" placeholder={t('emailPlaceholder')} autoComplete="username email" value={email} onChange={(e) => setEmail(e.target.value)} />
              {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="signup-phone">
                <Phone className="inline w-4 h-4 mr-1" />
                {t('phoneLabel')}
              </Label>
              <Input id="signup-phone" name="phone" type="tel" placeholder="+32 470 12 34 56" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} onBlur={(e) => setPhone(normalizePhoneNumber(e.target.value))} />
              {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
              <p className="text-xs text-muted-foreground">{t('phoneHelp')}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="signup-password">
                <Lock className="inline w-4 h-4 mr-1" />
                {t('password')}
              </Label>
              <Input id="password" name="password" type="password" placeholder={t('passwordPlaceholder')} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
              
              {password && !isPasswordValid(password) && (
                <div className="mt-3 p-3 rounded-lg bg-muted/50 border border-border">
                  <p className="text-xs font-medium text-foreground mb-2">{t('passwordRequirements')}</p>
                  <PasswordRequirementsList password={password} t={t} />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="signup-confirm">
                <Lock className="inline w-4 h-4 mr-1" />
                {t('confirmPassword')}
              </Label>
              <Input id="confirm-password" name="confirm-password" type="password" placeholder={t('passwordPlaceholder')} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              {errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword}</p>}
            </div>

            {/* Preferred Language */}
            <div className="space-y-2">
              <Label htmlFor="signup-language">
                <Globe className="inline w-4 h-4 mr-1" />
                {t('preferredLanguage')}
              </Label>
              <Select value={preferredLanguage} onValueChange={setPreferredLanguage}>
                <SelectTrigger id="signup-language">
                  <SelectValue placeholder={t('preferredLanguage')} />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <SelectItem key={lang.value} value={lang.value}>
                      {lang.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Business Fields */}
            {isBusiness && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="signup-company">
                    <Building2 className="inline w-4 h-4 mr-1" />
                    {t('companyName')}
                  </Label>
                  <Input id="signup-company" type="text" placeholder={t('companyNamePlaceholder')} value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                  {errors.companyName && <p className="text-sm text-destructive">{errors.companyName}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-vat">{t('vatNumber')}</Label>
                  <Input id="signup-vat" type="text" placeholder={t('vatPlaceholder')} value={companyVat} onChange={(e) => setCompanyVat(e.target.value)} />
                  <p className="text-xs text-muted-foreground">{t('vatFormat')}</p>
                </div>
              </>
            )}

            <Button type="submit" variant="taxi" size="lg" className="w-full" disabled={isLoading}>
              {isLoading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />{t('registering')}</>) : t('registerButton')}
            </Button>
          </form>
        )}

        <div className="mt-6 text-center">
          <button type="button" onClick={toggleMode} className="text-sm text-muted-foreground hover:text-primary transition-colors">
            {isLogin ? t('noAccount') : t('hasAccount')}
          </button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AuthForm;
