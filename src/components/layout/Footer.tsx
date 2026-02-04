import React from "react";
import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, Check } from "lucide-react";
import fradesFooterLogo from "@/assets/frades-footer-logo.png";

const Footer = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  (props, ref) => {
    return (
      <footer ref={ref} {...props} className="bg-secondary/50 border-t border-border">
        {/* Main Footer */}
        <div className="container mx-auto px-4 py-8">
          {/* Logo & Slogan */}
          <div className="mb-6">
            <img 
              src={fradesFooterLogo} 
              alt="FRADES - Your ride, done right." 
              className="h-10 w-auto"
            />
          </div>
          
          {/* Links Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {/* Services Column */}
            <div>
              <h3 className="font-semibold text-foreground mb-4">Services</h3>
              <ul className="space-y-2">
                <li>
                  <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Book a Ride
                  </Link>
                </li>
                <li>
                  <Link to="/services/airport-transfers" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Airport Transfers
                  </Link>
                </li>
                <li>
                  <Link to="/services/private-chauffeur" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Private Chauffeur
                  </Link>
                </li>
                <li>
                  <Link to="/services/horeca-events" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Horeca & Events
                  </Link>
                </li>
                <li>
                  <Link to="/services/mobile-app" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Mobile App
                  </Link>
                </li>
              </ul>
            </div>
            
            {/* Company Column */}
            <div>
              <h3 className="font-semibold text-foreground mb-4">Company</h3>
              <ul className="space-y-2">
                <li>
                  <Link to="/about" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/jobs" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Careers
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
              <h3 className="font-semibold text-foreground mb-4">Legal</h3>
              <ul className="space-y-2">
                <li>
                  <Link to="/terms" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Terms & Conditions
                  </Link>
                </li>
                <li>
                  <Link to="/cookies" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Cookie Policy
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Privacy Policy
                  </Link>
                </li>
              </ul>
            </div>
            
            {/* Booking Column */}
            <div>
              <h3 className="font-semibold text-foreground mb-4">Booking</h3>
              <ul className="space-y-3">
                <li className="flex items-center gap-2 text-sm">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <a href="mailto:info@frades.be" className="text-muted-foreground hover:text-foreground transition-colors">
                    info@frades.be
                  </a>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <Phone className="w-4 h-4 text-muted-foreground" />
                  <a href="tel:+32495816007" className="text-muted-foreground hover:text-foreground transition-colors">
                    +32 495 81 60 07
                  </a>
                </li>
                <li className="flex items-center gap-2 text-sm text-success">
                  <Check className="w-4 h-4" />
                  <span>24/7 available</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Belgium</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
        
        {/* Copyright Bar */}
        <div className="border-t border-border py-4">
          <div className="container mx-auto px-4">
            <p className="text-center text-sm text-muted-foreground">
              © 2026 FRADES - All rights reserved
            </p>
          </div>
        </div>
      </footer>
    );
  }
);

Footer.displayName = "Footer";

export default Footer;
