import { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";

interface ServiceCardProps {
  icon: LucideIcon;
  title: string;
  badge?: "NEW" | "COMING SOON";
  link: string;
}

const ServiceCard = ({ icon: Icon, title, badge, link }: ServiceCardProps) => {
  const isComingSoon = badge === "COMING SOON";
  
  const CardContent = () => (
    <div className="relative bg-card border border-border rounded-xl p-8 text-center transition-all duration-200 hover:border-primary/50 hover:shadow-md group h-full">
      {badge && (
        <Badge 
          className={`absolute top-3 right-3 text-xs ${
            badge === "NEW" 
              ? "bg-success text-white" 
              : "bg-muted text-muted-foreground"
          }`}
        >
          {badge}
        </Badge>
      )}
      
      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-foreground flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
        <Icon className="w-8 h-8 text-background" />
      </div>
      
      <h3 className="text-base font-medium text-foreground leading-tight">
        {title}
      </h3>
    </div>
  );

  if (isComingSoon) {
    return (
      <div className="cursor-not-allowed opacity-75">
        <CardContent />
      </div>
    );
  }

  return (
    <Link to={link} className="block">
      <CardContent />
    </Link>
  );
};

export default ServiceCard;
