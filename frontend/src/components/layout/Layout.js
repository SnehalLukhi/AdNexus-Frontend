import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useDispatch } from 'react-redux';
import { networkAPI, clientsAPI, setToken, admobAPI, adsenseAPI } from '../../utils/api';
import { useAuth } from '../../store/useAuth';
import { authSuccess } from '../../store/actions/authActions';
import { clearReportPages } from '../../store/slices/reportSlice';
import { usePermissions } from '../../hooks/usePermissions';
import { NO_DOMAINS_MSG, NO_DOMAINS_TITLE, hasAssignedInventory, canManageUsers } from '../../utils/permissions';
import { BrandMark } from '../ui/BrandLogo';
import ToastStack from '../ui/ToastStack';
import CommandPalette from '../ui/CommandPalette';
import { ConfirmDialogHost } from '../../hooks/useConfirmDialog';
import { rememberLastRoute } from '../../utils/lastRoute';
import { APP_TIMEZONE } from '../../utils/datetime';
import { buildFreshnessLabel, buildPublisherFreshnessLabel, relativeFreshness } from '../../utils/dataFreshness';
import WorkspaceSwitcher from './WorkspaceSwitcher';
import UserMenu from './UserMenu';
import { applyTheme, isDarkTheme, readStoredTheme } from '../../utils/theme';
import { getUserFacingMessage, logErrorForDebug } from '../../utils/userFacingError';
import { syncPresetsFromServer } from '../../utils/reportPresets';
import { COMBINED_SHEET_ID, COMBINED_SHEET_TITLE, sheetName, useRoiSheets } from '../../utils/report/roiSheets';
import AiAlertsBell from './AiAlertsBell';
import MobileBottomNav from './MobileBottomNav';
import AskDataDrawer from '../ai/AskDataDrawer';
import { loadAiStatus } from '../../utils/ai/presetAnalysis';
import {
  resolveActiveProduct,
  writeStoredProduct,
  getProduct,
  navItemsForProduct,
  ADSENSE_ENABLED,
} from '../../utils/productWorkspace';
import {
  NavIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  ShieldAlert,
} from '../ui/Icon';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';

// Sidebar sections: related pages sit together, each under a short caption.
const NAV_GROUPS = [
  { id: 'overview', label: 'Overview', pages: ['dashboard', 'admob-dashboard', 'adsense-dashboard'] },
  { id: 'performance', label: 'Performance', pages: ['reporting', 'admob-reporting', 'adsense-reporting', 'apps', 'websites', 'app-building'] },
  { id: 'profit', label: 'Profit & spend', pages: ['roi', 'admob-roi', 'adsense-roi', 'my-ads'] },
  { id: 'insights', label: 'Insights', pages: ['ai-forecast', 'ai-report'] },
  { id: 'saved', label: 'Saved', pages: ['presets', 'admob-presets', 'adsense-presets'] },
  { id: 'manage', label: 'Manage', pages: ['admin', 'team', 'domain-user'] },
  { id: 'support', label: 'Support', pages: ['help'] },
];
const navGroupIndex = (page) => {
  const i = NAV_GROUPS.findIndex((g) => g.pages.includes(page));
  return i === -1 ? NAV_GROUPS.length : i;
};
// Mobile bottom bar: up to 4 shortcuts to the most-used destinations, in this priority
// order, picked from whichever ones `navItems` already contains for the active product
// and the signed-in user's permissions. Every route here already exists in the sidebar —
// this is purely a faster path to it, never a new or different destination.
const BOTTOM_NAV_PRIORITY = [
  'dashboard', 'admob-dashboard', 'adsense-dashboard',
  'reporting', 'admob-reporting', 'adsense-reporting',
  'roi', 'admob-roi', 'adsense-roi',
  'apps', 'my-ads',
];
const BOTTOM_NAV_MAX = 4;

const FOCUS_KEY = 'adnexus.focusMode';
const ADMOB_ACCOUNT_KEY = 'adnexus.admobViewAccountId';

