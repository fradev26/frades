import React from "react";
import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import fradesFooterLogo from "@/assets/frades-footer-logo.png";
import fradesDigitalLogo from "@/assets/frades-digital-logo.png";
import { isNativeApp } from "@/lib/platform";

const Footer = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  (props, ref) => {
    const { t } = useTranslation(['navigation', 'services']);
    if (isNativeApp()) return null;
    return (
      <footer ref={ref} {...props} className="bg-secondary/50 border-t border-border">
        {/* Main Footer */}
        <div className="container mx-auto px-4 py-8">
          {/* Logo & Slogan */}
          <div className="mb-6">
            <Link to="/">
              <img 
                src={fradesFooterLogo} 
                alt="Frades Chauffeurs Service — Your ride, done right." 
                className="h-10 w-auto"
              />
            </Link>
          </div>
          
          {/* Links Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {/* Services Column */}
            <div>
              <h3 className="font-semibold text-foreground mb-4">{t('services:services.title')}</h3>
              <ul className="space-y-2">
                <li>
                  <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    {t('services:services.bookARide')}
                  </Link>
                </li>
                <li>
                  <Link to="/taxi-gent" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Taxi Gent
                  </Link>
                </li>
                <li>
                  <Link to="/luchthavenvervoer-zaventem" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Luchthavenvervoer Zaventem
                  </Link>
                </li>
                <li>
                  <Link to="/taxi-charleroi-airport" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Taxi Charleroi Airport
                  </Link>
                </li>
                <li>
                  <Link to="/taxi-reserveren" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    Taxi Reserveren
                  </Link>
                </li>
                <li>
                  <Link to="/services/airport-transfers" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    {t('services:services.airportTransfers')}
                  </Link>
                </li>
                <li>
                  <Link to="/services/private-chauffeur" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    {t('services:services.privateChauffeur')}
                  </Link>
                </li>
                <li>
                  <Link to="/services/horeca-events" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    {t('services:services.horecaEvents')}
                  </Link>
                </li>
              </ul>
            </div>
            
            {/* Company Column */}
            <div>
              <h3 className="font-semibold text-foreground mb-4">{t('services:services.company.title')}</h3>
              <ul className="space-y-2">
                <li>
                  <Link to="/about" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    {t('services:services.company.aboutUs')}
                  </Link>
                </li>
                <li>
                  <Link to="/jobs" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    {t('services:services.company.careers')}
                  </Link>
                </li>
                <li>
                   <Link to="/contact" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                     {t('services:services.company.contact')}
                   </Link>
                 </li>
                 <li>
                   <Link to="/faq" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                     FAQ
                   </Link>
                 </li>
                 <li>
                   <Link to="/business/landing" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                     {t('navigation:business')}
                   </Link>
                 </li>
               </ul>
            </div>
            
            {/* Legal Column */}
            <div>
              <h3 className="font-semibold text-foreground mb-4">{t('services:services.legal.title')}</h3>
              <ul className="space-y-2">
                <li>
                  <Link to="/terms" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    {t('services:services.legal.termsConditions')}
                  </Link>
                </li>
                <li>
                  <Link to="/cookies" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    {t('services:services.legal.cookiePolicy')}
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="text-muted-foreground hover:text-foreground transition-colors text-sm">
                    {t('services:services.legal.privacyPolicy')}
                  </Link>
                </li>
              </ul>
            </div>
            
            {/* Booking Column */}
            <div>
              <h3 className="font-semibold text-foreground mb-4">{t('navigation:booking.contactDetails')}</h3>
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
                  <span>{t('common:available247', { defaultValue: '24/7 available' })}</span>
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">{t('common:location')}</span>
                </li>
              </ul>
              <div className="mt-4 pt-4 border-t border-border">
                <LanguageSwitcher variant="footer" />
              </div>
            </div>
          </div>
        </div>
        
        {/* Copyright Bar */}
        <div className="border-t border-border py-4">
          <div className="container mx-auto px-4">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left">
              <p className="text-sm text-muted-foreground">
                © {new Date().getFullYear()} Frades Chauffeurs Service — {t('common:allRightsReserved')}
              </p>
              <div className="hidden sm:block w-px h-4 bg-border"></div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm text-muted-foreground">Made with</span>
                <span className="text-lg">❤️</span>
                <span className="text-sm text-muted-foreground">by</span>
                <a href="https://digital.frades.be" target="_blank" rel="noopener noreferrer">
                  <img 
                    src={fradesDigitalLogo} 
                    alt="FRADES DIGITAL" 
                    className="h-5 w-auto hover:opacity-80 transition-opacity"
                  />
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    );
  }
);

Footer.displayName = "Footer";

export default Footer;
