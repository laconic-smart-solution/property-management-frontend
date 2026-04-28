import { AxiosError } from "axios";
import { lilyPrtyClient } from "@communication-notification/shared/api/lily-prty-client";

function axiosErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return e.message || "Request failed";
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T | null;
  meta?: {
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
  } | null;
};

export type PrtyProjectListRow = {
  id: number;
  name?: string | null;
  cityName?: string | null;
};

export type PrtyBuildingListRow = {
  id: number;
  name?: string | null;
  code?: string | null;
  projectName?: string | null;
};

export type PrtyFloorListRow = {
  id: number;
  displayName?: string | null;
  buildingCode?: string | null;
  floorNumber?: number | null;
};

export type PrtyUnitListRow = {
  id: number;
  name?: string | null;
  code?: string | null;
  floorDisplayName?: string | null;
};

type PrtyPageBody<F> = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: F;
};

async function postPrtyPageable<T, F>(
  path: string,
  body: PrtyPageBody<F>,
): Promise<{ items: T[]; meta: ApiEnvelope<T[]>["meta"] }> {
  try {
    const res = await lilyPrtyClient.post<ApiEnvelope<T[]>>(path, {
      pageNumber: body.pageNumber ?? 1,
      pageSize: body.pageSize ?? 20,
      sortBy: body.sortBy,
      sortOrder: body.sortOrder ?? "ASC",
      filter: body.filter ?? {},
    });
    const envelope = res.data;
    if (!envelope.success || envelope.data == null) {
      throw new Error(envelope.message ?? "Request failed");
    }
    return { items: envelope.data, meta: envelope.meta ?? null };
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export function postPrtyProjectsPageable(
  body: PrtyPageBody<{ name?: string }>,
): Promise<{ items: PrtyProjectListRow[]; meta: ApiEnvelope<PrtyProjectListRow[]>["meta"] }> {
  return postPrtyPageable("/prty/projects/pageable", { ...body, sortBy: body.sortBy ?? "name" });
}

export function postPrtyBuildingsPageable(
  body: PrtyPageBody<{ name?: string; code?: string }>,
): Promise<{ items: PrtyBuildingListRow[]; meta: ApiEnvelope<PrtyBuildingListRow[]>["meta"] }> {
  return postPrtyPageable("/prty/buildings/pageable", { ...body, sortBy: body.sortBy ?? "name" });
}

export function postPrtyFloorsPageable(
  body: PrtyPageBody<{ displayName?: string }>,
): Promise<{ items: PrtyFloorListRow[]; meta: ApiEnvelope<PrtyFloorListRow[]>["meta"] }> {
  return postPrtyPageable("/prty/floors/pageable", { ...body, sortBy: body.sortBy ?? "displayName" });
}

export function postPrtyUnitsPageable(
  body: PrtyPageBody<{ keyword?: string }>,
): Promise<{ items: PrtyUnitListRow[]; meta: ApiEnvelope<PrtyUnitListRow[]>["meta"] }> {
  return postPrtyPageable("/prty/units/pageable", { ...body, sortBy: body.sortBy ?? "name" });
}

