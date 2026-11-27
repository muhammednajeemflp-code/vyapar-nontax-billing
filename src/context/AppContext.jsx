import React, { createContext, useContext, useState, useEffect, useCallback, useReducer } from 'react';
import {
  DEFAULT_DASHBOARD_WIDGETS,
  createMockData,
} from '../data/mockData';
import { nextDocId } from '../utils/formatters';

const STORAGE_DATA_KEY = 'vyaparlite_nontax_data_v1';
const STORAGE_WIDGETS_KEY = 'vyaparlite_nontax_widgets_v1';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [activePage, setActivePage] = useState('dashboard');
  const [quickSearch, setQuickSearch] = useState('');
  const [selectedLedgerPartyId, setSelectedLedgerPartyId] = useState('');
  const [printState, setPrintState] = useState(null);
  const [toast, setToast] = useState('');

  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DATA_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Fallback to mock data
    }
    return createMockData();
  });

  const [widgets, setWidgets] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WIDGETS_KEY);
      if (saved) return { ...DEFAULT_DASHBOARD_WIDGETS, ...JSON.parse(saved) };
    } catch {
      // Fallback to default widgets
    }
    return DEFAULT_DASHBOARD_WIDGETS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WIDGETS_KEY, JSON.stringify(widgets));
    } catch {
      // Ignore storage quota errors
    }
  }, [widgets]);

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => setToast(''), 3000);
  }, []);

  const navigateTo = useCallback((pageId) => {
    setActivePage(pageId);
  }, []);

  const toggleWidget = useCallback((key) => {
    setWidgets((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const resetWidgets = useCallback(() => {
    setWidgets(DEFAULT_DASHBOARD_WIDGETS);
    showToast('Dashboard widgets restored to default.');
  }, [showToast]);

  const resetDemoData = useCallback(() => {
    setData(createMockData());
    setWidgets(DEFAULT_DASHBOARD_WIDGETS);
    showToast('Sample data reset successfully.');
  }, [showToast]);

  // Unified transaction document handler: updates document list, item stock, and party balance
  const createTransactionDoc = useCallback(
    (kind, payload) => {
      const configMap = {
        sale: { listKey: 'salesInvoices', prefix: 'INV', startFrom: 1000, stockDir: -1, isReturn: false },
        'sales-return': { listKey: 'salesReturns', prefix: 'SR', startFrom: 200, stockDir: 1, isReturn: true },
        purchase: { listKey: 'purchaseEntries', prefix: 'PUR', startFrom: 500, stockDir: 1, isReturn: false },
        'purchase-return': { listKey: 'purchaseReturns', prefix: 'PR', startFrom: 600, stockDir: -1, isReturn: true },
      };

      const cfg = configMap[kind];
      if (!cfg) return null;

      let createdDoc = null;

      setData((prev) => {
        const docId = nextDocId(prev[cfg.listKey], cfg.prefix, cfg.startFrom);
        createdDoc = { ...payload, id: docId };

        const updatedItems = prev.items.map((item) => {
          const matched = createdDoc.items.filter((li) => li.itemId === item.id);
          if (matched.length === 0) return item;
          const delta = matched.reduce((s, li) => s + li.qty, 0) * cfg.stockDir;
          return { ...item, stock: Math.max(0, item.stock + delta) };
        });

        const updatedParties = prev.parties.map((party) => {
          if (party.id !== createdDoc.partyId) return party;
          if (!cfg.isReturn) {
            return { ...party, balance: party.balance + createdDoc.balance };
          }
          const adjustment =
            createdDoc.paymentMode === 'Credit Adjust' || createdDoc.paymentMode === 'Credit'
              ? createdDoc.total
              : createdDoc.balance;
          return { ...party, balance: Math.max(0, party.balance - adjustment) };
        });

        return {
          ...prev,
          items: updatedItems,
          parties: updatedParties,
          [cfg.listKey]: [createdDoc, ...prev[cfg.listKey]],
        };
      });

      showToast('Transaction saved and stock updated.');
      return createdDoc;
    },
    [showToast]
  );

  const recordPayment = useCallback(
    (direction, paymentPayload) => {
      const isIn = direction === 'in';
      const listKey = isIn ? 'paymentsIn' : 'paymentsOut';
      const prefix = isIn ? 'PIN' : 'POUT';
      const startFrom = isIn ? 300 : 700;

      setData((prev) => {
        const id = nextDocId(prev[listKey], prefix, startFrom);
        const newPayment = { ...paymentPayload, id };

        const updatedParties = prev.parties.map((party) =>
          party.id === newPayment.partyId
            ? { ...party, balance: Math.max(0, party.balance - newPayment.amount) }
            : party
        );

        return {
          ...prev,
          parties: updatedParties,
          [listKey]: [newPayment, ...prev[listKey]],
        };
      });

      showToast(isIn ? 'Payment In recorded.' : 'Payment Out recorded.');
    },
    [showToast]
  );

  const saveItem = useCallback(
    (itemObj, isEdit) => {
      setData((prev) => {
        const id = isEdit ? itemObj.id : nextDocId(prev.items, 'ITM', 0);
        const nextItem = { ...itemObj, id };
        return {
          ...prev,
          items: isEdit
            ? prev.items.map((it) => (it.id === nextItem.id ? nextItem : it))
            : [nextItem, ...prev.items],
        };
      });
      showToast(isEdit ? 'Item updated.' : 'New item added to stock.');
    },
    [showToast]
  );

  const adjustStock = useCallback((itemId, delta) => {
    setData((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === itemId ? { ...it, stock: Math.max(0, it.stock + delta) } : it
      ),
    }));
  }, []);

  const saveParty = useCallback(
    (partyObj, isEdit = false) => {
      setData((prev) => {
        const id = isEdit ? partyObj.id : nextDocId(prev.parties, 'PTY', 0);
        const nextParty = { ...partyObj, id };
        return {
          ...prev,
          parties: isEdit
            ? prev.parties.map((p) => (p.id === nextParty.id ? nextParty : p))
            : [nextParty, ...prev.parties],
        };
      });
      showToast(isEdit ? 'Party updated.' : `Party "${partyObj.name}" added.`);
    },
    [showToast]
  );

  /* ── Import actions (Vyapar CSV import) ── */
  const importItems = useCallback((items) => {
    setData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        ...items.filter((imp) => !prev.items.find((it) => it.name.toLowerCase() === imp.name.toLowerCase())),
      ],
    }));
    showToast(`Imported ${items.length} items into stock.`);
  }, [showToast]);

  const importParties = useCallback((parties) => {
    setData((prev) => ({
      ...prev,
      parties: [
        ...prev.parties,
        ...parties.filter((imp) => !prev.parties.find((p) => p.name.toLowerCase() === imp.name.toLowerCase())),
      ],
    }));
    showToast(`Imported ${parties.length} parties.`);
  }, [showToast]);

  const importSales = useCallback((sales) => {
    setData((prev) => ({
      ...prev,
      salesInvoices: [...sales, ...prev.salesInvoices],
    }));
    showToast(`Imported ${sales.length} sales invoices.`);
  }, [showToast]);

  /* ── dispatch shim for VyaparImport page ── */
  const dispatch = useCallback(({ type, payload }) => {
    if (type === 'IMPORT_ITEMS')   importItems(payload);
    if (type === 'IMPORT_PARTIES') importParties(payload);
    if (type === 'IMPORT_SALES')   importSales(payload);
  }, [importItems, importParties, importSales]);

  const openPartyLedger = useCallback((partyId) => {
    setSelectedLedgerPartyId(partyId);
    setActivePage('reports');
  }, []);

  const openPrintModal = useCallback((doc, title) => {
    setPrintState({ doc, title });
  }, []);

  const closePrintModal = useCallback(() => {
    setPrintState(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        data,
        widgets,
        activePage,
        quickSearch,
        setQuickSearch,
        selectedLedgerPartyId,
        setSelectedLedgerPartyId,
        printState,
        toast,
        navigateTo,
        toggleWidget,
        resetWidgets,
        resetDemoData,
        createTransactionDoc,
        recordPayment,
        saveItem,
        adjustStock,
        saveParty,
        openPartyLedger,
        openPrintModal,
        closePrintModal,
        dispatch,
        importItems,
        importParties,
        importSales,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
