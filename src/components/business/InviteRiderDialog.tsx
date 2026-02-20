import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function InviteRiderDialog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const queryClient = useQueryClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !fullName || !password) return;
    if (password.length < 8) {
      toast.error("Wachtwoord moet minstens 8 tekens bevatten");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("invite-business-rider", {
        body: { email, fullName, phone: phone || undefined, password },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success("Medewerker uitgenodigd");
      queryClient.invalidateQueries({ queryKey: ["business-riders"] });
      setOpen(false);
      setEmail("");
      setFullName("");
      setPhone("");
      setPassword("");
    } catch (err: any) {
      toast.error(err.message || "Fout bij uitnodigen");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="h-4 w-4 mr-2" />
          Medewerker Uitnodigen
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Medewerker Uitnodigen</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="rider-name">Naam *</Label>
            <Input
              id="rider-name"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="Volledige naam"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rider-email">E-mail *</Label>
            <Input
              id="rider-email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="naam@bedrijf.be"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rider-phone">Telefoon</Label>
            <Input
              id="rider-phone"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="+32 ..."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rider-password">Wachtwoord *</Label>
            <Input
              id="rider-password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Min. 8 tekens"
              required
              minLength={8}
            />
            <p className="text-xs text-muted-foreground">
              Deel dit wachtwoord met de medewerker zodat zij kunnen inloggen.
            </p>
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Uitnodigen
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
