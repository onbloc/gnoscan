/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import BigNumber from "bignumber.js";
import isPropValid from "@emotion/is-prop-valid";
import { StyleSheetManager } from "styled-components";
import { RecoilRoot } from "recoil";
import { GlobalStyle } from "../styles";
import { HydrationBoundary, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Layout } from "@/components/core/layout";
import { ErrorBoundary } from "@/components/core/error-boundary";
import "antd/dist/reset.css";
import Meta from "@/components/core/layout/meta";
import GoogleAnalytics from "@/components/core/layout/google-analytics";
import DefaultChainData from "public/resource/chains.json";
import NetworkProvider from "@/providers/network-provider";
import ServiceProvider from "@/providers/service-provider";
import { getNetworkConfig } from "@/common/config/network.config";
import { CACHE_POLICY } from "@/common/values/query.constant";

// v11 throws on invalid input by default; keep the previous NaN behavior the code relies on.
BigNumber.config({ STRICT: false });

const App: React.FC = ({ Component, pageProps }: any) => {
  const [networks] = React.useState(() => getNetworkConfig(DefaultChainData));
  // Create the client once: a new client per render would drop the cache on every route change.
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          // Try the first fetch even when navigator reports offline (v3 behavior), so reachable custom RPCs still load.
          queries: { ...CACHE_POLICY.WARM, networkMode: "offlineFirst" },
        },
      }),
  );

  return (
    <StyleSheetManager shouldForwardProp={(prop, target) => (typeof target === "string" ? isPropValid(prop) : true)}>
      <Meta />
      <GoogleAnalytics />
      <QueryClientProvider client={queryClient}>
        <HydrationBoundary state={pageProps.dehydratedState}>
          <RecoilRoot>
            <ErrorBoundary fallback={<div>ERROR</div>}>
              <NetworkProvider chains={networks}>
                <ServiceProvider>
                  <Layout>
                    <GlobalStyle />
                    <Component {...pageProps} />
                  </Layout>
                </ServiceProvider>
              </NetworkProvider>
            </ErrorBoundary>
          </RecoilRoot>
        </HydrationBoundary>
      </QueryClientProvider>
    </StyleSheetManager>
  );
};

export default App;
