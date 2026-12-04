import React, { useState, useEffect, useMemo } from "react";
import {
  KineticRoleThemeProvider,
  MyIITBHubLayout,
  PortalWorkspaceLayout,
  loadKineticRemotes,
  Palette,
  Layers,
  Component,
  Sparkles,
  Briefcase,
  Sliders,
  FileText,
  type KineticUser,
} from "@iitb/kinetic-shell";
import {
  PluginRegistry,
  PluginRegistryProvider,
  usePluginApps,
  type NavigationNode,
} from "@framework-m/plugin-sdk";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { YStack, MText } from "@framework-m/ui";
import { getSessionUser, performLogout } from "./api/auth";
import { useTranslation } from "react-i18next";

import { HubContent } from "./components/HubContent";

export type ActivePortal = {
  appId: string;
  label: string;
  resourceName?: string;
};


export const AppContent: React.FC<{
  registry: PluginRegistry;
  remotesReady?: boolean;
}> = ({ registry, remotesReady = false }) => {
  const [user, setUser] = useState<KineticUser | null>(null);

  const { i18n } = useTranslation();
  const currentLocale = (i18n.language?.startsWith("hi") ? "hi" : "en") as "en" | "hi";

  // URL-driven navigation synchronization
  const parseRouteFromUrl = () => {
    const path = typeof window !== "undefined" ? window.location.pathname : "/";
    if (!path || path === "/") return null;

    // First check registered plugin routes for exact or prefix match
    const routes = registry.getRoutes();
    const matchedRoute = routes.find((r) => r.path === path || (r.path !== "/" && path.startsWith(r.path)));
    if (matchedRoute) {
      // Find matching manifest app if available
      const allPlugins = registry.getAllPlugins();
      for (const p of allPlugins) {
        if (p.routes?.some((r) => r.path === matchedRoute.path)) {
          const m = p.manifests?.[0];
          if (m) {
            return {
              appId: m.app_id,
              label: m.label || m.app_id,
              resourceName: path,
            };
          }
        }
      }
    }

    // Strip leading / and optional beta namespace /b/
    const normalized = path.replace(/^\/b\//, "").replace(/^\//, "");
    const segments = normalized.split("/").filter(Boolean);
    const appId = segments[0] || "";

    if (appId) {
      return {
        appId,
        label: appId.charAt(0).toUpperCase() + appId.slice(1),
        resourceName: path,
      };
    }
    return null;
  };

  const initialPortal = parseRouteFromUrl();
  const [activePortal, setActivePortal] = useState<ActivePortal | null>(initialPortal);
  const [activeHubTab, setActiveHubTab] = useState<string>("today");

  const userRoles = user?.roles || [];
  const pluginApps = usePluginApps(userRoles);
  const apps = useMemo(() => {
    return pluginApps.length > 0 ? pluginApps : registry.getApps();
  }, [pluginApps, registry, remotesReady]);

  // Re-sync route and activePortal when remotes finish loading
  useEffect(() => {
    const nextPortal = parseRouteFromUrl();
    if (nextPortal) {
      setActivePortal(nextPortal);
    }
  }, [remotesReady]);


  // Browser back/forward navigation sync
  useEffect(() => {
    const handlePopState = () => {
      const nextPortal = parseRouteFromUrl();
      setActivePortal(nextPortal);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigateTo = (urlPath: string, portal: ActivePortal | null) => {
    setActivePortal(portal);
    if (typeof window !== "undefined" && window.location.pathname !== urlPath) {
      window.history.pushState(null, "", urlPath);
    }
  };

  useEffect(() => {
    getSessionUser().then((currentUser) => {
      if (currentUser) {
        setUser(currentUser);
      }
    });
  }, []);

  const currentApp = useMemo(
    () => apps.find((a) => a.app_id === activePortal?.appId),
    [apps, activePortal]
  );

  const isAppWithOwnSidebar = useMemo(() => {
    if (!activePortal) return false;
    const plugin = registry.getAllPlugins().find((p) =>
      p.manifests?.some((m) => m.app_id === activePortal.appId)
    );
    const manifest = plugin?.manifests?.find((m) => m.app_id === activePortal.appId);
    return Boolean((manifest as any)?.hasOwnSidebar || (currentApp as any)?.hasOwnSidebar);
  }, [registry, activePortal, currentApp]);

  // QR & POS: sections the Frappe user may open (sent by the embedded app, cached per tab).
  const [posSections, setPosSections] = useState<string[] | null>(() => {
    try {
      const raw = sessionStorage.getItem("kinetic:qr-pos-sections");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    const onSections = (e: Event) => setPosSections((e as CustomEvent<string[]>).detail);
    window.addEventListener("kinetic:qr-pos-sections", onSections);
    return () => window.removeEventListener("kinetic:qr-pos-sections", onSections);
  }, []);

  const portalSidebarItems = useMemo(() => {
    if (activePortal && currentApp) {
      const visible =
        activePortal.appId === "qr-pos" && posSections
          ? currentApp.resources.filter((res: NavigationNode) =>
              posSections.includes(res.name.replace(/^qr-pos\./, ""))
            )
          : currentApp.resources;
      return visible.map((res: NavigationNode) => {
        let iconNode: React.ReactNode = undefined;
        const iconName = (res as any).icon;
        if (iconName === "palette") iconNode = <Palette size={18} color="currentColor" />;
        else if (iconName === "layers") iconNode = <Layers size={18} color="currentColor" />;
        else if (iconName === "component") iconNode = <Component size={18} color="currentColor" />;
        else if (iconName === "sparkles") iconNode = <Sparkles size={18} color="currentColor" />;
        else if (iconName === "briefcase") iconNode = <Briefcase size={18} color="currentColor" />;
        else if (iconName === "sliders") iconNode = <Sliders size={18} color="currentColor" />;
        else if (iconName === "file-text") iconNode = <FileText size={18} color="currentColor" />;

        return {
          id: res.name,
          label: res.label,
          icon: iconNode,
        };
      });
    }
    return [];
  }, [activePortal, currentApp, posSections]);

  const routes = useMemo(() => registry.getRoutes(), [registry, remotesReady]);
  const matchingRoute = activePortal
    ? routes.find((r) => {
        const curPath = typeof window !== "undefined" ? window.location.pathname : "";
        if (curPath && (r.path === curPath || curPath.startsWith(r.path))) return true;
        return r.path.includes(activePortal.appId) || activePortal.appId.includes(r.path.replace(/^\//, ""));
      })
    : null;
  const ComponentToRender = useMemo(() => {
    if (!matchingRoute?.element) return null;
    const el = matchingRoute.element as any;

    // Direct React elements (e.g. <div /> or JSX)
    if (React.isValidElement(el)) {
      return () => el;
    }

    // Direct component functions (e.g. IframeView or React.FC)
    if (typeof el === "function") {
      // If it's a dynamic loader: () => Promise.resolve(...) or () => import(...)
      // Standard dynamic loaders take 0 arguments and return a promise
      if (el.length === 0 && !el.$$typeof && (!el.name || !/^[A-Z]/.test(el.name))) {
        return React.lazy(async () => {
          const res = await el();
          if (React.isValidElement(res)) {
            return { default: () => res };
          }
          if (res && res.default) {
            return res;
          }
          return { default: res };
        });
      }
      return el;
    }

    if (el && typeof el === "object" && el.default) {
      return el.default;
    }

    return el;
  }, [matchingRoute, remotesReady]);

  // Derive active section name from resourceName (e.g. "kitchen-sink.themes" -> "themes")
  const activeSectionId = useMemo(() => {
    if (!activePortal?.resourceName) return undefined;
    const parts = activePortal.resourceName.split(".");
    return parts.length > 1 ? parts[parts.length - 1] : activePortal.resourceName;
  }, [activePortal?.resourceName]);

  const handleLogout = () => {
    performLogout();
  };

  return (
    <KineticRoleThemeProvider
      key={user?.roles[0] || "initial"}
      initialRole={user?.roles[0] || "staff"}
      initialUser={user}
    >
      {!activePortal ? (

        <MyIITBHubLayout
          key={currentLocale}
          userName={user?.name || "User"}
          activeTab={activeHubTab}
          onTabSelect={(tab) => setActiveHubTab(tab)}
          onLocaleChange={(loc) => i18n.changeLanguage(loc)}
          onLogout={handleLogout}
        >
          {activeHubTab === "today" ? (
            <HubContent
              key={remotesReady ? "remotes-ready" : "remotes-loading"}
              registry={registry}
              roles={userRoles}
              onLaunchPortal={(portal) => {
                navigateTo(`/${portal.appId}`, portal);
              }}
            />
          ) : null}
        </MyIITBHubLayout>
      ) : (
        <PortalWorkspaceLayout
          key={currentLocale}
          title={activePortal.label}
          subtitle="Indian Institute of Technology Bombay"
          userName={user?.name || "User"}
          sidebarItems={isAppWithOwnSidebar ? [] : portalSidebarItems}
          initialActiveItemId={activePortal?.resourceName || portalSidebarItems[0]?.id}
          onNavigateBack={() => {
            // An embedded app (e.g. the QR & POS frame) may handle "back" itself by cancelling this event.
            const ev = new CustomEvent("kinetic:portal-back", { cancelable: true });
            if (window.dispatchEvent(ev)) navigateTo("/", null);
          }}
          onSelectItem={(id: string) => {
            if (activePortal) {
              navigateTo(`/${activePortal.appId}`, { ...activePortal, resourceName: id });
            }
          }}
          onLocaleChange={(loc) => i18n.changeLanguage(loc)}
          onLogout={handleLogout}
        >
          <YStack
            data-testid="active-portal-view"
            width="100%"
            flex={1}
            padding={isAppWithOwnSidebar ? 0 : undefined}
            paddingTop={isAppWithOwnSidebar ? 0 : 24}
            paddingHorizontal={isAppWithOwnSidebar ? 0 : 28}
            paddingBottom={isAppWithOwnSidebar ? 0 : 48}
            gap="$5"
          >
            {ComponentToRender ? (
              <React.Suspense fallback={null}>
                <ComponentToRender initialSection={activeSectionId} />
              </React.Suspense>
            ) : !remotesReady ? (
              <YStack
                padding="$6"
                alignItems="center"
                justifyContent="center"
                minHeight={300}
                gap="$2"
              >
                <MText fontSize={14} color="$color" opacity={0.65}>
                  Loading {activePortal.label}...
                </MText>
              </YStack>
            ) : (
              <YStack
                padding="$6"
                alignItems="center"
                justifyContent="center"
                borderRadius={12}
                borderWidth={1}
                borderColor="$borderColor"
                backgroundColor="$background"
                gap="$3"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "48px 24px",
                  textAlign: "center",
                }}
              >
                <MText fontSize={20} fontWeight="700" color="$color">
                  {activePortal.label}
                </MText>
                <MText fontSize={14} color="$color" opacity={0.65}>
                  This portal service is coming soon.
                </MText>
              </YStack>
            )}
          </YStack>
        </PortalWorkspaceLayout>
      )}
    </KineticRoleThemeProvider>
  );
};

// @ts-ignore virtual module provided by @framework-m/vite-plugin
import pluginsFromWorkspace from "virtual:framework-m-plugins";

export const App: React.FC<{
  queryClient?: QueryClient;
  registry?: PluginRegistry;
}> = ({
  queryClient: providedQueryClient,
  registry: providedRegistry,
}) => {
  const [registry] = useState(() => providedRegistry || new PluginRegistry());
  const [remotesReady, setRemotesReady] = useState(() => Boolean(providedRegistry));

  useEffect(() => {
    // If a custom registry is provided (e.g. in tests), do not auto-inject workspace plugins
    if (!providedRegistry) {
      // 1. Register all auto-discovered workspace plugins in dev (monolith mode for dev HMR)
      if (import.meta.env.DEV) {
        const plugins = pluginsFromWorkspace;
        if (Array.isArray(plugins)) {
          for (const plugin of plugins) {
            if (plugin && plugin.name) {
              registry.register(plugin);
            }
          }
        }
      }
      // 2. Discover and load federated remotes published by the gateway
      loadKineticRemotes(registry).finally(() => {
        setRemotesReady(true);
      });
    }
  }, [registry, providedRegistry]);

  const [fallbackClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
          },
        },
      })
  );

  const client = providedQueryClient || fallbackClient;

  return (
    <QueryClientProvider client={client}>
      <PluginRegistryProvider registry={registry}>
        <AppContent registry={registry} remotesReady={remotesReady} />
      </PluginRegistryProvider>
    </QueryClientProvider>
  );

};

export default App;
