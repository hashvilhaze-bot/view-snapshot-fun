import { loadManagedChrome } from "@/lib/visual-chrome";
import { redirectTarget, siteName } from "@/lib/site-controls";
import { appPages } from "@/lib/public-address";
import { ManagedHeader } from "@/components/managed-header";
import { AccessibilityTools } from "@/components/accessibility-tools";
import { ManagedForm } from "@/components/managed-form";
import { TechnicalPage } from "@/components/technical-page";
import { SelectedRelated } from "@/components/selected-related";
import { LivePageParts } from "@/components/live-page-parts";
import { hash } from "@/lib/visual-scene";
import { usesPublicDocument } from "@/lib/public-address";
import { currentPreview } from "@/lib/current-preview";
import runtimeUrl from "@/lib/public-runtime.ts?worker&url";
import { fetchPublicConfig } from "@/lib/cms";
import { brandIcon, brandLogo } from "@/lib/brand-assets";
import { ArrowUpLeft } from "lucide-react";
import { observePage } from "@/lib/form-attribution";
import { Measurement } from "@/components/measurement";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  useRouterState,
  type ErrorComponentProps,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  notFound,
  redirect,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { DEFAULT_LOCALE, documentAttrs } from "@/lib/i18n";
import { useSiteMotion } from "@/components/renewed/site-motion";

