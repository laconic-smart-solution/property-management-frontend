import { ContractUnitPropertySummary } from "@repo/contract";
import { adminContractEntityDetailPath } from "@service-offer/shared/lib/admin-detail-paths";
import { usePrtyUnitDetail } from "@service-offer/shared/queries/prty-unit-detail.query";

export type ContractSelectedUnitPanelProps = {
  unitId: number | null | undefined;
  className?: string;
};

export function ContractSelectedUnitPanel({
  unitId,
  className,
}: ContractSelectedUnitPanelProps) {
  const id = unitId != null && unitId > 0 ? unitId : null;
  const unitQ = usePrtyUnitDetail(id);

  if (id == null) {
    return null;
  }

  const unit = unitQ.data
    ? {
        id: unitQ.data.id,
        name: unitQ.data.name,
        code: unitQ.data.code,
        pricePerMonth: unitQ.data.pricePerMonth,
        floorDisplayName: unitQ.data.floorDisplayName,
        status: unitQ.data.status,
      }
    : null;

  return (
    <ContractUnitPropertySummary
      unit={unit}
      loading={unitQ.isLoading}
      error={unitQ.isError}
      unitDetailHref={adminContractEntityDetailPath("UNIT", id)}
      className={className}
    />
  );
}
