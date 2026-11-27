import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import InvoicePrintModal from './components/InvoicePrintModal';
import Dashboard from './pages/Dashboard';
import SalesBilling from './pages/SalesBilling';
import SalesList from './pages/SalesList';
import SalesReturn from './pages/SalesReturn';
import PaymentIn from './pages/PaymentIn';
import PurchaseEntry from './pages/PurchaseEntry';
import PurchaseReturn from './pages/PurchaseReturn';
import PaymentOut from './pages/PaymentOut';
import StockInventory from './pages/StockInventory';
import Parties from './pages/Parties';
import Reports from './pages/Reports';
import VyaparImport from './pages/VyaparImport';

const PAGE_MAP = {
  dashboard: Dashboard,
  'sales-billing': SalesBilling,
  'sales-list': SalesList,
  'sales-return': SalesReturn,
  'payment-in': PaymentIn,
  'purchase-entry': PurchaseEntry,
  'purchase-return': PurchaseReturn,
  'payment-out': PaymentOut,
  'stock-inventory': StockInventory,
  parties: Parties,
  reports: Reports,
  'vyapar-import': VyaparImport,
};

function AppShell() {
  const { activePage, toast } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const ActivePageComponent = PAGE_MAP[activePage] || Dashboard;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Navbar onOpenMobile={() => setMobileMenuOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <ActivePageComponent />
        </main>
      </div>

      <InvoicePrintModal />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-lg no-print">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
