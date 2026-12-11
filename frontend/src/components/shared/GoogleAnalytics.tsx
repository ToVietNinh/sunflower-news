"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

declare global {
  interface Window {
    dataLayer?: IArguments[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

const privateRoute = /^\/(?:admin|account|bookmarks|login|register|forgot-password|reset-password)(?:\/|$)/;

export function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  const pathname = usePathname();
  const isPrivate = privateRoute.test(pathname);
  const initialized = useRef(false);
  const previousPage = useRef<string | null>(null);

  useLayoutEffect(() => {
    window[`ga-disable-${measurementId}`] = isPrivate;
    if (isPrivate) {
      previousPage.current = "";
      return;
    }

    const location = window.location.origin + pathname;
    if (previousPage.current === location) return;

    const queue = (window.dataLayer ??= []);
    window.gtag ??= function () {
      // gtag.js consumes the arguments object used by Google's standard snippet.
      // eslint-disable-next-line prefer-rest-params
      queue.push(arguments);
    };
    if (!initialized.current) window.gtag("js", new Date());
    const referrer = previousPage.current ?? (document.referrer ? new URL(document.referrer).origin : "");
    window.gtag("set", { page_location: location, page_referrer: referrer });
    if (!initialized.current) {
      window.gtag("config", measurementId, { send_page_view: false });
      initialized.current = true;
    }
    function recordPageView() {
      window.gtag?.("event", "page_view", { send_to: measurementId, page_title: document.title });
      previousPage.current = location;
    }
    if (document.title) {
      recordPageView();
      return;
    }

    // Next.js can stream article metadata after the new pathname is visible.
    const observer = new MutationObserver(() => {
      if (document.title) {
        observer.disconnect();
        recordPageView();
      }
    });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [isPrivate, measurementId, pathname]);

  if (isPrivate) return null;
  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive" />;
}
