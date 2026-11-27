import { createIsomorphicFn } from "@tanstack/react-start";
export const currentPreview = createIsomorphicFn()
  .server(async () => (await import("./draft-context.server")).draftContext.getStore() ?? null)
  .client(async () => null);
