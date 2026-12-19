import { getMetaPixelId } from "@/lib/marketing/settings";
import Script from "next/script";

/**
 * Pixel da Meta (Facebook/Instagram Ads). Ativado em Admin → Marketing.
 * Começa revogado e só envia dados depois do "Aceitar" no aviso de cookies.
 */
export async function MetaPixel() {
  const pixelId = await getMetaPixelId();
  if (!pixelId || !/^\d+$/.test(pixelId)) return null;

  return (
    <Script id="meta-pixel" strategy="afterInteractive">
      {`
        !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
        n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
        document,'script','https://connect.facebook.net/en_US/fbevents.js');
        fbq('consent', /(?:^|; )sb_consent=all/.test(document.cookie) ? 'grant' : 'revoke');
        fbq('init', '${pixelId}');
        fbq('track', 'PageView');
      `}
    </Script>
  );
}
