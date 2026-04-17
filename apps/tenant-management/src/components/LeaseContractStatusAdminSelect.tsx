import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui";
import { useUpdateTnntLeaseContractStatus } from "@tenant-management/shared/queries/tnnt-lease-contract.query";
import {
  TNNT_LEASE_CONTRACT_STATUSES,
  type LeaseContractStatusDto,
} from "@tenant-management/shared/types/tnnt-api.types";

function statusLabel(s: LeaseContractStatusDto): string {
  switch (s) {
    case "DRAFT":
      return "Draft";
    case "PENDING_SIGNATURE":
      return "Pending signature";
    case "ACTIVE":
      return "Active";
    case "EXPIRED":
      return "Expired";
    case "TERMINATED":
      return "Terminated";
    default:
      return s;
  }
}

type LeaseContractStatusAdminSelectProps = {
  contractId: number;
  currentStatus?: LeaseContractStatusDto;
  /** Narrow trigger (e.g. table cell). */
  triggerClassName?: string;
};

export function LeaseContractStatusAdminSelect({
  contractId,
  currentStatus,
  triggerClassName,
}: LeaseContractStatusAdminSelectProps) {
  const mutation = useUpdateTnntLeaseContractStatus();
  const value = currentStatus ?? "DRAFT";

  return (
    <Select
      value={value}
      disabled={mutation.isPending}
      onValueChange={(next) => {
        if (next === value) return;
        mutation.mutate({ id: contractId, status: next as LeaseContractStatusDto });
      }}
    >
      <SelectTrigger
        className={triggerClassName ?? "h-8 w-[min(100%,11rem)] min-w-[9rem] text-xs"}
        size="sm"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {TNNT_LEASE_CONTRACT_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {statusLabel(s)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
