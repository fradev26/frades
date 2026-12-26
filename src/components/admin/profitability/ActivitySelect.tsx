import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ACTIVITIES } from "@/lib/activities";

/** Menu value of a cost that is not for one activity; stored as null. */
export const GENERAL = "algemeen";
export const toActivity = (v: string) => (v === GENERAL ? null : v);

export const ActivitySelect = ({ value, onChange, className, disabled }: { value: string; onChange: (v: string) => void; className?: string; disabled?: boolean }) => (
  <Select value={value} onValueChange={onChange} disabled={disabled}>
    <SelectTrigger className={className} aria-label="Activiteit"><SelectValue /></SelectTrigger>
    <SelectContent>
      <SelectItem value={GENERAL}>Algemeen</SelectItem>
      {ACTIVITIES.map((a) => <SelectItem key={a.id} value={a.id}>{a.label}</SelectItem>)}
    </SelectContent>
  </Select>
);
