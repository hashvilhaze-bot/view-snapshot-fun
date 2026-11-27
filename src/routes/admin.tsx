import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { canOpen, TeamContext, teamRequest, permissionsSchema } from "@/lib/team";
import { TeamNav } from "@/components/admin/team-nav";
import { TeamInvite } from "@/components/admin/team-invite";
import { readInvite, forgetInvite } from "@/lib/team-invite-storage";
export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "ניהול האתר | השביל הזה" }, { name: "robots", content: "noindex, nofollow" }],
  }),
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
      ) : !user ? (
        <>
          <p>כדי להיכנס למערכת, התחברו עם חשבון Google שלכם.</p>
          <Link className="p-btn p-btn-primary" to="/auth" search={{ next: "admin" }}>
            כניסה עם Google
          </Link>
        </>
      ) : q.isError ? (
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
