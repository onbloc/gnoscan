import React from "react";
import Link from "next/link";
import styled from "styled-components";
import IconSuccess from "@/assets/svgs/icon-status-success.svg";
import IconFail from "@/assets/svgs/icon-status-fail.svg";
import { StatusKeyType } from "@/common/utils";
import { media } from "@/common/values/ui.constant";
import { textEllipsis } from "@/common/utils/string-util";
import { toDisplayHash } from "@/common/utils/transaction.utility";
import { useNetwork } from "@/common/hooks/use-network";

interface Props {
  txHash: string;
  status: StatusKeyType;
}

export const TxHash = ({ txHash, status }: Props) => {
  const { getUrlWithNetwork } = useNetwork();
  const displayHash = toDisplayHash(txHash ?? "");

  return (
    <TxHashWrapper>
      <Link className="ellipsis" href={getUrlWithNetwork(`/transactions/details?txhash=${displayHash}`)}>
        {textEllipsis(displayHash, 8)}
      </Link>
      <span className="status">{status === "failure" ? <IconFail /> : <IconSuccess />}</span>
    </TxHashWrapper>
  );
};

const TxHashWrapper = styled.div`
  & {
    display: flex;
    width: 100%;
    height: auto;
    justify-content: center;
    align-items: center;

    // Below desktop the column is as wide as its content, so the icon needs its own space.
    ${media.NOT_DESKTOP} {
      gap: 6px;
    }

    a {
      width: 100%;
    }

    .status {
      display: flex;
      justify-content: center;
      align-items: center;
      padding-right: 5px;
    }
  }
`;
