import { createFileRoute } from "@tanstack/react-router";
import { managedMeta } from "@/lib/public-meta";
import data from "@/lib/technical-pages.json";
import { TechnicalPage } from "@/components/technical-page";
const path = "/404" as const;
export const Route = createFileRoute("/404")({
  head: ({ match }) => {
    const head = managedMeta(
      match.context.cms,
      data[path].title + " | השביל הזה",
      data[path].summary,
      path,
    );
    return { ...head, meta: [...head.meta, { name: "robots", content: "noindex,follow" }] };
  },
  component: Page,
});
function Page() {
  const { item } = Route.useRouteContext();
  return <TechnicalPage path={path} doc={item?.doc} />;
}
