import { useSyncExternalStore } from "react";
import Router from "next/router";

function onHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  window.addEventListener("popstate", cb);
  Router.events.on("hashChangeComplete", cb);
  Router.events.on("routeChangeComplete", cb);
  return () => {
    window.removeEventListener("hashchange", cb);
    window.removeEventListener("popstate", cb);
    Router.events.off("hashChangeComplete", cb);
    Router.events.off("routeChangeComplete", cb);
  };
}

/** The URL's #part, which only the browser knows; empty on the server. */
export const useHash = () =>
  useSyncExternalStore(
    onHash,
    () => window.location.hash,
    () => "",
  );