function readStoredAdmobAccountId() {
  try {
    return localStorage.getItem(ADMOB_ACCOUNT_KEY) || null;
  } catch {
    return null;
  }
}

function writeStoredAdmobAccountId(id) {
  try {
    if (id) localStorage.setItem(ADMOB_ACCOUNT_KEY, id);
    else localStorage.removeItem(ADMOB_ACCOUNT_KEY);
  } catch {
    /* ignore */
  }
}

function admobAccountLabel(a) {
  if (!a) return 'AdMob';
  const name = a.descriptiveName || a.accountId || 'AdMob account';
  if (a.accountId && a.descriptiveName && a.descriptiveName !== a.accountId) {
    return `${a.descriptiveName} · ${a.accountId}`;
  }
  return name;
}

function statusLabel(isMock, authError) {
  if (isMock) return 'Mock';
  if (authError) return 'Offline';
  return 'Live';
}

function readFocusMode() {
  try {
    const stored = localStorage.getItem(FOCUS_KEY);
    return stored === '1';
  } catch {
    return false;
  }
}

function pickDefaultNetworkId(networks = [], preferredId = null) {
  const list = Array.isArray(networks) ? networks : [];
  if (!list.length) return null;
  if (preferredId && list.some((n) => n.id === preferredId)) return preferredId;
  const media = list.find((n) => /mediamonetix/i.test(String(n.name || n.slug || '')));
  return (media || list[0])?.id || null;
}

