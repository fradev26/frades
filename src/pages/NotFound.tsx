import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Home, Car } from "lucide-react";

const NotFound = () => {
  const location = useLocation();
  const { t } = useTranslation('navigation');

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center pt-16">
        <div className="text-center px-4">
          <h1 className="text-7xl font-bold text-primary mb-4">404</h1>
          <p className="text-xl text-muted-foreground mb-8">
            {t('pageNotFound', 'Page not found')}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/">
              <Button variant="default" className="gap-2">
                <Home className="w-4 h-4" />
                {t('home')}
              </Button>
            </Link>
            <Link to="/">
              <Button variant="outline" className="gap-2">
                <Car className="w-4 h-4" />
                {t('bookRide')}
              </Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default NotFound;
