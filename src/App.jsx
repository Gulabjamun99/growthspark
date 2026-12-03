import { useEffect, useState } from 'react';
import AddProductModal from './components/AddProductModal';
import AnalyticsBriefModule from './components/AnalyticsBriefModule';
import ApiKeyModal from './components/ApiKeyModal';
import AsoSpyModule from './components/AsoSpyModule';
import ContentFactoryModule from './components/ContentFactoryModule';
import DailyAutopilotModule from './components/DailyAutopilotModule';
import OutreachCrmModule from './components/OutreachCrmModule';
import ProductBibleModule from './components/ProductBibleModule';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import {
  exportBackupJson,
  loadAppData,
  loadGeminiSettings,
  parseBackupJson,
  saveAppData,
  saveGeminiSettings,
} from './utils/storage';

export default function App() {
  const [appData, setAppData] = useState(() => loadAppData());
  const [geminiSettings, setGeminiSettings] = useState(() => loadGeminiSettings());
  const [activeTab, setActiveTab] = useState('bible');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    saveAppData(appData);
  }, [appData]);

  useEffect(() => {
    const root = document.documentElement;
    if (appData.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [appData.theme]);

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3000);
  };

  const activeProduct =
    appData.products.find((p) => p.id === appData.activeProductId) || appData.products[0];

  const handleSaveSettings = (next) => {
    setGeminiSettings(next);
    saveGeminiSettings(next);
    showToast('Gemini API settings saved.');
  };

  const handleCreateProduct = (newProd) => {
    setAppData((prev) => ({
      ...prev,
      products: [...prev.products, newProd],
      activeProductId: newProd.id,
    }));
    setActiveTab('bible');
    showToast(`Created "${newProd.name}".`);
  };

  const handleSaveProduct = (updatedProduct) => {
    setAppData((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === updatedProduct.id ? updatedProduct : p)),
    }));
  };

  const handleDeleteProduct = (productId) => {
    setAppData((prev) => {
      if (prev.products.length <= 1) return prev;
      const remaining = prev.products.filter((p) => p.id !== productId);
      return {
        ...prev,
        products: remaining,
        activeProductId: remaining[0].id,
      };
    });
    showToast('Product deleted.');
  };

  const handleImportFile = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const restored = parseBackupJson(String(reader.result || ''));
        setAppData(restored);
        showToast(`Restored ${restored.products.length} product(s) from backup.`);
      } catch (err) {
        showToast(err.message || 'Invalid JSON backup file.', true);
      }
    };
    reader.readAsText(file);
  };

  // Filtered per-product slices
  const productCalendar = appData.contentCalendar.filter(
    (c) => c.productId === activeProduct.id
  );
  const productLeads = appData.leads.filter((l) => l.productId === activeProduct.id);
  const productMetrics = appData.analytics[activeProduct.id] || [];
  const productAso = appData.asoResults[activeProduct.id] || null;
  const productBrief = appData.ceoBriefs[activeProduct.id] || null;
  const productDaily = appData.dailyPacks?.[activeProduct.id] || null;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeProduct={activeProduct}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          products={appData.products}
          activeProductId={activeProduct.id}
          onSelectProduct={(id) => setAppData((prev) => ({ ...prev, activeProductId: id }))}
          onOpenAddProduct={() => setAddProductOpen(true)}
          onOpenApiSettings={() => setApiModalOpen(true)}
          hasApiKey={Boolean(geminiSettings.apiKey)}
          onExport={() => {
            exportBackupJson(appData);
            showToast('Backup JSON exported.');
          }}
          onImportFile={handleImportFile}
          theme={appData.theme}
          onToggleTheme={() =>
            setAppData((prev) => ({
              ...prev,
              theme: prev.theme === 'dark' ? 'light' : 'dark',
            }))
          }
          onToggleMobileNav={() => setMobileNavOpen((o) => !o)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {activeTab === 'autopilot' && (
            <DailyAutopilotModule
              key={activeProduct.id}
              product={activeProduct}
              savedDaily={productDaily}
              onSaveDaily={(dailyData) =>
                setAppData((prev) => ({
                  ...prev,
                  dailyPacks: { ...(prev.dailyPacks || {}), [activeProduct.id]: dailyData },
                }))
              }
              onSaveToCalendar={(item) =>
                setAppData((prev) => ({
                  ...prev,
                  contentCalendar: [item, ...prev.contentCalendar],
                }))
              }
              onOpenApiSettings={() => setApiModalOpen(true)}
            />
          )}

          {activeTab === 'bible' && (
            <ProductBibleModule
              key={activeProduct.id}
              product={activeProduct}
              canDelete={appData.products.length > 1}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
            />
          )}

          {activeTab === 'content' && (
            <ContentFactoryModule
              key={activeProduct.id}
              product={activeProduct}
              calendarItems={productCalendar}
              onSaveToCalendar={(item) =>
                setAppData((prev) => ({
                  ...prev,
                  contentCalendar: [item, ...prev.contentCalendar],
                }))
              }
              onUpdateStatus={(id, status) =>
                setAppData((prev) => ({
                  ...prev,
                  contentCalendar: prev.contentCalendar.map((c) =>
                    c.id === id ? { ...c, status } : c
                  ),
                }))
              }
              onDeleteItem={(id) =>
                setAppData((prev) => ({
                  ...prev,
                  contentCalendar: prev.contentCalendar.filter((c) => c.id !== id),
                }))
              }
              onOpenApiSettings={() => setApiModalOpen(true)}
            />
          )}

          {activeTab === 'aso' && (
            <AsoSpyModule
              key={activeProduct.id}
              product={activeProduct}
              savedAso={productAso}
              onSaveAso={(asoData) =>
                setAppData((prev) => ({
                  ...prev,
                  asoResults: { ...prev.asoResults, [activeProduct.id]: asoData },
                }))
              }
              onOpenApiSettings={() => setApiModalOpen(true)}
            />
          )}

          {activeTab === 'crm' && (
            <OutreachCrmModule
              key={activeProduct.id}
              product={activeProduct}
              leads={productLeads}
              onAddLead={(lead) =>
                setAppData((prev) => ({ ...prev, leads: [lead, ...prev.leads] }))
              }
              onUpdateLead={(id, patch) =>
                setAppData((prev) => ({
                  ...prev,
                  leads: prev.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)),
                }))
              }
              onDeleteLead={(id) =>
                setAppData((prev) => ({
                  ...prev,
                  leads: prev.leads.filter((l) => l.id !== id),
                }))
              }
              onOpenApiSettings={() => setApiModalOpen(true)}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsBriefModule
              key={activeProduct.id}
              product={activeProduct}
              metrics={productMetrics}
              savedBrief={productBrief}
              onSaveMetrics={(nextMetrics) =>
                setAppData((prev) => ({
                  ...prev,
                  analytics: { ...prev.analytics, [activeProduct.id]: nextMetrics },
                }))
              }
              onSaveBrief={(brief) =>
                setAppData((prev) => ({
                  ...prev,
                  ceoBriefs: { ...prev.ceoBriefs, [activeProduct.id]: brief },
                }))
              }
              onOpenApiSettings={() => setApiModalOpen(true)}
            />
          )}
        </main>
      </div>

      {apiModalOpen && (
        <ApiKeyModal
          onClose={() => setApiModalOpen(false)}
          settings={geminiSettings}
          onSave={handleSaveSettings}
        />
      )}

      <AddProductModal
        isOpen={addProductOpen}
        onClose={() => setAddProductOpen(false)}
        onCreate={handleCreateProduct}
      />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-lg ${
            toast.isError ? 'bg-rose-600' : 'bg-slate-900 dark:bg-indigo-600'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
