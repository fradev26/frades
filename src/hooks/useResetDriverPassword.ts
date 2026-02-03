import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const useResetDriverPassword = () => {
  return useMutation({
    mutationFn: async (data: { userId: string; newPassword: string }) => {
      const { data: result, error } = await supabase.functions.invoke("reset-driver-password", {
        body: data,
      });

      if (error) throw error;
      if (result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: () => {
      toast.success("Wachtwoord gereset");
    },
    onError: (error) => {
      console.error("Error resetting password:", error);
      toast.error("Fout bij resetten wachtwoord: " + error.message);
    },
  });
};
