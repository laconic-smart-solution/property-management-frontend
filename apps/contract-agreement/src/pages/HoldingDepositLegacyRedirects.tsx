import { Navigate, useParams } from "react-router-dom";
import {
  holdingDepositDetailPath,
  holdingDepositEditPath,
  holdingDepositListPath,
  holdingDepositNewPath,
} from "@contract-agreement/lib/holding-deposit-paths";

export function HoldingDepositLegacyListRedirect() {
  return <Navigate to={holdingDepositListPath()} replace />;
}

export function HoldingDepositLegacyNewRedirect() {
  return <Navigate to={holdingDepositNewPath()} replace />;
}

export function HoldingDepositLegacyDetailRedirect() {
  const { agreementId } = useParams<{ agreementId: string }>();
  if (!agreementId) {
    return <Navigate to={holdingDepositListPath()} replace />;
  }
  return <Navigate to={holdingDepositDetailPath(agreementId)} replace />;
}

export function HoldingDepositLegacyEditRedirect() {
  const { agreementId } = useParams<{ agreementId: string }>();
  if (!agreementId) {
    return <Navigate to={holdingDepositListPath()} replace />;
  }
  return <Navigate to={holdingDepositEditPath(agreementId)} replace />;
}
