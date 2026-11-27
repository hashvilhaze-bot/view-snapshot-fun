import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageHero } from "@/components/page";
import { managedMeta } from "@/lib/public-meta";
export const Route = createFileRoute("/$")({
  loader: ({ context }) => {
    const item = context.item;
    if (!item || !["page", "destination"].includes(item.kind)) throw notFound();
    return item.doc;
  },
  head: ({ loaderData, match }) =>
    loaderData
      ? managedMeta(
          match.context.cms,
          loaderData.title + " | השביל הזה",
          loaderData.summary,
          loaderData.path,
        )
      : { meta: [{ name: "robots", content: "noindex" }] },
  component: CustomPage,
});
function CustomPage() {
  const doc = Route.useLoaderData();
  return <PageHero title={doc.title} lead={doc.summary} />;
}
