import React, { useState, useCallback, useEffect, useRef } from "react";
import styled, { css } from "styled-components";
import Text from "@/components/ui/text";
import mixins from "@/styles/mixins";
import { Tooltip as AntdTooltip } from "antd";
import { default as themeStyle } from "@/styles/theme";
import { useRecoilState, useRecoilValue } from "recoil";
import { themeState } from "@/states";
import { zindex } from "@/common/values/z-index";

export type TriggerType = "click" | "hover";
interface TooltipProps {
  className?: string;
  children: React.ReactNode;
  content: React.ReactNode | string;
  trigger?: TriggerType;
  width?: number;
  copyText?: string;
  contentWidth?: string;
  visible?: boolean;
  // Also open on keyboard focus (hover trigger only)
  openOnFocus?: boolean;
  // Hover tooltip only: on a touch screen it opens on tap instead of touch start, and closes on scroll,
  // so swiping across it only scrolls
  tapToOpen?: boolean;
  // Hover tooltip only: keeps the trigger in place but never opens (e.g. text that is not truncated)
  disabled?: boolean;
  // Hover tooltip only: class on the antd overlay, for per-tooltip overrides
  overlayClassName?: string;
  // Hover tooltip only: stacking level of the antd overlay, for tooltips opened from inside a modal
  // (click tooltips always sit above modals so "Copied!" is visible inside sheets)
  zIndex?: number;
}

const Tooltip = ({
  className,
  children,
  content,
  trigger = "hover",
  width,
  copyText = "",
  visible = true,
  openOnFocus = false,
  disabled = false,
  tapToOpen = false,
  overlayClassName,
  zIndex = zindex.tooltip,
}: TooltipProps) => {
  const [isClicked, setIsClicked] = useState<boolean>(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [canHover, setCanHover] = useState<boolean>(true);
  const isTapOnly = tapToOpen && !canHover;

  // On a touch screen a hover tooltip over a link would open on the first tap, and the link would need a second one.
  // Buttons are left alone: the ones in a tooltip only show it, and a tap on them has nothing else to do.
  const handleHoverChange = (open: boolean) => {
    const canHover = window.matchMedia?.("(hover: hover)").matches ?? true;
    if (open && !canHover && wrapperRef.current?.querySelector("a[href]")) return;
    setIsHovered(open);
  };
  const themeMode = useRecoilValue(themeState);

  useEffect(() => {
    if (tapToOpen) setCanHover(window.matchMedia?.("(hover: hover)").matches ?? true);
  }, [tapToOpen]);

  useEffect(() => {
    if (!isTapOnly || !isHovered) return;
    const close = () => setIsHovered(false);
    // Scroll events do not bubble, so the capture phase also catches a scrolling table
    window.addEventListener("scroll", close, { capture: true, passive: true });
    return () => window.removeEventListener("scroll", close, { capture: true });
  }, [isTapOnly, isHovered]);

  // Without hover the click trigger only covers taps, so keyboard users get the same two ways in as on a mouse
  // device: focus (unless it comes from a tap, which opens through the click) and Enter / Space.
  const isPressedRef = useRef(false);
  const tapOnlyHandlers = isTapOnly
    ? {
        onPointerDown: () => {
          isPressedRef.current = true;
        },
        onPointerCancel: () => {
          isPressedRef.current = false;
        },
        onClick: () => {
          isPressedRef.current = false;
        },
        onFocus: () => {
          if (!isPressedRef.current) setIsHovered(true);
        },
        // The click trigger does not close on blur, so a keyboard-opened popup would stay over the next cell
        onBlur: () => setIsHovered(false),
      }
    : {};

  const handleKeyDown = (event: React.KeyboardEvent) => {
    // Escape closes only the popup (and is not passed on to e.g. a modal); the trigger keeps its focus
    if (event.key === "Escape" && isHovered) {
      event.stopPropagation();
      setIsHovered(false);
    } else if (isTapOnly && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      setIsHovered(true);
    }
  };

  // useEffect(() => {
  //   const timer = setTimeout(() => setIsClicked(false), 2000);
  //   return () => {
  //     clearTimeout(timer);
  //   };
  // }, [isClicked]);

  const getCurrentTheme = () => {
    return themeMode === "dark" ? themeStyle.darkTheme : themeStyle.lightTheme;
  };
  const getTooltipStyle = (width?: number, padding?: number) => {
    return {
      diplay: "flex",
      width: width ? `${width}px` : "fit-content",
      backgroundColor: getCurrentTheme().base,
      color: getCurrentTheme().tertiary,
      fontSize: "12px",
      lineHeight: "16px",
      fontFamily: "Roboto, sans-serif",
      padding: padding ? `${padding}px` : "16px",
    };
  };

  const clickTimer = (open: boolean) => {
    setIsClicked(true);
    navigator?.clipboard?.writeText(copyText);
    const timer = setTimeout(() => setIsClicked(false), 2000);
    return () => {
      clearTimeout(timer);
    };
  };

  if (!visible) {
    return <Wrapper className={className}>{children}</Wrapper>;
  }

  return (
    <Wrapper className={className} ref={wrapperRef} onKeyDown={handleKeyDown} {...tapOnlyHandlers}>
      {trigger === "click" ? (
        <>
          <AntdTooltip
            zIndex={zindex.modalTooltip}
            trigger="click"
            styles={{ container: getTooltipStyle(width, 8) }}
            color={getCurrentTheme().base}
            title={<TooltipWrapper>{content}</TooltipWrapper>}
            open={isClicked}
            onOpenChange={clickTimer}
          >
            <div className="tooltip-button cursor">{children}</div>
          </AntdTooltip>
          {/* The popup is not tied to its trigger, so announce the click result (e.g. "Copied!") here. */}
          <ClickStatus role="status">{isClicked ? content : null}</ClickStatus>
        </>
      ) : (
        <AntdTooltip
          zIndex={zIndex}
          overlayClassName={overlayClassName}
          trigger={isTapOnly ? "click" : openOnFocus ? ["hover", "focus"] : "hover"}
          open={isHovered && !disabled}
          onOpenChange={handleHoverChange}
          styles={{ container: getTooltipStyle(width, 16) }}
          color={getCurrentTheme().base}
          title={<TooltipWrapper>{content}</TooltipWrapper>}
        >
          <div className="tooltip-button">{children}</div>
        </AntdTooltip>
      )}
    </Wrapper>
  );
};

const Wrapper = styled.div`
  position: relative;
  display: inline-block;
  vertical-align: top;
  .tooltip-button {
    ${mixins.flexbox("row", "center", "center")};

    & button {
      cursor: default;
    }

    &.cursor,
    &.cursor button {
      cursor: pointer;
    }
  }
`;

// Visually hidden but still read by screen readers
const ClickStatus = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
`;

const TooltipWrapper = styled.div`
  word-break: keep-all;
  text-align: center;
`;

// Bound the tooltip to its container so long text gets the CSS ellipsis
export const EllipsisTooltip = styled(Tooltip)`
  max-width: 100%;
  min-width: 0;

  .tooltip-button,
  a {
    min-width: 0;
  }
`;

export default Tooltip;
