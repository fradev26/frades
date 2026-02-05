import { useState } from "react";
import { z } from "zod";
import { Mail, Lock, User, Loader2, Building2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const signupSchemaBase = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  confirmPassword: z.string().min(6),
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
  confirmPassword?: string;
  companyName?: string;
  companyVat?: string;
}

const AuthForm = ({ onSuccess }: AuthFormProps) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation('auth');

  // Form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isBusiness, setIsBusiness] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [companyVat, setCompanyVat] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  const clearErrors = () => setErrors({});

  const formatZodErrors = (error: z.ZodError): FormErrors => {
    const formattedErrors: FormErrors = {};
    error.errors.forEach((err) => {
      const path = err.path[0] as keyof FormErrors;
      if (path) {
        formattedErrors[path] = err.message;
      }
    });
    return formattedErrors;
  };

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
      email, 
      password, 
      fullName, 
      confirmPassword,
      isBusiness,
      companyName: isBusiness ? companyName : undefined,
      companyVat: isBusiness ? companyVat : undefined,
    });
    if (!result.success) {
      const formattedErrors: FormErrors = {};
      result.error.errors.forEach((err) => {
        const path = err.path[0] as keyof FormErrors;
        if (path === 'email') formattedErrors[path] = t('validation.emailRequired');
        if (path === 'password') formattedErrors[path] = t('validation.passwordMin');
        if (path === 'fullName') formattedErrors[path] = t('validation.nameMin');
        if (path === 'confirmPassword') formattedErrors[path] = t('validation.passwordMismatch');
        if (path === 'companyName') formattedErrors[path] = t('validation.companyRequired');
      });
      setErrors(formattedErrors);
      return;
    }

    setIsLoading(true);
    const { error } = await signUp(
      email, 
      password, 
      fullName,
      isBusiness,
      isBusiness ? companyName : undefined,
      isBusiness ? companyVat : undefined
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

    toast({
      title: t('accountCreated'),
      description: t('checkEmail'),
    });
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    clearErrors();
    setEmail("");
    setPassword("");
    setFullName("");
    setConfirmPassword("");
    setIsBusiness(false);
    setCompanyName("");
    setCompanyVat("");
  };

  return (
    <Card className="w-full max-w-md mx-auto relative z-10">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold">
          {isLogin ? t('login') : t('register')}
        </CardTitle>
        <CardDescription>
          {isLogin ? t('loginDescription') : t('registerDescription')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLogin ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="login-email">
                <Mail className="inline w-4 h-4 mr-1" />
                {t('email')}
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder={t('emailPlaceholder')}
                autoComplete="username email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="login-password">
                <Lock className="inline w-4 h-4 mr-1" />
                {t('password')}
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder={t('passwordPlaceholder')}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password}</p>
              )}
            </div>

            <Button
              type="submit"
              variant="taxi"
              size="lg"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('loggingIn')}
                </>
              ) : (
                t('loginButton')
              )}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleSignup} className="space-y-4">
            {/* Account Type Toggle */}
            <div className="space-y-2">
              <Label>{t('accountType')}</Label>
              <div className="flex rounded-lg border border-border overflow-hidden">
                <button
                  type="button"
                  onClick={() => setIsBusiness(false)}
                  className={cn(
                    "flex-1 py-2.5 px-4 text-sm font-medium transition-colors flex items-center justify-center gap-2",
                    !isBusiness 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-background text-muted-foreground hover:bg-muted"
                  )}
                >
                  <User className="w-4 h-4" />
                  {t('individual')}
                </button>
                <button
                  type="button"
                  onClick={() => setIsBusiness(true)}
                  className={cn(
                    "flex-1 py-2.5 px-4 text-sm font-medium transition-colors flex items-center justify-center gap-2",
                    isBusiness 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-background text-muted-foreground hover:bg-muted"
                  )}
                >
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
              <Input
                id="signup-name"
                type="text"
                placeholder={t('fullNamePlaceholder')}
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              {errors.fullName && (
                <p className="text-sm text-destructive">{errors.fullName}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="signup-email">
                <Mail className="inline w-4 h-4 mr-1" />
                {t('email')}
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder={t('emailPlaceholder')}
                autoComplete="username email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="signup-password">
                <Lock className="inline w-4 h-4 mr-1" />
                {t('password')}
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder={t('passwordPlaceholder')}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="signup-confirm">
                <Lock className="inline w-4 h-4 mr-1" />
                {t('confirmPassword')}
              </Label>
              <Input
                id="confirm-password"
                name="confirm-password"
                type="password"
                placeholder={t('passwordPlaceholder')}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              {errors.confirmPassword && (
                <p className="text-sm text-destructive">{errors.confirmPassword}</p>
              )}
            </div>

            {/* Business Fields */}
            {isBusiness && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="signup-company">
                    <Building2 className="inline w-4 h-4 mr-1" />
                    {t('companyName')}
                  </Label>
                  <Input
                    id="signup-company"
                    type="text"
                    placeholder={t('companyNamePlaceholder')}
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />
                  {errors.companyName && (
                    <p className="text-sm text-destructive">{errors.companyName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-vat">
                    {t('vatNumber')}
                  </Label>
                  <Input
                    id="signup-vat"
                    type="text"
                    placeholder={t('vatPlaceholder')}
                    value={companyVat}
                    onChange={(e) => setCompanyVat(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t('vatFormat')}
                  </p>
                </div>
              </>
            )}

            <Button
              type="submit"
              variant="taxi"
              size="lg"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('registering')}
                </>
              ) : (
                t('registerButton')
              )}
            </Button>
          </form>
        )}

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={toggleMode}
            className="text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            {isLogin ? t('noAccount') : t('hasAccount')}
          </button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AuthForm;
