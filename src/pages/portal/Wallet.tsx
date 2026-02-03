import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet as WalletIcon, Plus, CreditCard, History } from "lucide-react";

const Wallet = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1 pt-24 pb-12">
        <div className="container mx-auto px-4 max-w-2xl">
          <h1 className="text-3xl font-bold text-foreground mb-8">Wallet</h1>
          
          {/* Balance Card */}
          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <WalletIcon className="w-5 h-5" />
                Saldo
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-foreground mb-4">€0,00</div>
              <Button variant="taxi" className="gap-2">
                <Plus className="w-4 h-4" />
                Tegoed opladen
              </Button>
            </CardContent>
          </Card>
          
          {/* Payment Methods */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Betaalmethoden
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Nog geen betaalmethoden toegevoegd.
              </p>
              <Button variant="outline" className="mt-4 gap-2">
                <Plus className="w-4 h-4" />
                Betaalmethode toevoegen
              </Button>
            </CardContent>
          </Card>
          
          {/* Transaction History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-5 h-5" />
                Transactiegeschiedenis
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Nog geen transacties.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Wallet;
