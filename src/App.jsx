import { useEffect, useState } from 'react';
import AddProductModal from './components/AddProductModal';
import AnalyticsBriefModule from './components/AnalyticsBriefModule';
import ApiKeyModal from './components/ApiKeyModal';
import AsoSpyModule from './components/AsoSpyModule';
import ContentFactoryModule from './components/ContentFactoryModule';
import DailyAutopilotModule from './components/DailyAutopilotModule';
import GlobalAutopilotModal from './components/GlobalAutopilotModal';
import OutreachCrmModule from './components/OutreachCrmModule';
import ProductBibleModule from './components/ProductBibleModule';
import RoadmapModule from './components/RoadmapModule';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import {
  buildTrackedLinkObject,
  deleteContentItemFromSupabase,
  deleteLeadFromSupabase,
  deleteProductFromSupabase,
  deleteRoadmapItemFromSupabase,
  fetchAgentModesFromSupabase,
  fetchAllFromSupabase,
  logAgentAction,
  migrateLocalDataToSupabase,
  saveAgentModesToSupabase,
  syncAnalyticsToSupabase,
  syncContentItemToSupabase,
  syncLeadToSupabase,
  syncProductToSupabase,
  syncRoadmapIdeasToSupabase,
  syncTrackedLinkToSupabase,
  upsertRoadmapItemToSupabase,
} from './services/supabase';
import {
  exportBackupJson,
  loadAppData,
  loadAutopilotModes,
  loadGeminiSettings,
  loadSupabaseSettings,
  parseBackupJson,
  saveAppData,
  saveAutopilotModes,
  saveGeminiSettings,
  saveSupabaseSettings,
} from './utils/storage';

