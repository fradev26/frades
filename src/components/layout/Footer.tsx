import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, Check } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-secondary/50 border-t border-border">
      {/* Main Footer */}
      <div className="container mx-auto px-4 py-12">
        {/* Slogan */}
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-foreground">
            TaxiFlow - <span className="font-normal text-muted-foreground">Uw rit, op uw gemak.</span>
          </h2>
        </div>
        
        {/* Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {/* Services Column */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">Services</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  Boeken
                </Link>
              </li>
              <li>
                <Link to="/services/airport-transfers" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  Transfers
                </Link>
              </li>
              <li>
                <Link to="/services/private-chauffeur" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  Privé Chauffeur
                </Link>
              </li>
              <li>
                <Link to="/services/horeca-events" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  Horeca & Events
                </Link>
              </li>
              <li>
                <Link to="/services/mobile-app" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  Mobiele App
                </Link>
              </li>
            </ul>
          </div>
          
          {/* Company Column */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">Bedrijf</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/about" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  Over ons
                </Link>
              </li>
              <li>
                <Link to="/jobs" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  Vacatures
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
          
          {/* Legal Column */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">Juridisch</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/terms" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  Voorwaarden
                </Link>
              </li>
              <li>
                <Link to="/cookies" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  Cookies
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                  Privacy
                </Link>
              </li>
            </ul>
          </div>
          
          {/* Contact Column */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">Boeken</h3>
            <ul className="space-y-3">
              <li className="flex items-center gap-2 text-sm">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <a href="mailto:info@taxiflow.nl" className="text-muted-foreground hover:text-foreground transition-colors">
                  info@taxiflow.nl
                </a>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <Phone className="w-4 h-4 text-muted-foreground" />
                <a href="tel:+31201234567" className="text-muted-foreground hover:text-foreground transition-colors">
                  +31 20 123 4567
                </a>
              </li>
              <li className="flex items-center gap-2 text-sm text-success">
                <Check className="w-4 h-4" />
                <span>24/7 beschikbaar</span>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">Amsterdam, NL</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
      
      {/* Copyright Bar */}
      <div className="border-t border-border py-4">
        <div className="container mx-auto px-4">
          <p className="text-center text-sm text-muted-foreground">
            © 2026 TaxiFlow - Alle rechten voorbehouden
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
