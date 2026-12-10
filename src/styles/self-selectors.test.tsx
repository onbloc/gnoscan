import React from "react";
import { renderToString } from "react-dom/server";
import { ServerStyleSheet, ThemeProvider } from "styled-components";

import theme from "@/styles/theme";
import { Panel } from "@/components/view/nft/token-panel/NftTokenPanel.styles";
import { OwnerMenu } from "@/components/view/nft/collection-inventory/NftInventoryToolbar.styles";
import { Spinner } from "@/components/ui/loading/spinner";

const compile = (element: React.ReactElement) => {
  const sheet = new ServerStyleSheet();
  try {
    renderToString(
      sheet.collectStyles(
        <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
          {element}
        </ThemeProvider>,
      ),
    );
    return sheet.getStyleTags();
  } finally {
    sheet.seal();
  }
};

// styled-components v6 reads a nested rule without "&" as a descendant selector, so these must target the element itself.
it("keeps the pseudo-class and pseudo-element rules on the styled element itself", () => {
  const css = compile(
    <>
      <Panel $visible $interactive />
      <OwnerMenu />
      <Spinner />
    </>,
  );

  expect(css).toMatch(/\.[\w-]+:focus\{outline:none;\}/);
  expect(css).toMatch(/\.[\w-]+:focus-visible\{outline:2px solid/);
  expect(css).toMatch(/\.[\w-]+::-webkit-scrollbar\{/);
  expect(css).toMatch(/\.[\w-]+:before\{content:""/);
  expect(css).not.toMatch(/ :(focus|focus-visible|before)\{/);
  expect(css).not.toMatch(/ ::-webkit-scrollbar/);
});
