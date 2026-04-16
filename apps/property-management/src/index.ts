export { propertyManagementRoutes } from "./routes";
export type * from "./types/erd";
export {
  prtyClient as propertyManagementClient,
  setPrtyAuthToken as setPropertyManagementAuthToken,
} from "./shared/api/prty-client";
