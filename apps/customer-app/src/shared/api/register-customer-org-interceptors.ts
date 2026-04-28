import { apiClient, authClient } from "@repo/auth-ui";

import { attachCustomerOrganizationIdInterceptor } from "@customer-app/shared/lib/customer-org-header";

attachCustomerOrganizationIdInterceptor(authClient);
attachCustomerOrganizationIdInterceptor(apiClient);
