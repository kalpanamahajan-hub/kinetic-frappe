import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { YStack } from "@framework-m/ui";
import { getPresetForRole, useKineticRoleTheme } from "@iitb/kinetic-shell";

const POS_PORT = 8001;

// Ask the embedded Frappe pages to hide their own header (the Home link stays).
const HIDE_POS_HEADER = true;

// Sidebar section (from the hub) -> Frappe page.
const SECTION_PATHS: Record<string, string> = {
  home: "/pos-portal",
  "upload-statement": "/pos-upload",
  "list-transactions": "/pos-transactions",
  "upload-receipt": "/pos-receipt-upload",
  masters: "/pos-masters",
  logs: "/pos-logs",
};

// Frappe pages where "back" should leave to the hub dashboard.
const POS_ROOT_PATHS = ["/", "/pos-portal", "/login"];

/**
 * URL of the Frappe POS app embedded inside the shell.
 * It follows the host the shell was opened on (same site => the Frappe login
 * cookie is kept), e.g. 10.157.3.62:3000 -> 10.157.3.62:8000.
 * Override with VITE_POS_APP_URL for production.
 */
export const getPosAppUrl = (): string => {
  const override = (import.meta as any).env?.VITE_POS_APP_URL as string | undefined;
  if (override) return override;
  if (typeof window === "undefined") return `http://pos.localhost:${POS_PORT}/`;
  const { protocol, hostname } = window.location;
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return `${protocol}//pos.localhost:${POS_PORT}/`;
  }
  return `${protocol}//${hostname}:${POS_PORT}/`;
};

/**
 * Builds the CSS variables the Frappe portal pages understand, from the live
 * Kinetic preset (role + light/dark), so the Kinetic code stays the only place
 * the palette is defined.
 */
const buildThemeVars = (role: string, mode: "light" | "dark"): Record<string, string> => {
  const preset: any = getPresetForRole(role as any);
  const t = preset?.themes?.[mode] ?? {};
  const c = preset?.tokens?.color ?? {};
  const font = preset?.tokens?.fontFamily?.sans;
  const vars: Record<string, string | undefined> = {
    "--brand": t.primary,
    "--brand-dark": c.primaryDark,
    "--brand-soft": mode === "dark" ? t.backgroundActive : c.primaryLight,
    "--text": t.color,
    "--muted": t.colorMuted,
    "--border": t.borderColor,
    "--field": t.backgroundTertiary,
    "--card-bg": t.backgroundSecondary,
    "--font": typeof font === "string" ? font : font?.$value,
  };
  return Object.fromEntries(Object.entries(vars).filter(([, v]) => !!v)) as Record<string, string>;
};

export const QrPosApp: React.FC<{ initialSection?: string }> = ({ initialSection }) => {
  const { role, mode } = useKineticRoleTheme();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const baseUrl = useMemo(() => getPosAppUrl(), []);
  const origin = useMemo(() => new URL(baseUrl, window.location.href).origin, [baseUrl]);
  const sectionPath = initialSection ? SECTION_PATHS[initialSection] : undefined;
  const url = useMemo(() => (sectionPath ? new URL(sectionPath, baseUrl).toString() : baseUrl), [baseUrl, sectionPath]);
  const vars = useMemo(() => buildThemeVars(role, mode), [role, mode]);

  const send = useCallback(() => {
    frameRef.current?.contentWindow?.postMessage({ type: "kinetic:theme", mode, vars, hideHeader: HIDE_POS_HEADER }, origin);
  }, [vars, mode, origin]);

  // Re-send whenever the role / light-dark mode changes.
  useEffect(send, [send]);

  // The Frappe page asks for the theme every time it (re)loads, and tells us which page it is on.
  const framePath = useRef<string>("/");
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== frameRef.current?.contentWindow) return;
      // Sidebar sections this Frappe user may open; the hub sidebar hides the rest.
      if (e.data?.type === "kinetic:sections" && Array.isArray(e.data.sections)) {
        const sections = e.data.sections.filter((x: unknown) => typeof x === "string");
        sessionStorage.setItem("kinetic:qr-pos-sections", JSON.stringify(sections));
        window.dispatchEvent(new CustomEvent("kinetic:qr-pos-sections", { detail: sections }));
        return;
      }
      if (e.data?.type === "kinetic:ready") {
        if (typeof e.data.path === "string") framePath.current = e.data.path;
        send();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [origin, send]);

  // Hub back arrow: if the Frappe app is on a sub-page, go back inside it; from its
  // menu (or login) let the hub handle it (back to the dashboard).
  useEffect(() => {
    const onPortalBack = (e: Event) => {
      if (POS_ROOT_PATHS.includes(framePath.current)) return;
      e.preventDefault();
      frameRef.current?.contentWindow?.postMessage({ type: "kinetic:back" }, origin);
    };
    window.addEventListener("kinetic:portal-back", onPortalBack);
    return () => window.removeEventListener("kinetic:portal-back", onPortalBack);
  }, [origin]);

  return (
    <YStack width="100%" data-testid="mfe-qr-pos-app" style={{ height: "calc(100vh - 160px)", minHeight: 500 }}>
      <iframe
        ref={frameRef}
        title="QR & POS Receipt Portal"
        src={url}
        onLoad={send}
        style={{ width: "100%", height: "100%", border: "none", borderRadius: 12 }}
      />
    </YStack>
  );
};
