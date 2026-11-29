import { Route as Root } from "@/routes/__root";
import { VerificationWidget } from "./verification-widget";
export function FormVerification({ attempt }: { attempt: number }) {
  const { cms } = Root.useRouteContext();
  return <VerificationWidget attempt={attempt} sitekey={cms.integrations.turnstile || ""} />;
}
