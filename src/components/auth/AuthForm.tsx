import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Lock, User, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

const loginSchema = z.object({
  email: z.string().email("Voer een geldig e-mailadres in"),
  password: z.string().min(6, "Wachtwoord moet minimaal 6 tekens bevatten"),
});

const signupSchema = loginSchema.extend({
  fullName: z.string().min(2, "Naam moet minimaal 2 tekens bevatten"),
  confirmPassword: z.string().min(6, "Wachtwoord moet minimaal 6 tekens bevatten"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Wachtwoorden komen niet overeen",
  path: ["confirmPassword"],
});

type LoginFormValues = z.infer<typeof loginSchema>;
type SignupFormValues = z.infer<typeof signupSchema>;

interface AuthFormProps {
  onSuccess?: () => void;
}

const AuthForm = ({ onSuccess }: AuthFormProps) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const signupForm = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      fullName: "",
    },
  });

  const handleLogin = async (values: LoginFormValues) => {
    setIsLoading(true);
    const { error } = await signIn(values.email, values.password);
    setIsLoading(false);

    if (error) {
      toast({
        title: "Inloggen mislukt",
        description: error.message === "Invalid login credentials" 
          ? "Onjuist e-mailadres of wachtwoord" 
          : error.message,
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Welkom terug!",
      description: "Je bent succesvol ingelogd.",
    });

    onSuccess?.();
  };

  const handleSignup = async (values: SignupFormValues) => {
    setIsLoading(true);
    const { error } = await signUp(values.email, values.password, values.fullName);
    setIsLoading(false);

    if (error) {
      let message = error.message;
      if (error.message.includes("already registered")) {
        message = "Dit e-mailadres is al geregistreerd. Probeer in te loggen.";
      }
      toast({
        title: "Registratie mislukt",
        description: message,
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Account aangemaakt!",
      description: "Controleer je e-mail om je account te bevestigen.",
    });
  };

  return (
    <Card className="w-full max-w-md mx-auto relative z-10">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold">
          {isLogin ? "Inloggen" : "Account Aanmaken"}
        </CardTitle>
        <CardDescription>
          {isLogin
            ? "Log in om verder te gaan"
            : "Maak een account aan om te beginnen"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLogin ? (
          <Form {...loginForm}>
            <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
              <FormField
                control={loginForm.control}
                name="email"
                render={({ field: { onChange, onBlur, value, name, ref } }) => (
                  <FormItem>
                    <FormLabel>
                      <Mail className="inline w-4 h-4 mr-1" />
                      E-mailadres
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="jouw@email.nl"
                        autoComplete="email"
                        name={name}
                        ref={ref}
                        value={value}
                        onChange={onChange}
                        onBlur={onBlur}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={loginForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      <Lock className="inline w-4 h-4 mr-1" />
                      Wachtwoord
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        autoComplete="current-password"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
                    Bezig...
                  </>
                ) : (
                  "Inloggen"
                )}
              </Button>
            </form>
          </Form>
        ) : (
          <Form {...signupForm}>
            <form onSubmit={signupForm.handleSubmit(handleSignup)} className="space-y-4">
              <FormField
                control={signupForm.control}
                name="fullName"
                render={({ field: { onChange, onBlur, value, name, ref } }) => (
                  <FormItem>
                    <FormLabel>
                      <User className="inline w-4 h-4 mr-1" />
                      Volledige naam
                    </FormLabel>
                    <FormControl>
                      <Input 
                        type="text"
                        placeholder="Jan Jansen" 
                        autoComplete="name"
                        name={name}
                        ref={ref}
                        value={value}
                        onChange={onChange}
                        onBlur={onBlur}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={signupForm.control}
                name="email"
                render={({ field: { onChange, onBlur, value, name, ref } }) => (
                  <FormItem>
                    <FormLabel>
                      <Mail className="inline w-4 h-4 mr-1" />
                      E-mailadres
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="jouw@email.nl"
                        autoComplete="email"
                        name={name}
                        ref={ref}
                        value={value}
                        onChange={onChange}
                        onBlur={onBlur}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={signupForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      <Lock className="inline w-4 h-4 mr-1" />
                      Wachtwoord
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        autoComplete="new-password"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={signupForm.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      <Lock className="inline w-4 h-4 mr-1" />
                      Bevestig wachtwoord
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        autoComplete="new-password"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
                    Bezig...
                  </>
                ) : (
                  "Account Aanmaken"
                )}
              </Button>
            </form>
          </Form>
        )}

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setIsLogin(!isLogin)}
            className="text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            {isLogin
              ? "Nog geen account? Registreer hier"
              : "Al een account? Log hier in"}
          </button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AuthForm;