function networkOptionLabel(n) {
  if (!n) return '';
  const name = n.name || n.displayName || 'Network';
  return n.networkCode ? `${name} · ${n.networkCode}` : name;
}

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const { canPage, hasAnyPage, visibility } = usePermissions();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [networkInfo, setNetworkInfo] = useState(null);
  const [isMock, setIsMock] = useState(false);
  const [accountNetworks, setAccountNetworks] = useState([]);
  const [viewClientId, setViewClientId] = useState(null);
  const [switchingNetwork, setSwitchingNetwork] = useState(false);
  const [verDismissed, setVerDismissed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(readFocusMode);
  // ROI sheets (one per Ads account, added by an admin) list under ROI in the sidebar.
  const roiSheets = useRoiSheets(user?.id);
  const [roiOpen, setRoiOpen] = useState(() => {
    try { return localStorage.getItem('adnexus.roiSheetsOpen') !== '0'; } catch { return true; }
  });
  const toggleRoiOpen = useCallback(() => {
    setRoiOpen((open) => {
      try { localStorage.setItem('adnexus.roiSheetsOpen', open ? '0' : '1'); } catch { /* ignore */ }
      return !open;
    });
  }, []);
  const [darkMode, setDarkMode] = useState(() => readStoredTheme() === 'dark');
  const [publisherFreshness, setPublisherFreshness] = useState(null);
  const [publisherAccountLabel, setPublisherAccountLabel] = useState(null);
  const [admobAccounts, setAdmobAccounts] = useState([]);
  const [viewAdmobAccountId, setViewAdmobAccountId] = useState(() => (
    isAdmin ? readStoredAdmobAccountId() : null
  ));

  // Bring saved presets in from the server (and upload any that exist only in this browser).
  useEffect(() => {
    if (user?.id) syncPresetsFromServer(user.id);
  }, [user?.id]);

  // AI-only nav items (Weekly report) show only when AI is on for the account.
  const [aiEnabled, setAiEnabled] = useState(false);
  useEffect(() => {
    if (!user?.id) return undefined;
    let alive = true;
    loadAiStatus().then((s) => { if (alive) setAiEnabled(Boolean(s?.enabled)); });
    return () => { alive = false; };
  }, [user?.id]);

  const toggleFocusMode = useCallback(() => {
    setFocusMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(FOCUS_KEY, next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const toggleDarkMode = useCallback(() => {
    const next = applyTheme(isDarkTheme() ? 'light' : 'dark');
    setDarkMode(next === 'dark');
  }, []);

  const refreshNetworkInfo = useCallback(async (clientId) => {
    try {
      const info = await networkAPI.getInfo(clientId || undefined);
      setNetworkInfo(info);
      setIsMock(!!info.isMock);
    } catch (err) {
      const data = err?.response?.data;
      setIsMock(!!data?.isMock);
      if (data?.error) {
        setNetworkInfo({
          displayName: 'Connection issue',
          isMock: false,
          authError: data.error,
          authCode: data.code,
        });
      }
    }
  }, []);

  // Load networks once per user. Domain users must stay on accessible-networks
  // (never fall back to /me which lists every account network).
  useEffect(() => {
    let cancelled = false;
    const applyList = (list, activeId) => {
      if (cancelled) return;
      const networks = (list || []).filter((n) => !n.isPending && n.networkCode && n.id);
      setAccountNetworks(networks);
      setViewClientId((prev) => {
        if (prev && networks.some((n) => n.id === prev)) return prev;
        const preferred = user?.clientId || activeId;
        if (preferred && networks.some((n) => n.id === preferred)) return preferred;
        return pickDefaultNetworkId(networks, preferred);
      });
    };

    (async () => {
      try {
        const d = await clientsAPI.accessibleNetworks();
        applyList(d?.networks, d?.activeClientId || user?.clientId);
        return;
      } catch (_) {
        /* fall through */
      }
      if (isAdmin) {
        try {
          const d = await clientsAPI.networks();
          applyList(d?.networks, d?.activeClientId || user?.clientId);
          return;
        } catch (_) { /* try me */ }
        try {
          const d = await clientsAPI.me();
          applyList(d?.networks, d?.activeClientId || d?.id);
          return;
        } catch (_) { /* empty */ }
      } else {
        // Domain user: only their linked client — never the full account list.
        try {
          const d = await clientsAPI.me();
          const self = d?.id || user?.clientId;
          const fromMe = (d?.networks || []).filter((n) => n.id === self);
          applyList(fromMe.length ? fromMe : (self ? [{
            id: self,
            name: d?.name || d?.displayName,
            networkCode: d?.networkCode,
          }] : []), self);
          return;
        } catch (_) { /* empty */ }
      }
      if (!cancelled) setAccountNetworks([]);
    })();

    return () => { cancelled = true; };
  }, [user?.id, isAdmin]);

  // Domain users: never switch session network — combined view uses headers only.
  useEffect(() => {
    if (!isAdmin) return undefined;
    const id = viewClientId || user?.clientId;
    if (!id) return undefined;
    refreshNetworkInfo(id);
    return undefined;
  }, [isAdmin, viewClientId, user?.clientId, refreshNetworkInfo]);

  // Domain / single-tenant: currency chip from linked primary client only.
  useEffect(() => {
    if (isAdmin) return undefined;
    const id = user?.clientId;
    if (!id) return undefined;
    refreshNetworkInfo(id);
    return undefined;
  }, [isAdmin, user?.clientId, refreshNetworkInfo]);

  const switchNetwork = useCallback(async (clientId) => {
    const nextId = String(clientId || '').trim();
    if (!nextId || nextId === String(viewClientId || '')) return;
    if (!accountNetworks.some((n) => n.id === nextId)) return;
    setSwitchingNetwork(true);
    // Update view immediately so Dashboard/Reporting follow the select even if
    // session persist fails (domain users may only have header override).
    setViewClientId(nextId);
    try {
      const data = await clientsAPI.setActiveNetwork(nextId);
      if (data?.activeClientId) setViewClientId(data.activeClientId);
      if (data?.token && data?.user) {
        setToken(data.token);
        dispatch(clearReportPages());
        dispatch(authSuccess(data.user));
      }
      await refreshNetworkInfo(data?.activeClientId || nextId);
    } catch (err) {
      logErrorForDebug(err, 'Switch network');
      // Keep local viewClientId — X-Gam-Client-Id still scopes API calls.
      try {
        await refreshNetworkInfo(nextId);
      } catch (_) { /* ignore */ }
    } finally {
      setSwitchingNetwork(false);
    }
  }, [accountNetworks, viewClientId, dispatch, refreshNetworkInfo]);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  useEffect(() => {
    rememberLastRoute(location.pathname);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('sidebar-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('sidebar-open');
    };
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.key === '[') {
        e.preventDefault();
        toggleFocusMode();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [toggleFocusMode]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true, state: { resetKey: Date.now() } });
  };
  const go = (to) => { navigate(to); setMenuOpen(false); };
  const profileRoute = isAdmin ? '/admin' : (canPage('domain-user') ? '/domain-user' : null);
  const goProfile = () => {
    if (profileRoute) go(profileRoute);
  };

  const allowedProducts = React.useMemo(() => {
    const ids = [];
    const pages = visibility?.pages || {};
    if (isAdmin || pages.dashboard || pages.reporting || pages.roi || pages.myAds || pages.domainUser) {
      ids.push('gam');
    }
    if (isAdmin || pages.admob) ids.push('admob');
    if (ADSENSE_ENABLED && (isAdmin || pages.adsense !== false)) ids.push('adsense');
    return ids.length ? ids : ['gam'];
  }, [visibility, isAdmin]);

  const resolvedProduct = resolveActiveProduct(location.pathname);
  const activeProduct = allowedProducts.includes(resolvedProduct) ? resolvedProduct : 'gam';
  const productMeta = getProduct(activeProduct);

  const handleProductChange = useCallback((nextId) => {
    writeStoredProduct(nextId);
    const home = getProduct(nextId).home;
    navigate(home);
    setMenuOpen(false);
  }, [navigate]);

  useEffect(() => {
    writeStoredProduct(activeProduct);
    document.documentElement.setAttribute('data-product', activeProduct);
    return () => {
      document.documentElement.removeAttribute('data-product');
    };
  }, [activeProduct]);

  useEffect(() => {
    if (activeProduct !== 'admob' && activeProduct !== 'adsense') {
      setPublisherFreshness(null);
      setPublisherAccountLabel(null);
      return undefined;
    }
    let cancelled = false;
    const api = activeProduct === 'admob' ? admobAPI : adsenseAPI;
    const freshParams = activeProduct === 'admob' && isAdmin && viewAdmobAccountId
      ? { accountId: viewAdmobAccountId }
      : undefined;
    (async () => {
      try {
        const fresh = await api.freshness(freshParams).catch(() => null);
        if (cancelled) return;
        setPublisherFreshness(fresh);
        if (activeProduct === 'admob' && isAdmin && admobAccounts.length) {
          const selected = admobAccounts.find((a) => a.id === viewAdmobAccountId) || admobAccounts[0];
          setPublisherAccountLabel(admobAccountLabel(selected) || fresh?.accountLabel || 'AdMob');
        } else {
          setPublisherAccountLabel(
            fresh?.accountLabel
            || (fresh?.accountCount
              ? `${fresh.accountCount} account${fresh.accountCount === 1 ? '' : 's'}`
              : (activeProduct === 'admob' ? 'No AdMob account' : 'No AdSense account'))
          );
        }
      } catch {
        if (!cancelled) {
          setPublisherFreshness(null);
          setPublisherAccountLabel(null);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [activeProduct, isAdmin, viewAdmobAccountId, admobAccounts]);

  // Admin: load AdMob accounts for switcher (scoped to current GAM client).
  useEffect(() => {
    if (!isAdmin || activeProduct !== 'admob') {
      if (activeProduct !== 'admob') setAdmobAccounts([]);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await admobAPI.listAccounts();
        if (cancelled) return;
        const list = (res?.accounts || []).filter((a) => a.hasRefreshToken && a.isActive !== false);
        setAdmobAccounts(list);
        setViewAdmobAccountId((prev) => {
          const stored = prev || readStoredAdmobAccountId();
          if (stored && list.some((a) => a.id === stored)) {
            writeStoredAdmobAccountId(stored);
            return stored;
          }
          const next = list[0]?.id || null;
          writeStoredAdmobAccountId(next);
          return next;
        });
      } catch (err) {
        logErrorForDebug(err, 'admob accounts');
        if (!cancelled) setAdmobAccounts([]);
      }
    })();
    return () => { cancelled = true; };
  }, [isAdmin, activeProduct, viewClientId]);

  const switchAdmobAccount = useCallback((accountId) => {
    if (!accountId) return;
    setViewAdmobAccountId(accountId);
    writeStoredAdmobAccountId(accountId);
    const selected = admobAccounts.find((a) => a.id === accountId);
    if (selected) setPublisherAccountLabel(admobAccountLabel(selected));
  }, [admobAccounts]);

  const navItems = navItemsForProduct(activeProduct).filter((i) => {
    if (i.requiresAi && !aiEnabled) return false;
    if (i.adminOnly) return isAdmin;
    if (i.managerOnly) return canManageUsers(user);
    if (i.always) return true;
    if (i.page) return canPage(i.page);
    return true;
  }).sort((a, b) => navGroupIndex(a.page) - navGroupIndex(b.page));

  // Same navItems the sidebar already renders — just a curated top-4 subset for the
  // mobile bottom bar, in priority order, deduped by route.
  const bottomNavItems = (() => {
    const seen = new Set();
    const picked = [];
    for (const page of BOTTOM_NAV_PRIORITY) {
      const item = navItems.find((i) => i.page === page);
      if (item && !seen.has(item.to)) {
        seen.add(item.to);
        picked.push(item);
      }
      if (picked.length >= BOTTOM_NAV_MAX) break;
    }
    return picked;
  })();
  const bottomNavActive = bottomNavItems.some(
    (i) => location.pathname === i.to || location.pathname.startsWith(`${i.to}/`)
  );

  const noInventoryAssigned = !!user && user.role !== 'admin' && !hasAssignedInventory(user)
    && activeProduct === 'gam';
  const noAccess = !!user && !isAdmin && (!hasAnyPage || noInventoryAssigned);
  const authError = activeProduct === 'gam' && !isMock && networkInfo?.authError;
  const liveText = statusLabel(isMock, authError);
  const currencyCode = networkInfo?.currencyCode || 'USD';
  const tzShort = APP_TIMEZONE === 'Asia/Singapore' ? 'SGT' : APP_TIMEZONE;
  const publisherSyncAt = publisherFreshness?.lastSyncAt || null;
  const freshnessTitle = activeProduct === 'gam'
    ? (buildFreshnessLabel(networkInfo, { tzLabel: tzShort }) || liveText)
    : (buildPublisherFreshnessLabel(publisherSyncAt, {
      productLabel: productMeta.label,
      tzLabel: tzShort,
    }) || liveText);

  const gv = networkInfo?.gamVersion;
  const verStatus = gv?.status;
  const showVerWarn = isAdmin && !verDismissed
    && (verStatus === 'approaching' || verStatus === 'deprecated' || verStatus === 'sunset');
  const verMessage = (() => {
    if (!gv) return '';
    if (verStatus === 'sunset')
      return `Ad network API ${gv.version} is no longer supported (sunset ${gv.sunsetDate}). Live data may stop working — update GAM_API_VERSION in .env to the latest version.`;
    if (verStatus === 'deprecated')
      return `Ad network API ${gv.version} is deprecated and will stop working in ${gv.sunsetDate}. Update GAM_API_VERSION in .env soon.`;
    return `Heads up: Ad network API ${gv.version} will be deprecated in ${gv.deprecationDate} and stop working in ${gv.sunsetDate}. Plan to update GAM_API_VERSION in .env.`;
  })();

  const canSwitchNetwork = isAdmin && accountNetworks.length > 1;
  // Domain users never see network chrome — they get a combined multi-network view.
  const showNetworkChrome = isAdmin && (networkInfo || accountNetworks.length > 0);
  const canSwitchAdmobAccount = isAdmin && admobAccounts.length > 1;
  const activeAdmobAccount = admobAccounts.find((a) => a.id === viewAdmobAccountId) || admobAccounts[0] || null;
  const activeNetwork = accountNetworks.find((n) => n.id === viewClientId)
    || accountNetworks.find((n) => n.id === user?.clientId)
    || null;
  const networkLabelText = activeNetwork
    ? networkOptionLabel(activeNetwork)
    : (networkInfo
      ? `${networkInfo.displayName || 'Network'}${networkInfo.networkCode ? ` · ${networkInfo.networkCode}` : ''}`
      : '');

  // Workspace scope for the switcher: GAM network (admin) or AdMob account (admin), else a static label.
  const workspaceScope = (() => {
    if (activeProduct === 'gam') {
      if (!showNetworkChrome) return null;
      return {
        title: 'Network',
        label: networkLabelText,
        options: canSwitchNetwork ? accountNetworks.map((n) => ({ id: n.id, label: networkOptionLabel(n) })) : [],
        value: viewClientId || activeNetwork?.id || '',
        onChange: canSwitchNetwork ? switchNetwork : undefined,
        disabled: switchingNetwork,
      };
    }
    if (activeProduct === 'admob') {
      return {
        title: 'AdMob account',
        label: admobAccountLabel(activeAdmobAccount) || publisherAccountLabel || 'AdMob',
        options: canSwitchAdmobAccount ? admobAccounts.map((a) => ({ id: a.id, label: admobAccountLabel(a) })) : [],
        value: viewAdmobAccountId || activeAdmobAccount?.id || '',
        onChange: canSwitchAdmobAccount ? switchAdmobAccount : undefined,
      };
    }
    return { title: 'AdSense account', label: publisherAccountLabel || 'AdSense', options: [] };
  })();

  const userLinks = [
    isAdmin ? { label: 'Admin settings', icon: 'admin', onSelect: () => go('/admin') } : null,
    canManageUsers(user) ? { label: 'Manage team', icon: 'team', onSelect: () => go('/team') } : null,
    canPage('domain-user') ? { label: 'My profile', icon: 'profile', onSelect: () => go('/domain-user') } : null,
    { label: 'Google Sheets', icon: 'sheets', onSelect: () => go('/google-sheets') },
  ].filter(Boolean);

  const syncText = (() => {
    if (isMock) return 'Sample data';
    if (authError) return 'Offline';
    if (activeProduct === 'gam' && networkInfo?.gamLastSyncedAt) return `Synced ${relativeFreshness(networkInfo.gamLastSyncedAt) || '—'}`;
    if (activeProduct !== 'gam' && publisherSyncAt) return `Synced ${relativeFreshness(publisherSyncAt) || '—'}`;
    return liveText;
  })();
  const syncTone = isMock ? 'is-mock' : (authError ? 'is-error' : 'is-live');

  // Small divider in the flat nav between the analytics pages and the manage / help pages.
  const MANAGE_PAGES = ['admin', 'team', 'domain-user', 'help'];
  const firstManageIdx = navItems.findIndex((i) => MANAGE_PAGES.includes(i.page));

  // Breadcrumb for the header: section › current page (› id for detail pages like /apps/APP-1003).
  const crumbs = (() => {
    const path = location.pathname;
    const hit = [...navItems]
      .sort((x, y) => String(y.to).length - String(x.to).length)
      .find((i) => path === i.to || path.startsWith(`${i.to}/`));
    if (!hit) return [];
    const section = MANAGE_PAGES.includes(hit.page) ? 'Manage' : 'Overview';
    const out = [{ label: section }, { label: hit.label, to: path === hit.to ? null : hit.to }];
    const rest = path.slice(hit.to.length).split('/').filter(Boolean);
    if (rest.length && rest[0] !== 'sheet') out.push({ label: decodeURIComponent(rest[0]).toUpperCase() });
    return out;
  })();

  return (
    <div className={`ax-app${focusMode ? ' is-rail' : ''}${menuOpen ? ' is-drawer-open' : ''}`}>
      {authError && (
        <div className="ax-banner is-error" role="alert">
          <strong>Connection issue</strong>
          <span className="ax-banner-text">{networkInfo.authError}</span>
          {isAdmin && (
            <button type="button" className="ax-banner-action" onClick={() => go('/admin?oauth=1')}>
              Open client settings
            </button>
          )}
        </div>
      )}

      {showVerWarn && (
        <div className={`ax-banner ${verStatus === 'sunset' ? 'is-error' : 'is-warn'}`} role="status">
          <span className="ax-banner-text">{verMessage}</span>
          <button type="button" className="ax-banner-close" onClick={() => setVerDismissed(true)} aria-label="Dismiss">
            <X size={14} strokeWidth={2} />
          </button>
        </div>
      )}

      {menuOpen && (
        <button type="button" className="ax-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
      )}

      <div className="ax-frame">
        <aside className={`ax-side${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
          <div className="ax-side-head">
            <div className="ax-brand">
              <BrandMark size={24} className="ax-logo" />
              {!focusMode && <span className="ax-brand-name">AdNexus</span>}
            </div>
            <button type="button" className="ax-iconbtn ax-drawer-close" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>

          <WorkspaceSwitcher
            productId={activeProduct}
            allowedProductIds={allowedProducts}
            onProductChange={handleProductChange}
            scope={workspaceScope}
            currency={currencyCode}
            timezone={tzShort}
            collapsed={focusMode}
          />

          <nav className="ax-nav">
            {navItems.map((item, idx) => {
              const divider = idx === firstManageIdx && idx > 0 ? <div className="ax-nav-sep" role="separator" /> : null;
              const hasSheets = item.to === '/roi' && activeProduct === 'gam' && roiSheets.length > 0;
              const link = (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={hasSheets}
                  title={focusMode ? item.label : undefined}
                  className={({ isActive }) => `ax-nav-link${isActive ? ' is-active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <NavIcon page={item.icon || item.page} size={17} />
                  <span className="ax-nav-label">{item.label}</span>
                </NavLink>
              );
              if (!hasSheets) return <React.Fragment key={item.to}>{divider}{link}</React.Fragment>;
              const open = roiOpen || location.pathname.startsWith('/roi/sheet/');
              return (
                <React.Fragment key={item.to}>
                  {divider}
                  <div className="ax-nav-group">
                    <div className="ax-nav-row">
                      {link}
                      {!focusMode && (
                        <button
                          type="button"
                          className={`ax-nav-toggle${open ? ' is-open' : ''}`}
                          onClick={toggleRoiOpen}
                          aria-expanded={open}
                          aria-label={open ? 'Hide ROI sheets' : 'Show ROI sheets'}
                        >
                          <ChevronDown size={14} strokeWidth={2} aria-hidden />
                        </button>
                      )}
                    </div>
                    {open && !focusMode && (
                      <div className="ax-nav-sub">
                        {roiSheets.length > 1 && (
                          <NavLink
                            to={`/roi/sheet/${COMBINED_SHEET_ID}`}
                            className={({ isActive }) => `ax-nav-sublink${isActive ? ' is-active' : ''}`}
                            onClick={() => setMenuOpen(false)}
                          >
                            {COMBINED_SHEET_TITLE}
                          </NavLink>
                        )}
                        {roiSheets.map((sheet) => (
                          <NavLink
                            key={sheet.id}
                            to={`/roi/sheet/${sheet.id}`}
                            title={sheetName(sheet)}
                            className={({ isActive }) => `ax-nav-sublink${isActive ? ' is-active' : ''}`}
                            onClick={() => setMenuOpen(false)}
                          >
                            {sheetName(sheet)}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                </React.Fragment>
              );
            })}
          </nav>

          <div className="ax-side-foot">
            <UserMenu
              username={user?.username}
              roleLabel={isAdmin ? 'Administrator' : 'Domain user'}
              collapsed={focusMode}
              darkMode={darkMode}
              onToggleTheme={toggleDarkMode}
              onProfile={profileRoute ? goProfile : null}
              links={userLinks}
              onLogout={handleLogout}
            />
            <button
              type="button"
              className="ax-iconbtn ax-rail-toggle"
              onClick={toggleFocusMode}
              title={focusMode ? 'Expand sidebar ([)' : 'Collapse sidebar ([)'}
              aria-label={focusMode ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-pressed={focusMode}
            >
              {focusMode ? <PanelLeftOpen size={16} strokeWidth={1.75} /> : <PanelLeftClose size={16} strokeWidth={1.75} />}
            </button>
          </div>
        </aside>

        <div className="ax-body">
          <header className="ax-top">
            <button
              type="button"
              className="ax-iconbtn ax-menu-btn"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <Menu size={18} strokeWidth={1.75} />
            </button>
            <span className="ax-top-brand"><BrandMark size={22} className="ax-logo" /></span>
            <nav className="ax-crumbs" aria-label="Breadcrumb">
              {crumbs.map((c, idx) => {
                const last = idx === crumbs.length - 1;
                return (
                  <React.Fragment key={`${c.label}-${idx}`}>
                    {idx > 0 && <ChevronRight size={14} strokeWidth={1.75} aria-hidden />}
                    {c.to && !last
                      ? <NavLink to={c.to} className="ax-crumb">{c.label}</NavLink>
                      : <span className={`ax-crumb${last ? ' is-current' : ''}`} aria-current={last ? 'page' : undefined}>{c.label}</span>}
                  </React.Fragment>
                );
              })}
            </nav>
            <span className="ax-top-sp" />
            <button
              type="button"
              className="ax-search"
              onClick={() => window.dispatchEvent(new Event('adnexus:open-command-palette'))}
            >
              <Search size={15} strokeWidth={1.75} aria-hidden />
              <span className="ax-search-label">Search pages and presets…</span>
              <kbd className="ax-kbd">Ctrl K</kbd>
            </button>
            <span className={`ax-sync ${syncTone}`} title={freshnessTitle}>
              <span className="ax-sync-dot" aria-hidden />
              <span className="ax-sync-text">{syncText}</span>
            </span>
            <AiAlertsBell isAdmin={isAdmin} variant="top" />
          </header>

          <main className="ax-main">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                style={{ minHeight: '100%' }}
              >
                {noAccess ? (
                  <div className="no-access-wrap">
                    <div className="no-access-card">
                      <div className="no-access-icon" aria-hidden>
                        <ShieldAlert size={28} strokeWidth={1.75} />
                      </div>
                      <h2 className="no-access-title">{noInventoryAssigned ? NO_DOMAINS_TITLE : 'Access Restricted'}</h2>
                      <p className="no-access-msg">
                        {noInventoryAssigned
                          ? NO_DOMAINS_MSG
                          : "You don't have permission to access this resource. Please contact your administrator."}
                      </p>
                    </div>
                  </div>
                ) : (
                  <Outlet
                    key={darkMode ? 'dark' : 'light'}
                    context={{
                      networkInfo,
                      isMock,
                      viewClientId: isAdmin ? (viewClientId || user?.clientId || null) : null,
                      accountNetworks,
                      switchNetwork: isAdmin ? switchNetwork : undefined,
                      switchingNetwork: isAdmin ? switchingNetwork : false,
                      mergeNetworkIds: isAdmin
                        ? null
                        : accountNetworks.map((n) => n.id).filter(Boolean),
                      activeProduct,
                      viewAdmobAccountId: isAdmin ? (viewAdmobAccountId || null) : null,
                      admobAccounts,
                      switchAdmobAccount,
                      canSwitchAdmobAccount,
                    }}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
          <ToastStack />
          <ConfirmDialogHost />
          <CommandPalette />
          {user ? <AskDataDrawer userId={user.id} /> : null}
          <MobileBottomNav
            items={bottomNavItems}
            onMore={() => setMenuOpen(true)}
            moreActive={!bottomNavActive}
          />
        </div>
      </div>
    </div>
  );
}
