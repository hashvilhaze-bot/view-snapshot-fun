import { useLayoutEffect } from "react";
import { mountSiteMotion } from "@/lib/site-motion";
export function useSiteMotion(pathname: string) {
  useLayoutEffect(() => {
    return pathname ? mountSiteMotion() : undefined;
  }, [pathname]);
}
