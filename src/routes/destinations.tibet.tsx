import { createFileRoute } from "@tanstack/react-router";
import { destinationHead } from "@/lib/destination-meta";
import { DestinationGuide } from "@/components/destination-guide";

export const Route = createFileRoute("/destinations/tibet")({
  component: () => <DestinationGuide slug="tibet" />,
  head: ({ match }) => destinationHead("tibet", match.context.cms, match.context.item?.doc),
});
