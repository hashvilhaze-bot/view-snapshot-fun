import { supabase } from "@/integrations/supabase/client";
import { assetSchema } from "./media-catalog";
import { mediaTypes, type MediaUse } from "./media-formats";
import { prepareFile } from "./media-optimize";
export async function uploadFile(
  file: File,
  use: MediaUse,
  share: boolean,
  signal: AbortSignal,
  status: (text: string) => void,
) {
  const session = (await supabase.auth.getSession()).data.session;
  if (!session) throw Error("כדי להעלות קובץ יש להיכנס למערכת הניהול.");
  status("מכין את הקובץ לאתר…");
  const result = await prepareFile(file, use, share, signal, status);
  signal.throwIfAborted();
  status("מעלה את הקובץ…");
  const staging = supabase.storage.from("site-media-inbox");
  const path = crypto.randomUUID() + "." + result.ext;
  // Send the optimized bytes straight to private storage. Only verified bytes receive a site URL.
  const saved = await staging.upload(path, await result.blob.arrayBuffer(), {
    contentType:
      result.blob.type === "application/gzip" ? "application/gzip" : mediaTypes[result.ext],
    upsert: false,
  });
  if (saved.error) throw Error("ההעלאה לא הושלמה. בדקו את החיבור ואת הרשאת העריכה ונסו שוב.");
  try {
    signal.throwIfAborted();
    const res = await fetch("/api/admin/media", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + session.access_token,
      },
      body: JSON.stringify({ path, name: file.name }),
      signal,
    });
    if (!res.ok)
      throw Error(
        res.status === 415
          ? "הקובץ לא זוהה בפורמט המתאים."
          : "שמירת הקובץ לא הושלמה. אפשר לנסות שוב.",
      );
    const payload = (await res.json()) as { url: string; asset: unknown };
    return {
      ...result,
      asset: assetSchema.parse(payload.asset),
      url:
        payload.url +
        (!mediaTypes[result.ext].startsWith("image/") &&
        !mediaTypes[result.ext].startsWith("video/")
          ? "?name=" + encodeURIComponent(file.name)
          : ""),
    };
  } catch (error) {
    await staging.remove([path]).catch(() => {});
    throw error;
  }
}
