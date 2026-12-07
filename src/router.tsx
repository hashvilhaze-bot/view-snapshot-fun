import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { adminAddress, adminEntry } from "./lib/admin-address";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    rewrite: {
      input: ({ url }) => {
        if (url.pathname !== adminEntry.slice(0, -1) && !url.pathname.startsWith(adminEntry))
          return;
        url.pathname = "/admin" + url.pathname.slice(adminEntry.length - 1).replace(/\/$/, "");
        return url;
      },
      output: ({ url }) => {
        if (url.pathname !== "/admin" && !url.pathname.startsWith("/admin/")) return;
        url.pathname = adminAddress(url.pathname);
        return url;
      },
    },
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
