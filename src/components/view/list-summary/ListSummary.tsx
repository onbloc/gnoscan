import React from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { useRecoilValue } from "recoil";

import { makeDisplayNumber } from "@/common/utils/string-util";
import { SkeletonBar } from "@/components/ui/loading/skeleton-bar";
import Text from "@/components/ui/text";
import { BarChartTooltip } from "@/components/ui/chart/bar-chart/bar-chart-tooltip";
import { SummaryPeriodModel } from "@/repositories/api/statistics/response/get-list-summary-response";
import { themeState } from "@/states/theme";
import * as S from "./ListSummary.styles";

export const SummaryGrid = S.Grid;

interface SummaryCardProps {
  title: string;
  // Shows a pulsing dot next to the title for cards fed by recent on-chain activity.
  live?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export const SummaryCard = ({ title, live, footer, children }: SummaryCardProps) => (
  <S.Card>
    <S.CardTitle>
      <Text type="p4" color="tertiary">
        {title}
      </Text>
      {live && <S.LiveDot aria-label="Live" />}
    </S.CardTitle>
    <S.CardBody>{children}</S.CardBody>
    {footer && (
      <Text type="body1" color="tertiary" className="card-footer">
        {footer}
      </Text>
    )}
  </S.Card>
);

export type DeltaTone = "up" | "down";

export interface DeltaBadgeData {
  label: string;
  tone: DeltaTone;
}

const signed = (value: number) => `${value > 0 ? "+" : value < 0 ? "-" : ""}${Math.abs(value)}`;

/**
 * Badge for a change against the previous window. Null deltaPct means the previous window was empty, shown as
 * "new". Undefined means there is no value yet, and a zero change is hidden so a quiet day does not read as a dead chain.
 */
export const toPctBadge = (deltaPct: number | null | undefined, suffix = ""): DeltaBadgeData | undefined => {
  if (deltaPct === undefined) return undefined;
  if (deltaPct === null) return { label: "new", tone: "up" };
  // Checked after rounding so a change like 0.04 reads as no change instead of "0%".
  const rounded = Number(deltaPct.toFixed(1));
  if (rounded === 0) return undefined;
  return { label: `${signed(rounded)}%${suffix}`, tone: rounded > 0 ? "up" : "down" };
};

/** "1 caller", "2 callers": the noun is singular only for exactly one. */
export const countLabel = (count: number, singular: string, plural = `${singular}s`) =>
  `${makeDisplayNumber(count)} ${count === 1 ? singular : plural}`;

export const toCountBadge = (delta: number | undefined, suffix = ""): DeltaBadgeData | undefined => {
  if (!delta) return undefined;
  return { label: `${signed(delta)}${suffix}`, tone: delta > 0 ? "up" : "down" };
};

export const DeltaBadge = ({ badge }: { badge?: DeltaBadgeData }) =>
  badge ? <S.Badge $tone={badge.tone}>{badge.label}</S.Badge> : null;

// "-" when the request failed, so the card keeps its layout while the API is unavailable.
export const SummaryBigNumber = ({
  value,
  isFetched,
  badge,
}: {
  value?: number;
  isFetched: boolean;
  badge?: DeltaBadgeData;
}) =>
  isFetched ? (
    <S.BigNumber>
      <Text type="h3" color="primary">
        {value === undefined ? "-" : makeDisplayNumber(value)}
      </Text>
      <DeltaBadge badge={badge} />
    </S.BigNumber>
  ) : (
    <SkeletonBar width={120} height={28} />
  );

export type BarColor = "blue" | "orange";

export interface BarSeries {
  color: BarColor;
  // Singular noun shown in the hover tooltip when bars are stacked, e.g. "transfer".
  name?: string;
  values: number[];
}

const barTooltipValue = (series: BarSeries[], day: number) =>
  series.length === 1
    ? makeDisplayNumber(series[0].values[day] ?? 0)
    : series
        .map(({ name, values }) => (name ? countLabel(values[day] ?? 0, name) : makeDisplayNumber(values[day] ?? 0)))
        .join(" · ");

// Read the theme only while a tooltip is shown, so the bars render without a Recoil root.
const SummaryBarTooltip = ({ title, value }: { title: string; value: string }) => {
  const themeMode = useRecoilValue(themeState);
  return <BarChartTooltip themeMode={themeMode} title={title} value={value} />;
};

/** A bar's 24h period in the viewer's local time, e.g. "10/26 19:58 ~ 10/27 19:58". */
export const formatSummaryPeriod = ({ start, end }: SummaryPeriodModel) =>
  `${dayjs(start).format("MM/DD HH:mm")} ~ ${dayjs(end).format("MM/DD HH:mm")}`;

/**
 * 7 bars of back to back 24h periods, oldest first, with the period and value shown on hover like the home page
 * charts. Series are stacked bottom up and the last bar, the card's 24h figure, is drawn at full strength.
 */
export const SummaryBars = ({
  series,
  periods,
  label,
}: {
  series: BarSeries[];
  periods: SummaryPeriodModel[];
  label: string;
}) => {
  const [hoveredDay, setHoveredDay] = React.useState<number | null>(null);
  const days = series[0]?.values.length ?? 0;
  // An empty area keeps the card's height while the bars load or after a failed request.
  if (days === 0) return <S.BarsArea />;

  const totals = Array.from({ length: days }, (_, day) => series.reduce((sum, s) => sum + (s.values[day] ?? 0), 0));
  const max = Math.max(...totals, 1);

  return (
    <S.BarsArea>
      <S.Bars role="group" aria-label={label}>
        {totals.map((total, day) => (
          <S.BarSlot
            key={day}
            tabIndex={0}
            aria-label={`${periods[day] ? formatSummaryPeriod(periods[day]) : ""} ${barTooltipValue(series, day)}`}
            onMouseEnter={() => setHoveredDay(day)}
            onMouseLeave={() => setHoveredDay(null)}
            onFocus={() => setHoveredDay(day)}
            onBlur={() => setHoveredDay(null)}
          >
            <S.BarColumn style={{ height: `${(total / max) * 100}%` }} $today={day === days - 1} $empty={total === 0}>
              {series.map(({ color, values }) => (
                <S.BarSegment key={color} $color={color} style={{ flexGrow: values[day] ?? 0 }} />
              ))}
            </S.BarColumn>
          </S.BarSlot>
        ))}
      </S.Bars>
      {hoveredDay !== null && (
        <S.BarTooltip
          aria-hidden="true"
          // The first and last days hug the card edge so the tooltip stays inside it.
          style={
            hoveredDay === 0
              ? { left: 0 }
              : hoveredDay === days - 1
                ? { right: 0 }
                : { left: `${((hoveredDay + 0.5) / days) * 100}%`, transform: "translateX(-50%)" }
          }
        >
          <SummaryBarTooltip
            title={periods[hoveredDay] ? formatSummaryPeriod(periods[hoveredDay]) : ""}
            value={barTooltipValue(series, hoveredDay)}
          />
        </S.BarTooltip>
      )}
    </S.BarsArea>
  );
};

export const SummaryLegendDot = ({ color }: { color: BarColor }) => <S.LegendDot $color={color} />;

export interface SummaryRowData {
  key: string;
  href: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  // Logo or artwork before the title.
  media?: React.ReactNode;
  // Right side: a time, or a count with its change.
  value?: string;
  // Link for the value alone, e.g. a token's age opening its creation transaction.
  valueHref?: string;
  badge?: DeltaBadgeData;
}

/**
 * Up to three rows, numbered when ranked. Shows skeletons while loading, "-" when the request failed with nothing
 * to show, and emptyText when there are none.
 */
export const SummaryRows = ({
  rows,
  isFetched,
  emptyText,
  ranked,
  isError,
}: {
  rows: SummaryRowData[];
  isFetched: boolean;
  emptyText: string;
  ranked?: boolean;
  isError?: boolean;
}) => {
  if (!isFetched) {
    return (
      <S.Rows>
        {[0, 1, 2].map(index => (
          <SkeletonBar key={index} width={180} height={36} />
        ))}
      </S.Rows>
    );
  }

  if (rows.length === 0) {
    return (
      <Text type="p4" color="tertiary">
        {isError ? "-" : emptyText}
      </Text>
    );
  }

  return (
    <S.Rows>
      {rows.map((row, index) => {
        const main = (
          <>
            {ranked && (
              <Text type="body1" color="tertiary" className="row-rank">
                {index + 1}
              </Text>
            )}
            {row.media && <S.Media>{row.media}</S.Media>}
            <S.RowText>
              <Text type="p4" color="blue" className="ellipsis">
                {row.title}
              </Text>
              {row.subtitle && (
                <Text type="body1" color="tertiary" className="ellipsis">
                  {row.subtitle}
                </Text>
              )}
            </S.RowText>
          </>
        );

        // Links cannot nest, so a value with its own link sits beside the row's link.
        if (row.valueHref) {
          return (
            <S.StaticRow key={row.key}>
              <S.RowMain href={row.href}>{main}</S.RowMain>
              <Link href={row.valueHref} className="row-value">
                <Text type="p4" color="blue">
                  {row.value}
                </Text>
              </Link>
              <DeltaBadge badge={row.badge} />
            </S.StaticRow>
          );
        }

        return (
          <S.Row key={row.key} href={row.href}>
            {main}
            {row.value && (
              <Text type="p4" color={row.badge ? "primary" : "tertiary"} className="row-value">
                {row.value}
              </Text>
            )}
            <DeltaBadge badge={row.badge} />
          </S.Row>
        );
      })}
    </S.Rows>
  );
};

/** Label on the left, value or link on the right, under a divider. */
export const SummaryFacts = ({ facts }: { facts: { label: string; value: React.ReactNode }[] }) => (
  <S.Facts>
    {facts.map(({ label, value }) => (
      <S.Fact key={label}>
        <Text type="body1" color="tertiary">
          {label}
        </Text>
        {value}
      </S.Fact>
    ))}
  </S.Facts>
);