function NotFoundComponent() {
  return (
    <>
      <title>העמוד לא נמצא | השביל הזה</title>
      <meta name="robots" content="noindex,follow" />
      <TechnicalPage path="/404" />
    </>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">העמוד לא נטען</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          אפשר לנסות לטעון אותו שוב או לחזור לדף הבית.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-control bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            לנסות שוב
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-control border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            לדף הבית
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async ({ context, location }) => {
    const cms = await context.queryClient.fetchQuery({
      queryKey: ["cms-public"],
      queryFn: fetchPublicConfig,
      staleTime: 20000,
    });
    const path = location.pathname.replace(/\/$/, "") || "/";
    if (path === "/trip-file") return { cms, item: null, chrome: null };
    const draft = await currentPreview();
    if (draft && draft.path === path) return { cms, item: draft.item, chrome: null };
    const destination = redirectTarget(
      path,
      cms.controls?.site_redirects?.items ?? [],
      cms.library,
    );
    if (destination)
      throw redirect({ href: encodeURI(destination) + location.searchStr, statusCode: 301 });
    const entry = cms.library?.[path];
    if (entry?.state === "hidden" || entry?.state === "redirect") throw notFound();
    const published =
      entry?.state === "published"
        ? await context.queryClient.fetchQuery({
            queryKey: ["published-item", path, entry.revision],
            queryFn: async () => (await import("@/lib/library")).publicEntry(path),
            staleTime: 60000,
          })
        : null;
    if (published?.state === "hidden") throw notFound();
    if (published?.state === "redirect")
      throw redirect({ href: published.path + location.searchStr, statusCode: 301 });
    return {
      cms,
      item: published?.state === "published" ? published : null,
      chrome: appPages.has(path) ? await loadManagedChrome(path) : null,
    };
  },
  head: ({ match }) => ({
    meta: [
      { charSet: "utf-8" },
      ...(match.context.cms?.integrations.verification
        ? [
            {
              name: "google-site-verification",
              content: match.context.cms.integrations.verification,
            },
          ]
        : []),
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      {
        property: "og:site_name",
        content: match.context.cms?.controls?.site_brand?.name || siteName,
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href: "/fonts/pompei/Pompei_Block_FS-Black.woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href: "/fonts/pompei/Pompei_Block_FS-Regular.woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: brandIcon(match.context.cms?.controls?.site_brand?.icon) },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const { lang, dir } = documentAttrs(DEFAULT_LOCALE);

  return (
    <html lang={lang} dir={dir}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient, cms, chrome, item } = Route.useRouteContext();
  // The /pilot design preview renders its own chrome.
  const isPilot = useRouterState({ select: (st) => st.location.pathname.startsWith("/pilot") });
  const pathname = useRouterState({ select: (st) => st.location.pathname });
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  useEffect(() => {
    if (pathname !== "/trip-file") observePage(pathname);
  }, [pathname]);
  useEffect(() => {
    function openPublicDocument(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
      const to = new URL(a.href);
      if (
        to.origin !== location.origin ||
        to.pathname === location.pathname ||
        !usesPublicDocument(to.pathname)
      )
        return;
      e.preventDefault();
      location.assign(to.href);
    }
    document.addEventListener("click", openPublicDocument, true);
    return () => document.removeEventListener("click", openPublicDocument, true);
  }, []);
  useSiteMotion(isPilot || isAdmin || pathname === "/trip-file" ? "" : pathname);
  if (pathname === "/trip-file")
    return (
      <QueryClientProvider client={queryClient}>
        <main id="main-content" className="site-public trip-surface">
          <Outlet />
        </main>
      </QueryClientProvider>
    );
  const [, section, slug] = pathname.split("/");
  const footerTrek = section === "treks" && slug !== "compare" ? slug : undefined;

  return (
    <QueryClientProvider client={queryClient}>
      <div
        data-site-runtime={!isAdmin && !isPilot ? runtimeUrl : undefined}
        className={`${isPilot ? "" : "pilot site-public"} ${isAdmin ? "admin-surface" : ""} flex min-h-screen flex-col bg-background text-foreground antialiased`}
      >
        {!isPilot && (
          <>
            <a href="#main-content" className="site-skip">
              דילוג לתוכן העמוד
            </a>
            {!isAdmin && <AccessibilityTools />}
            {isAdmin ? (
              <header className="admin-bar">
                <div className="site-frame">
                  <Link className="admin-brand" to="/admin">
                    <img
                      src={brandLogo(cms?.controls?.site_brand?.logo)}
                      alt={cms?.controls?.site_brand?.name || siteName}
                      width={136}
                      height={60}
                    />
                    <span>מערכת הניהול</span>
                  </Link>
                  <Link className="admin-visit" to="/">
                    לצפייה באתר <ArrowUpLeft size={17} aria-hidden="true" />
                  </Link>
                </div>
              </header>
            ) : chrome ? (
              <ManagedHeader chrome={chrome} />
            ) : (
              <SiteHeader />
            )}
          </>
        )}
        {isPilot ? (
          // The pilot layout renders its own single <main>.
          <Outlet />
        ) : (
          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1"
            data-ve-id={chrome?.page ? "n" + hash(pathname) : undefined}
            data-explicit-share={
              item?.doc.seo.image || cms?.pages[pathname]?.image ? "true" : undefined
            }
          >
            {item?.doc.presentation && (
              <template data-editor-presentation={JSON.stringify(item.doc.presentation)} />
            )}
            {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
            <Outlet />
            {item?.doc.presentation?.related && (
              <SelectedRelated
                cms={cms}
                paths={item.doc.presentation.related}
                current={item.doc.path}
              />
            )}
            {appPages.has(pathname) && item?.doc.presentation && (
              <LivePageParts settings={item.doc.presentation} />
            )}
            {pathname !== "/" &&
              pathname !== "/contact" &&
              item?.doc.presentation?.form?.enabled && (
                <section className="site-frame p-section">
                  <ManagedForm
                    config={item.doc.presentation.form}
                    sitekey={cms.integrations.turnstile || ""}
                  />
                </section>
              )}
          </main>
        )}
        {!isPilot && !isAdmin && cms && (
          <div
            data-site-measurement=""
            data-ga={cms.integrations.ga}
            data-pixel={cms.integrations.pixel}
          />
        )}
        {!isPilot && cms && <Measurement path={pathname} />}
        {!isPilot &&
          !isAdmin &&
          (chrome ? (
            <div
              style={{ display: "contents" }}
              dangerouslySetInnerHTML={{ __html: chrome.footer }}
            />
          ) : (
            <SiteFooter {...(footerTrek ? { trek: footerTrek } : {})} />
          ))}
      </div>
    </QueryClientProvider>
  );
}
