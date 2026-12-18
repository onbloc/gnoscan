import React from "react";
import styled from "styled-components";

import { EllipsisTooltip } from "@/components/ui/tooltip";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

type EllipsisTextProps = { children: string; tooltip?: string } | { children: React.ReactNode; tooltip: string };

/**
 * Single-line text cut short with "...". Only when it is actually cut, it can be focused and its full value
 * opens in a tooltip on hover, focus and tap.
 */
export const EllipsisText = ({ children, tooltip = children as string }: EllipsisTextProps) => {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = React.useState(false);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => setTruncated(element.scrollWidth > element.clientWidth);
    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [children, tooltip]);

  return (
    <EllipsisTooltip content={<FullValue>{tooltip}</FullValue>} disabled={!truncated} openOnFocus>
      <Ellipsis ref={ref} tabIndex={truncated ? 0 : undefined}>
        {children}
      </Ellipsis>
    </EllipsisTooltip>
  );
};

const Ellipsis = styled.span`
  display: block;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

// An unbreakable value breaks inside the tooltip instead of widening it past the screen.
const FullValue = styled.span`
  display: block;
  max-width: min(320px, 80vw);
  overflow-wrap: anywhere;
`;
