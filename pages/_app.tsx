import type { AppProps } from "next/app";
import "../styles/globals.css";
import Script from "next/script";

function MyApp({ Component, pageProps }: AppProps) {
  return (
    <>
      {/* Amplitude analytics (core + session replay) */}
      <Script
        id="amplitude-core"
        src="https://cdn.amplitude.com/libs/analytics-browser-2.11.1-min.js.gz"
        strategy="afterInteractive"
        crossOrigin="anonymous"
      />
      <Script
        id="amplitude-replay"
        src="https://cdn.amplitude.com/libs/plugin-session-replay-browser-1.8.0-min.js.gz"
        strategy="afterInteractive"
        crossOrigin="anonymous"
      />
      <Script id="amplitude-init" strategy="afterInteractive">
        {`
          (function initAmplitude(){
            var key = '${process.env.NEXT_PUBLIC_AMPLITUDE_API_KEY || ''}';
            if (!key) return;
            function ready(){ return typeof window !== 'undefined' && window.amplitude && window.sessionReplay; }
            function tryInit(n){
              if (ready()) {
                window.amplitude.add(window.sessionReplay.plugin({ sampleRate: 1 }));
                window.amplitude.init(key, { autocapture: { elementInteractions: true }, defaultTracking: true });
                return;
              }
              if (n > 0) setTimeout(function(){ tryInit(n-1); }, 100);
            }
            tryInit(50);
          })();
        `}
      </Script>

      {/* Smartlook tracking script (avoid id='smartlook' to prevent global var collision) */}
      <Script id="smartlook-init" strategy="afterInteractive">
        {`
          window.smartlook||(function(d) {
            var o=window.smartlook=function(){ o.api.push(arguments)},h=d.getElementsByTagName('head')[0];
            var c=d.createElement('script');o.api=new Array();c.async=true;c.type='text/javascript';
            c.charset='utf-8';c.src='https://web-sdk.smartlook.com/recorder.js';h.appendChild(c);
          })(document);
          window.smartlook('init', '19e87344cff6937f46a5db17204f5bd47ce26f29', { region: 'eu' });
        `}
      </Script>

      {/* Your app */}
      <Component {...pageProps} />
    </>
  );
}

export default MyApp;
