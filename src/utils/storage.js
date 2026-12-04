const DATA_STORAGE_KEY = 'uagh_app_data_v1';
const SETTINGS_STORAGE_KEY = 'uagh_gemini_settings_v1';
const SUPABASE_SETTINGS_KEY = 'uagh_supabase_settings_v1';
const AUTOPILOT_MODES_KEY = 'uagh_autopilot_modes_v1';

export const DEFAULT_AUTOPILOT_MODES = {
  daily_content: 'APPROVAL',
  crm_outreach: 'APPROVAL',
  aso_spy: 'APPROVAL',
  ceo_brief: 'FULL_AUTO',
  community_reply: 'APPROVAL',
};

export function loadAutopilotModes() {
  try {
    const raw = localStorage.getItem(AUTOPILOT_MODES_KEY);
    if (!raw) return { ...DEFAULT_AUTOPILOT_MODES };
    return { ...DEFAULT_AUTOPILOT_MODES, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_AUTOPILOT_MODES };
  }
}

export function saveAutopilotModes(modes) {
  try {
    localStorage.setItem(AUTOPILOT_MODES_KEY, JSON.stringify(modes));
  } catch (err) {
    console.error('Failed to save autopilot modes:', err);
  }
}

export const DEFAULT_MODEL = 'gemini-2.5-flash';

export const SAMPLE_PRODUCT_ID = 'demo-app-1';

