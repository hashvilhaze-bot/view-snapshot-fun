import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { canOpen, TeamContext, teamRequest, permissionsSchema } from "@/lib/team";
import { adminSections } from "@/components/admin/sections";
import { TeamNav } from "@/components/admin/team-nav";
import { TeamInvite } from "@/components/admin/team-invite";
import { StaffSignIn } from "@/components/admin/staff-sign-in";
import { readInvite, forgetInvite } from "@/lib/team-invite-storage";

const requestOrigin = createIsomorphicFn()
  .server(
    async () => new URL((await import("@tanstack/react-start/server")).getRequest().url).origin,
  )
  .client(() => window.location.origin);

export const Route = createFileRoute("/admin")({
  beforeLoad: async ({ location }) => {
    if (!import.meta.env.DEV || !/^\/admin\/(content|home|treks)\/?$/.test(location.pathname))
      return;
    const legacyPort = import.meta.env["VITE_LEGACY_LIBRARY_PORT"];
    const currentPort = import.meta.env["VITE_CURRENT_LIBRARY_PORT"];
    if (!legacyPort || !/^\d{1,5}$/.test(currentPort ?? "") || currentPort === legacyPort) return;
    const origin = await requestOrigin();
    if (
      origin === "http://127.0.0.1:" + legacyPort ||
      origin === "http://localhost:" + legacyPort
    ) {
      throw redirect({
        href: "http://127.0.0.1:" + currentPort + location.href,
        reloadDocument: true,
        statusCode: 307,
      });
    }
  },
  head: ({ matches }) => {
    const current = matches.at(-1);
    const path = current?.pathname.replace(/\/$/, "");
    const section = adminSections.find((entry) => entry.to === path);
    const search = current?.search as { id?: string; panel?: string } | undefined;
    const title =
      path === "/admin/content" && search?.id
        ? search.panel === "visual"
          ? "עורך ויזואלי"
          : "עריכת תוכן"
        : section?.name || "ניהול האתר";
    return {
      meta: [
        { title: title + " | ניהול השביל הזה" },
        { name: "robots", content: "noindex, nofollow" },
      ],
    };
  },
  component: Admin,
});

function Admin() {
  const { user, loading, signOut } = useAuth(),
    [token, setToken] = useState<string | null>(null),
    [ready, setReady] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const hash = useRouterState({ select: (s) => s.location.hash });
  useEffect(() => {
    setToken(readInvite());
    setReady(true);
  }, [hash]);
  const q = useQuery({
    queryKey: ["team-access", user?.id],
    queryFn: () => teamRequest("access", permissionsSchema.nullable()),
    enabled: !!user && ready && !token,
    retry: false,
    refetchOnWindowFocus: "always",
    refetchInterval: 30000,
  });
  const access = q.data;
  const queryClient = useQueryClient();
  async function leave() {
    await signOut();
    queryClient.removeQueries({
      predicate: ({ queryKey }) =>
        queryKey[1] === user?.id &&
        ["team-access", "team-users", "operations", "library", "library-entry"].includes(
          String(queryKey[0]),
        ),
    });
  }
  function finish() {
    forgetInvite();
    setToken(null);
    if (user) void q.refetch();
  }
  if (ready && !loading && !user && !token) {
    return (
      <section className="staff-login">
        <h1 className="p-h1">כניסה לניהול האתר</h1>
        <p>
          הכניסה מיועדת לצוות ״השביל הזה״. בחרו בחשבון Google שקיבל הרשאה לניהול או לעריכת האתר.
        </p>
        <StaffSignIn />
      </section>
    );
  }
  return (
    <section className="site-frame p-section content-admin">
      <div className="team-heading">
        <h1 className={access && !token ? "sr-only" : "p-h1"}>ניהול האתר</h1>
        {access && !token && (
          <Link className="admin-crumb" to="/admin">
            ניהול האתר
          </Link>
        )}
        {user && access && !token && (
          <div className="admin-actions">
            <bdi>{user.email}</bdi>
            <button type="button" onClick={() => void leave()}>
              התנתקות
            </button>
          </div>
        )}
      </div>
      {!ready || loading ? (
        <p role="status">בודקים הרשאת כניסה…</p>
      ) : token ? (
        <TeamInvite token={token} email={user?.email} signOut={leave} finish={finish} />
      ) : !user ? null : q.isError ? (
        <>
          <p role="alert">לא הצלחנו לבדוק את ההרשאה כרגע.</p>
          <button onClick={() => void q.refetch()}>בדיקה חוזרת</button>
        </>
      ) : q.isPending ? (
        <p role="status">בודקים הרשאת כניסה…</p>
      ) : !access ? (
        <>
          <p>לחשבון המחובר אין כרגע גישה לניהול האתר.</p>
          <button onClick={() => void signOut()}>החלפת חשבון</button>
        </>
      ) : (
        <TeamContext.Provider value={access}>
          <div className="ops-shell">
            <TeamNav />
            <div className="ops-work" key={user.id + JSON.stringify(access)}>
              {canOpen(path, access) ? (
                <Outlet />
              ) : (
                <>
                  <p role="alert">ההרשאות של החשבון אינן כוללות את המסך הזה.</p>
                  <Link className="p-link" to="/admin">
                    חזרה לסקירה
                  </Link>
                </>
              )}
            </div>
          </div>
        </TeamContext.Provider>
      )}
    </section>
  );
}
