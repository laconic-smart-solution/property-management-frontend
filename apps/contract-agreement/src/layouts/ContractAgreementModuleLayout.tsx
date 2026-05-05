import { Outlet } from "react-router-dom";
import { ContractAgreementQueryProvider } from "@contract-agreement/shared/providers/ContractAgreementQueryProvider";

export function ContractAgreementModuleLayout() {
  return (
    <ContractAgreementQueryProvider>
      <Outlet />
    </ContractAgreementQueryProvider>
  );
}