export function getSeedData() {
  return {
    theme: 'dark',
    activeProductId: SAMPLE_PRODUCT_ID,
    products: [
      {
        id: SAMPLE_PRODUCT_ID,
        name: 'Demo App',
        type: 'Android App',
        url: 'https://play.google.com/store/apps/details?id=com.demo.focusflow',
        targetAudience:
          'College students, competitive exam aspirants (JEE/NEET/UPSC), and remote workers in India aged 18–30 looking to beat phone addiction.',
        coreFeatures: [
          'Smart Pomodoro timer with distraction-blocking app lock',
          'Daily Focus Score & study streak leaderboard',
          'Offline white-noise & lo-fi focus soundscapes',
          'Subject-wise time tracker & exam countdown widget',
        ],
        pricingModel:
          'Freemium: Free core timer (with light AdMob banner) + ₹99/month Pro for unlimited subjects, strict app lock, and cloud backup.',
        competitors: ['Forest', 'Regain', 'Flipd'],
        doNotSay: [
          '100% guaranteed exam rank',
          'zero ads forever',
          'free lifetime pro',
          'cures ADHD',
          'official UPSC partner',
        ],
      },
    ],
    contentCalendar: [
      {
        id: 'cnt-1',
        productId: SAMPLE_PRODUCT_ID,
        feature: 'Smart Pomodoro timer with distraction-blocking app lock',
        language: 'Hinglish',
        format: '30-sec Reel/Short Script with 3-second hook',
        content:
          '[0-3s HOOK]: "Padhai karne baithe the aur 2 ghante Reels mein chale gaye? Relatable?"\n\n[3-15s PROBLEM & SOLUTION]: "Main bhi yahi karta tha, jab tak maine Demo App ka Smart Pomodoro App Lock try nahi kiya. Bas 25 min ka timer lagao aur Instagram/YouTube automatic lock ho jaate hain."\n\n[15-25s PROOF]: "Daily Focus Score dekho aur apna study streak track karo — bina kisi guilt ke."\n\n[25-30s CTA]: "Link bio/description mein hai, aaj hi try karo: https://play.google.com/store/apps/details?id=com.demo.focusflow"',
        qa: {
          hasLink: true,
          forbiddenFound: [],
          toneNatural: true,
          passed: true,
          notes: 'Link included, zero forbidden claims, natural Hinglish hook.',
        },
        status: 'Posted',
        createdAt: '2026-11-28T10:30:00.000Z',
      },
      {
        id: 'cnt-2',
        productId: SAMPLE_PRODUCT_ID,
        feature: 'Offline white-noise & lo-fi soundscapes',
        language: 'English',
        format: 'Telegram Post',
        content:
          'Late-night study session without Wi-Fi? 🎧\n\nDemo App includes built-in offline white noise & lo-fi soundscapes so you can block out distractions anywhere — hostel, library, or commute.\n\nPair it with our subject-wise timer to see exactly how many deep-work hours you logged this week.\n\nDownload on Play Store: https://play.google.com/store/apps/details?id=com.demo.focusflow',
        qa: {
          hasLink: true,
          forbiddenFound: [],
          toneNatural: true,
          passed: true,
          notes: 'Clean Telegram formatting with direct Play Store link.',
        },
        status: 'Approved',
        createdAt: '2026-12-01T14:15:00.000Z',
      },
    ],
    leads: [
      {
        id: 'lead-1',
        productId: SAMPLE_PRODUCT_ID,
        name: 'Aarav Sharma',
        platform: 'Instagram (@aarav.studies)',
        followers: '42K Micro-Influencer',
        status: 'Warm',
        notes: 'Posts daily UPSC study vlogs & desk setups. Responded positively to story comment.',
        lastPitch: '',
      },
      {
        id: 'lead-2',
        productId: SAMPLE_PRODUCT_ID,
        name: 'Sneha Verma',
        platform: 'YouTube (Sneha MedLife)',
        followers: '68K Creator',
        status: 'Hot',
        notes: 'NEET preparation channel. Asked for a Pro trial code to test app lock feature.',
        lastPitch: '',
      },
      {
        id: 'lead-3',
        productId: SAMPLE_PRODUCT_ID,
        name: 'CodeCampus Club',
        platform: 'Telegram (t.me/codecampus_in)',
        followers: '15K Community',
        status: 'Cold',
        notes: 'Engineering student community sharing productivity tools and hackathon updates.',
        lastPitch: '',
      },
      {
        id: 'lead-4',
        productId: SAMPLE_PRODUCT_ID,
        name: 'Rohan Kulkarni',
        platform: 'X / Twitter (@rohan_builds)',
        followers: '19K Tech/Indie',
        status: 'Converted',
        notes: 'Posted a thread reviewing productivity apps; drove 310 installs.',
        lastPitch: '',
      },
    ],
    analytics: {
      [SAMPLE_PRODUCT_ID]: [
        { id: 'w1', week: 'Week 1 (Oct 26)', installs: 820, uninstalls: 290, activeUsers: 1450, revenue: 42 },
        { id: 'w2', week: 'Week 2 (Nov 02)', installs: 960, uninstalls: 310, activeUsers: 1780, revenue: 58 },
        { id: 'w3', week: 'Week 3 (Nov 09)', installs: 1140, uninstalls: 360, activeUsers: 2120, revenue: 74 },
        { id: 'w4', week: 'Week 4 (Nov 16)', installs: 1080, uninstalls: 420, activeUsers: 2340, revenue: 79 },
        { id: 'w5', week: 'Week 5 (Nov 23)', installs: 1390, uninstalls: 410, activeUsers: 2890, revenue: 105 },
        { id: 'w6', week: 'Week 6 (Nov 30)', installs: 1620, uninstalls: 445, activeUsers: 3410, revenue: 132 },
      ],
    },
    asoResults: {},
    ceoBriefs: {},
    dailyPacks: {},
    roadmaps: {},
    trackedLinks: [],
    reachViews: {},
  };
}

