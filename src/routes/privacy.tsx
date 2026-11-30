import { createFileRoute } from "@tanstack/react-router";
import { managedMeta } from "@/lib/public-meta";
import data from "@/lib/technical-pages.json";
import { TechnicalPage } from "@/components/technical-page";
const path = "/privacy" as const;
export const Route = createFileRoute("/privacy")({
  head: ({ match }) => {
    const head = managedMeta(
      match.context.cms,
      data[path].title + " | השביל הזה",
      data[path].summary,
      path,
    );
    return head;
  },
  component: Page,
});
function Page() {
  const { item } = Route.useRouteContext();
  return <TechnicalPage path={path} doc={item?.doc} />;
}
