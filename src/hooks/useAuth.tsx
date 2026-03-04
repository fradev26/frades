import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AppRole = "admin" | "driver" | "customer";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  roles: AppRole[];
  isLoading: boolean;
  isAdmin: boolean;
  isDriver: boolean;
  isCustomer: boolean;
  isBusinessAccount: boolean;
  isBusinessRider: boolean;
  businessOwnerId: string | null;
  fullName: string;
  signUp: (email: string, password: string, fullName?: string, phone?: string, isBusinessAccount?: boolean, companyName?: string, companyVat?: string, preferredLanguage?: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusinessAccount, setIsBusinessAccount] = useState(false);
  const [isBusinessRider, setIsBusinessRider] = useState(false);
  const [businessOwnerId, setBusinessOwnerId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");

  const fetchUserRoles = async (userId: string) => {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);

    if (error) {
      console.error("Error fetching roles:", error);
      return [];
    }

    return (data?.map((r) => r.role as AppRole)) || [];
  };

  const fetchBusinessStatus = async (userId: string) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("is_business_account, full_name")
      .eq("id", userId)
      .single();

    if (error) {
      console.error("Error fetching business status:", error);
      return { isBusiness: false, name: "" };
    }

    return {
      isBusiness: data?.is_business_account ?? false,
      name: data?.full_name ?? "",
    };
  };

  const fetchBusinessRiderStatus = async (userId: string) => {
    const { data, error } = await supabase
      .from("business_riders")
      .select("business_owner_id")
      .eq("rider_user_id", userId)
      .eq("status", "active")
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Error fetching rider status:", error);
      return { isRider: false, ownerId: null };
    }

    return {
      isRider: !!data,
      ownerId: data?.business_owner_id ?? null,
    };
  };

  const loadUserData = async (userId: string) => {
    const [fetchedRoles, profileData, riderStatus] = await Promise.all([
      fetchUserRoles(userId),
      fetchBusinessStatus(userId),
      fetchBusinessRiderStatus(userId),
    ]);
    setRoles(fetchedRoles);
    setIsBusinessAccount(profileData.isBusiness);
    setFullName(profileData.name);
    setIsBusinessRider(riderStatus.isRider);
    setBusinessOwnerId(riderStatus.ownerId);
  };

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          // Defer to avoid deadlock
          setTimeout(() => {
            loadUserData(session.user.id).then(() => setIsLoading(false));
          }, 0);
        } else {
          setRoles([]);
          setIsBusinessAccount(false);
          setIsLoading(false);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        loadUserData(session.user.id).then(() => setIsLoading(false));
      } else {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (
    email: string, 
    password: string, 
    fullName?: string,
    phone?: string,
    isBusiness?: boolean,
    companyName?: string,
    companyVat?: string,
    preferredLanguage?: string
  ) => {
    const redirectUrl = isBusiness 
      ? `${window.location.origin}/business`
      : `${window.location.origin}/`;

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
          phone: phone || null,
          is_business_account: isBusiness || false,
          company_name: companyName || null,
          company_vat: companyVat || null,
          preferred_language: preferredLanguage || null,
        },
      },
    });

    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setRoles([]);
    setIsBusinessAccount(false);
    setIsBusinessRider(false);
    setBusinessOwnerId(null);
    setFullName("");
  };

  const value: AuthContextType = {
    user,
    session,
    roles,
    isLoading,
    isAdmin: roles.includes("admin"),
    isDriver: roles.includes("driver"),
    isCustomer: roles.includes("customer"),
    isBusinessAccount,
    isBusinessRider,
    businessOwnerId,
    fullName,
    signUp,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
