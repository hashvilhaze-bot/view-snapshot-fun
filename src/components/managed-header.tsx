import { useEffect } from "react";
import { navigation } from "@/lib/public-navigation";
import type { ManagedChrome } from "@/lib/visual-chrome";
export function ManagedHeader({ chrome }: { chrome: ManagedChrome }) {
  useEffect(navigation, [chrome.header]);
  return (
    <>
      {chrome.css && <style>{chrome.css}</style>}
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: chrome.header }} />
    </>
  );
}
