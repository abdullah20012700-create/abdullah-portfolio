import Script from "next/script";

/**
 * Privacy-friendly, cookieless analytics scaffold.
 * Loads scripts ONLY when the corresponding public env variable is configured.
 */
export function AnalyticsLoader() {
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN?.trim();
  const umamiId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim();
  const umamiSrc = process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL?.trim();

  return (
    <>
      {plausibleDomain ? (
        <Script
          defer
          data-domain={plausibleDomain}
          src="https://plausible.io/js/script.js"
          strategy="afterInteractive"
        />
      ) : null}

      {umamiId && umamiSrc ? (
        <Script
          defer
          src={umamiSrc}
          data-website-id={umamiId}
          strategy="afterInteractive"
        />
      ) : null}
    </>
  );
}
