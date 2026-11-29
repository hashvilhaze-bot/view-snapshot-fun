import { z } from "zod";
import { safeAddress } from "./safe-address";
export const photoMeta = z.object({
  title: z.string().max(200).default(""),
  alt: z.string().max(400).default(""),
  decorative: z.boolean().default(false),
  description: z.string().max(1200).default(""),
  caption: z.string().max(500).default(""),
  credit: z.string().max(250).default(""),
  source: z
    .string()
    .max(1600)
    .refine((s) => !s || safeAddress(s, true))
    .default(""),
  license: z.string().max(250).default(""),
  licenseUrl: z
    .string()
    .max(1800)
    .refine((s) => !s || safeAddress(s, true))
    .default(""),
});
export type PhotoMeta = z.infer<typeof photoMeta>;
export const blankMeta = () => photoMeta.parse({});