export function loadAppData() {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) {
      const seed = getSeedData();
      saveAppData(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.products) || parsed.products.length === 0) {
      const seed = getSeedData();
      saveAppData(seed);
      return seed;
    }
    return {
      theme: parsed.theme || 'dark',
      activeProductId: parsed.activeProductId || parsed.products[0].id,
      products: parsed.products,
      contentCalendar: Array.isArray(parsed.contentCalendar) ? parsed.contentCalendar : [],
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      analytics: parsed.analytics && typeof parsed.analytics === 'object' ? parsed.analytics : {},
      asoResults: parsed.asoResults && typeof parsed.asoResults === 'object' ? parsed.asoResults : {},
      ceoBriefs: parsed.ceoBriefs && typeof parsed.ceoBriefs === 'object' ? parsed.ceoBriefs : {},
      dailyPacks: parsed.dailyPacks && typeof parsed.dailyPacks === 'object' ? parsed.dailyPacks : {},
      roadmaps: parsed.roadmaps && typeof parsed.roadmaps === 'object' ? parsed.roadmaps : {},
      trackedLinks: Array.isArray(parsed.trackedLinks) ? parsed.trackedLinks : [],
      reachViews: parsed.reachViews && typeof parsed.reachViews === 'object' ? parsed.reachViews : {},
    };
  } catch {
    const seed = getSeedData();
    saveAppData(seed);
    return seed;
  }
}

export function saveAppData(data) {
  try {
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save app data to localStorage:', err);
  }
}

export function loadGeminiSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return { apiKey: '', model: DEFAULT_MODEL };
    }
    const parsed = JSON.parse(raw);
    return {
      apiKey: parsed.apiKey || '',
      model: parsed.model || DEFAULT_MODEL,
    };
  } catch {
    return { apiKey: '', model: DEFAULT_MODEL };
  }
}

export function saveGeminiSettings(settings) {
  try {
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({
        apiKey: (settings.apiKey || '').trim(),
        model: settings.model || DEFAULT_MODEL,
      })
    );
  } catch (err) {
    console.error('Failed to save Gemini settings:', err);
  }
}

export function loadSupabaseSettings() {
  try {
    const raw = localStorage.getItem(SUPABASE_SETTINGS_KEY);
    if (!raw) {
      return {
        url: import.meta.env.VITE_SUPABASE_URL || '',
        anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
      };
    }
    const parsed = JSON.parse(raw);
    return {
      url: parsed.url || import.meta.env.VITE_SUPABASE_URL || '',
      anonKey: parsed.anonKey || import.meta.env.VITE_SUPABASE_ANON_KEY || '',
    };
  } catch {
    return { url: '', anonKey: '' };
  }
}

export function saveSupabaseSettings(settings) {
  try {
    localStorage.setItem(
      SUPABASE_SETTINGS_KEY,
      JSON.stringify({
        url: (settings.url || '').trim(),
        anonKey: (settings.anonKey || '').trim(),
      })
    );
  } catch (err) {
    console.error('Failed to save Supabase settings:', err);
  }
}

export function exportBackupJson(appData) {
  const payload = {
    app: 'Universal AI Growth Hub',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: appData,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `growth-hub-backup-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  const data = parsed?.data ? parsed.data : parsed;
  if (!data || !Array.isArray(data.products) || data.products.length === 0) {
    throw new Error('Invalid backup file: missing products array.');
  }
  return {
    theme: data.theme || 'dark',
    activeProductId: data.activeProductId || data.products[0].id,
    products: data.products,
    contentCalendar: Array.isArray(data.contentCalendar) ? data.contentCalendar : [],
    leads: Array.isArray(data.leads) ? data.leads : [],
    analytics: data.analytics && typeof data.analytics === 'object' ? data.analytics : {},
    asoResults: data.asoResults && typeof data.asoResults === 'object' ? data.asoResults : {},
    ceoBriefs: data.ceoBriefs && typeof data.ceoBriefs === 'object' ? data.ceoBriefs : {},
    dailyPacks: data.dailyPacks && typeof data.dailyPacks === 'object' ? data.dailyPacks : {},
    roadmaps: data.roadmaps && typeof data.roadmaps === 'object' ? data.roadmaps : {},
    trackedLinks: Array.isArray(data.trackedLinks) ? data.trackedLinks : [],
    reachViews: data.reachViews && typeof data.reachViews === 'object' ? data.reachViews : {},
  };
}
