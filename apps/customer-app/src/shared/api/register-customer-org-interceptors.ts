import { apiClient, authClient } from "@repo/auth-ui";
import { prtyClient } from "@property-management/shared/api/prty-client";

import { attachCustomerOrganizationIdInterceptor } from "@customer-app/shared/lib/customer-org-header";

attachCustomerOrganizationIdInterceptor(authClient);
attachCustomerOrganizationIdInterceptor(apiClient);
attachCustomerOrganizationIdInterceptor(prtyClient);
