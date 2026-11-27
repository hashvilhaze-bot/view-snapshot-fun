import { createFileRoute } from "@tanstack/react-router";
import { librarySearch } from "@/lib/library";
import { ContentLibrary } from "@/components/admin/content-library";
export const Route = createFileRoute("/admin/treks")({
  validateSearch: librarySearch,
  component: Screen,
});
function Screen() {
  return <ContentLibrary base="/admin/treks" search={Route.useSearch()} />;
}
