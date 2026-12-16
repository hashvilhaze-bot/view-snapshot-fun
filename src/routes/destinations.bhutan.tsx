import { createFileRoute } from "@tanstack/react-router";
import { destinationHead } from "@/lib/destination-meta";
import { DestinationGuide } from "@/components/destination-guide";

export const Route = createFileRoute("/destinations/bhutan")({
  component: () => <DestinationGuide slug="bhutan" />,
  head: ({ match }) => destinationHead("bhutan", match.context.cms, match.context.item?.doc),
});