export default function App() {
  const [appData, setAppData] = useState(() => loadAppData());
  const [geminiSettings, setGeminiSettings] = useState(() => loadGeminiSettings());
  const [supabaseSettings, setSupabaseSettings] = useState(() => loadSupabaseSettings());
  const [autopilotModes, setAutopilotModes] = useState(() => loadAutopilotModes());
  const [activeTab, setActiveTab] = useState('bible');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [autopilotModalOpen, setAutopilotModalOpen] = useState(false);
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

  // Hydrate from Supabase on startup if configured & online (localStorage fallback if offline)
  useEffect(() => {
    let cancelled = false;
    fetchAllFromSupabase()
      .then((remote) => {
        if (cancelled || !remote || remote.products.length === 0) return;
        setAppData((prev) => ({
          ...prev,
          products: remote.products,
          activeProductId: remote.products.some((p) => p.id === prev.activeProductId)
            ? prev.activeProductId
            : remote.products[0].id,
          contentCalendar: remote.contentCalendar,
          leads: remote.leads,
          analytics: remote.analytics,
          roadmaps: remote.roadmaps || prev.roadmaps || {},
          trackedLinks: remote.trackedLinks || prev.trackedLinks || [],
        }));
      })
      .catch(() => {
        // Offline or unconfigured: keep localStorage data silently
      });
    fetchAgentModesFromSupabase().then((remoteModes) => {
      if (!cancelled && remoteModes) {
        setAutopilotModes((prev) => ({ ...prev, ...remoteModes }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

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

  const handleSaveSupabase = (next) => {
    setSupabaseSettings(next);
    saveSupabaseSettings(next);
  };

  const handleSaveAutopilotModes = (nextModes) => {
    setAutopilotModes(nextModes);
    saveAutopilotModes(nextModes);
    saveAgentModesToSupabase(nextModes);
    showToast('Global Autopilot modes saved.');
  };

  const handlePullFromSupabase = async () => {
    const remote = await fetchAllFromSupabase();
    if (!remote || remote.products.length === 0) {
      throw new Error('No products found in Supabase yet. Try migrating local data first.');
    }
    setAppData((prev) => ({
      ...prev,
      products: remote.products,
      activeProductId: remote.products.some((p) => p.id === prev.activeProductId)
        ? prev.activeProductId
        : remote.products[0].id,
      contentCalendar: remote.contentCalendar,
      leads: remote.leads,
      analytics: remote.analytics,
      roadmaps: remote.roadmaps || prev.roadmaps || {},
      trackedLinks: remote.trackedLinks || prev.trackedLinks || [],
    }));
    showToast('Synced latest data from Supabase.');
  };

  const handleCreateProduct = (newProd) => {
    setAppData((prev) => ({
      ...prev,
      products: [...prev.products, newProd],
      activeProductId: newProd.id,
    }));
    syncProductToSupabase(newProd);
    logAgentAction({
      productId: newProd.id,
      agentName: 'ProductBible',
      action: 'create_product',
      details: { name: newProd.name },
    });
    setActiveTab('bible');
    showToast(`Created "${newProd.name}".`);
  };

  const handleSaveProduct = (updatedProduct) => {
    setAppData((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === updatedProduct.id ? updatedProduct : p)),
    }));
    syncProductToSupabase(updatedProduct);
    logAgentAction({
      productId: updatedProduct.id,
      agentName: 'ProductBible',
      action: 'update_product_bible',
    });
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
    deleteProductFromSupabase(productId);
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
  const productRoadmap = appData.roadmaps?.[activeProduct.id] || [];
  const productTrackedLinks = (appData.trackedLinks || []).filter(
    (l) => l.productId === activeProduct.id
  );
  const productViews = appData.reachViews?.[activeProduct.id] || 0;

  const handleCreateTrackedLink = ({ destinationUrl, sourcePlatform, campaignHook }) => {
    const link = buildTrackedLinkObject({
      product: activeProduct,
      destinationUrl,
      sourcePlatform,
      campaignHook,
    });
    setAppData((prev) => ({
      ...prev,
      trackedLinks: [link, ...(prev.trackedLinks || [])],
    }));
    syncTrackedLinkToSupabase(link);
    return link;
  };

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
          onOpenAutopilotSettings={() => setAutopilotModalOpen(true)}
          hasApiKey={Boolean(geminiSettings.apiKey)}
          hasSupabase={Boolean(supabaseSettings.url && supabaseSettings.anonKey)}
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
              onSaveDaily={(dailyData) => {
                setAppData((prev) => ({
                  ...prev,
                  dailyPacks: { ...(prev.dailyPacks || {}), [activeProduct.id]: dailyData },
                }));
                if (dailyData?.pack) {
                  logAgentAction({
                    productId: activeProduct.id,
                    agentName: 'DailyAutopilot',
                    action: 'generate_daily_pack',
                    details: { theme: dailyData.pack.dailyTheme || '' },
                  });
                }
              }}
              onSaveToCalendar={(item) => {
                setAppData((prev) => ({
                  ...prev,
                  contentCalendar: [item, ...prev.contentCalendar],
                }));
                syncContentItemToSupabase(item);
              }}
              onCreateTrackedLink={handleCreateTrackedLink}
              onSaveProductLogo={(logoDataUrl) =>
                handleSaveProduct({ ...activeProduct, logoDataUrl })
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
              onSaveToCalendar={(item) => {
                setAppData((prev) => ({
                  ...prev,
                  contentCalendar: [item, ...prev.contentCalendar],
                }));
                syncContentItemToSupabase(item);
                logAgentAction({
                  productId: activeProduct.id,
                  agentName: 'ContentFactory',
                  action: 'save_content',
                  details: { format: item.format, status: item.status },
                });
              }}
              onUpdateStatus={(id, status) => {
                setAppData((prev) => {
                  const nextCal = prev.contentCalendar.map((c) =>
                    c.id === id ? { ...c, status } : c
                  );
                  const updated = nextCal.find((c) => c.id === id);
                  if (updated) syncContentItemToSupabase(updated);
                  return { ...prev, contentCalendar: nextCal };
                });
              }}
              onDeleteItem={(id) => {
                setAppData((prev) => ({
                  ...prev,
                  contentCalendar: prev.contentCalendar.filter((c) => c.id !== id),
                }));
                deleteContentItemFromSupabase(id);
              }}
              onCreateTrackedLink={handleCreateTrackedLink}
              onOpenApiSettings={() => setApiModalOpen(true)}
            />
          )}

          {activeTab === 'aso' && (
            <AsoSpyModule
              key={activeProduct.id}
              product={activeProduct}
              savedAso={productAso}
              onSaveAso={(asoData) => {
                setAppData((prev) => ({
                  ...prev,
                  asoResults: { ...prev.asoResults, [activeProduct.id]: asoData },
                }));
                if (asoData?.spy?.featureIdeas?.length) {
                  syncRoadmapIdeasToSupabase(activeProduct.id, asoData.spy.featureIdeas);
                }
                logAgentAction({
                  productId: activeProduct.id,
                  agentName: 'AsoSpy',
                  action: 'update_aso_or_spy',
                });
              }}
              onOpenApiSettings={() => setApiModalOpen(true)}
            />
          )}

          {activeTab === 'crm' && (
            <OutreachCrmModule
              key={activeProduct.id}
              product={activeProduct}
              leads={productLeads}
              onAddLead={(lead) => {
                setAppData((prev) => ({ ...prev, leads: [lead, ...prev.leads] }));
                syncLeadToSupabase(lead);
              }}
              onUpdateLead={(id, patch) => {
                setAppData((prev) => {
                  const nextLeads = prev.leads.map((l) => (l.id === id ? { ...l, ...patch } : l));
                  const updated = nextLeads.find((l) => l.id === id);
                  if (updated) syncLeadToSupabase(updated);
                  return { ...prev, leads: nextLeads };
                });
              }}
              onDeleteLead={(id) => {
                setAppData((prev) => ({
                  ...prev,
                  leads: prev.leads.filter((l) => l.id !== id),
                }));
                deleteLeadFromSupabase(id);
              }}
              onOpenApiSettings={() => setApiModalOpen(true)}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsBriefModule
              key={activeProduct.id}
              product={activeProduct}
              metrics={productMetrics}
              trackedLinks={productTrackedLinks}
              totalViews={productViews}
              onSaveTotalViews={(val) =>
                setAppData((prev) => ({
                  ...prev,
                  reachViews: { ...(prev.reachViews || {}), [activeProduct.id]: val },
                }))
              }
              onFlagRoadmapFix={(painPoint, suggestedFix) => {
                const newItem = {
                  id: `rm-${activeProduct.id}-${Date.now()}`,
                  productId: activeProduct.id,
                  painPoint,
                  frequencyCount: 1,
                  suggestedFix,
                  impactScore: 95,
                  effortScore: 40,
                  priorityScore: 95,
                  source: 'reach_diagnostic_engine',
                  status: 'Open',
                };
                setAppData((prev) => ({
                  ...prev,
                  roadmaps: {
                    ...(prev.roadmaps || {}),
                    [activeProduct.id]: [newItem, ...(prev.roadmaps?.[activeProduct.id] || [])],
                  },
                }));
                upsertRoadmapItemToSupabase(newItem);
              }}
              savedBrief={productBrief}
              onSaveMetrics={(nextMetrics) => {
                setAppData((prev) => ({
                  ...prev,
                  analytics: { ...prev.analytics, [activeProduct.id]: nextMetrics },
                }));
                syncAnalyticsToSupabase(activeProduct.id, nextMetrics);
              }}
              onSaveBrief={(brief, topLink) => {
                const hookNote =
                  topLink?.campaignHook && (topLink.clicks || 0) > 0
                    ? ` Top-clicked hook: "${topLink.campaignHook}" (${topLink.clicks} clicks).`
                    : '';
                const combinedPatterns = `${brief?.winningPatterns || ''}${hookNote}`.trim();

                setAppData((prev) => {
                  const nextProducts = combinedPatterns
                    ? prev.products.map((p) =>
                        p.id === activeProduct.id ? { ...p, winningPatterns: combinedPatterns } : p
                      )
                    : prev.products;
                  if (combinedPatterns) {
                    const updated = nextProducts.find((p) => p.id === activeProduct.id);
                    if (updated) syncProductToSupabase(updated);
                  }
                  return {
                    ...prev,
                    products: nextProducts,
                    ceoBriefs: { ...prev.ceoBriefs, [activeProduct.id]: brief },
                  };
                });
                logAgentAction({
                  productId: activeProduct.id,
                  agentName: 'CeoBrief',
                  action: 'generate_ceo_brief',
                  details: { winningPatterns: combinedPatterns },
                });
              }}
              onOpenApiSettings={() => setApiModalOpen(true)}
            />
          )}

          {activeTab === 'roadmap' && (
            <RoadmapModule
              key={activeProduct.id}
              product={activeProduct}
              roadmapItems={productRoadmap}
              metrics={productMetrics}
              onAddRoadmapItems={(newItems) => {
                setAppData((prev) => ({
                  ...prev,
                  roadmaps: {
                    ...(prev.roadmaps || {}),
                    [activeProduct.id]: [...newItems, ...(prev.roadmaps?.[activeProduct.id] || [])],
                  },
                }));
                newItems.forEach((it) => upsertRoadmapItemToSupabase(it));
              }}
              onUpdateRoadmapItem={(id, patch) => {
                setAppData((prev) => {
                  const list = (prev.roadmaps?.[activeProduct.id] || []).map((it) =>
                    it.id === id ? { ...it, ...patch } : it
                  );
                  const updated = list.find((it) => it.id === id);
                  if (updated) upsertRoadmapItemToSupabase(updated);
                  return {
                    ...prev,
                    roadmaps: { ...(prev.roadmaps || {}), [activeProduct.id]: list },
                  };
                });
              }}
              onDeleteRoadmapItem={(id) => {
                setAppData((prev) => ({
                  ...prev,
                  roadmaps: {
                    ...(prev.roadmaps || {}),
                    [activeProduct.id]: (prev.roadmaps?.[activeProduct.id] || []).filter(
                      (it) => it.id !== id
                    ),
                  },
                }));
                deleteRoadmapItemFromSupabase(id);
              }}
              onUpdateWinningPatterns={(patterns) => {
                const updated = { ...activeProduct, winningPatterns: patterns };
                handleSaveProduct(updated);
              }}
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
          supabaseSettings={supabaseSettings}
          onSaveSupabase={handleSaveSupabase}
          onMigrateToSupabase={() => migrateLocalDataToSupabase(appData)}
          onPullFromSupabase={handlePullFromSupabase}
        />
      )}

      {autopilotModalOpen && (
        <GlobalAutopilotModal
          onClose={() => setAutopilotModalOpen(false)}
          modes={autopilotModes}
          onSave={handleSaveAutopilotModes}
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
