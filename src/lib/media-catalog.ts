import { z } from "zod";
import { photoMeta } from "./photo-meta";
export { photoMeta, blankMeta, type PhotoMeta } from "./photo-meta";
export const assetSchema = z.object({
  path: z.string(),
  name: z.string(),
  mime: z.string(),
  bytes: z.number(),
  revision: z.number(),
  updated: z.string(),
  meta: photoMeta,
});
export type MediaAsset = z.infer<typeof assetSchema>;
export async function catalog<T extends z.ZodTypeAny>(
  action: string,
  args: Record<string, unknown>,
  schema: T,
): Promise<z.output<T>> {
  const { designRequest } = await import("@/components/admin/visual-session");
  return schema.parse(await designRequest("media-catalog", { action, args }));
}
