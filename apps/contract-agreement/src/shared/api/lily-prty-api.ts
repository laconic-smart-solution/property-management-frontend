import { AxiosError } from "axios";
import { lilyApiClient } from "@contract-agreement/shared/api/lily-http-client";
import type { LilySvoApiResponse, LilySvoPageMeta } from "@contract-agreement/shared/types/lily-api.types";

function axiosErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return e.message || "Request failed";
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

export type PrtyProjectListRow = {
  id: number;
  name?: string | null;
  cityName?: string | null;
};

export type PrtyBuildingListRow = {
  id: number;
  name?: string | null;
  code?: string | null;
  projectId?: number | null;
  projectName?: string | null;
};

export type PrtyFloorListRow = {
  id: number;
  displayName?: string | null;
  buildingId?: number | null;
  buildingCode?: string | null;
  floorNumber?: number | null;
};

export type PrtyUnitListRow = {
  id: number;
  name?: string | null;
  code?: string | null;
  floorId?: number | null;
  floorDisplayName?: string | null;
};

export type PrtyProjectDetailDto = {
  id: number;
  name?: string | null;
  cityName?: string | null;
};

export type PrtyBuildingDetailDto = {
  id: number;
  name?: string | null;
  code?: string | null;
  projectId?: number | null;
  projectName?: string | null;
};

export type PrtyFloorDetailDto = {
  id: number;
  displayName?: string | null;
  buildingId?: number | null;
  buildingCode?: string | null;
  floorNumber?: number | null;
};

export type PrtyUnitDetailDto = {
  id: number;
  name?: string | null;
  code?: string | null;
  floorId?: number | null;
  floorDisplayName?: string | null;
  unitTypeId?: number | null;
  totalAreaSqm?: number | null;
  pricePerMonth?: number | null;
  status?: string | null;
};

type CodeValueTypeDto = {
  id: number;
  category?: string | null;
  type?: string | null;
  color?: string | null;
};

type PrtyPageBody<F> = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: F;
};

async function getPrtyEnvelope<T>(path: string): Promise<T> {
  try {
    const res = await lilyApiClient.get<LilySvoApiResponse<T>>(path);
    const envelope = res.data;
    if (!envelope.success || envelope.data == null) {
      throw new Error(envelope.message ?? "Request failed");
    }
    return envelope.data;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

async function postPrtyPageable<T, F>(
  path: string,
  body: PrtyPageBody<F>,
): Promise<{ items: T[]; meta: LilySvoPageMeta | null }> {
  try {
    const res = await lilyApiClient.post<LilySvoApiResponse<T[]>>(path, {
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

/** `POST /api/v1/prty/projects/pageable` */
export function postPrtyProjectsPageable(
  body: PrtyPageBody<{ name?: string }>,
): Promise<{ items: PrtyProjectListRow[]; meta: LilySvoPageMeta | null }> {
  return postPrtyPageable<PrtyProjectListRow, { name?: string }>(
    "/prty/projects/pageable",
    { ...body, sortBy: body.sortBy ?? "name" },
  );
}

/** `POST /api/v1/prty/buildings/pageable` */
export function postPrtyBuildingsPageable(
  body: PrtyPageBody<{ name?: string; code?: string }>,
): Promise<{ items: PrtyBuildingListRow[]; meta: LilySvoPageMeta | null }> {
  return postPrtyPageable<PrtyBuildingListRow, { name?: string; code?: string }>(
    "/prty/buildings/pageable",
    { ...body, sortBy: body.sortBy ?? "name" },
  );
}

/** `POST /api/v1/prty/floors/pageable` */
export function postPrtyFloorsPageable(
  body: PrtyPageBody<{ displayName?: string }>,
): Promise<{ items: PrtyFloorListRow[]; meta: LilySvoPageMeta | null }> {
  return postPrtyPageable<PrtyFloorListRow, { displayName?: string }>(
    "/prty/floors/pageable",
    { ...body, sortBy: body.sortBy ?? "displayName" },
  );
}

/** `POST /api/v1/prty/units/pageable` */
export function postPrtyUnitsPageable(
  body: PrtyPageBody<{ keyword?: string; rentable?: boolean; status?: string }>,
): Promise<{ items: PrtyUnitListRow[]; meta: LilySvoPageMeta | null }> {
  return postPrtyPageable<
    PrtyUnitListRow,
    { keyword?: string; rentable?: boolean; status?: string }
  >(
    "/prty/units/pageable",
    { ...body, sortBy: body.sortBy ?? "name" },
  );
}

/** `GET /api/v1/prty/projects/{id}` */
export function getPrtyProjectById(id: number): Promise<PrtyProjectDetailDto> {
  return getPrtyEnvelope<PrtyProjectDetailDto>(`/prty/projects/${id}`);
}

/** `GET /api/v1/prty/buildings/{id}` */
export function getPrtyBuildingById(id: number): Promise<PrtyBuildingDetailDto> {
  return getPrtyEnvelope<PrtyBuildingDetailDto>(`/prty/buildings/${id}`);
}

/** `GET /api/v1/prty/floors/{id}` */
export function getPrtyFloorById(id: number): Promise<PrtyFloorDetailDto> {
  return getPrtyEnvelope<PrtyFloorDetailDto>(`/prty/floors/${id}`);
}

/** `GET /api/v1/prty/units/{id}` */
export function getPrtyUnitById(id: number): Promise<PrtyUnitDetailDto> {
  return getPrtyEnvelope<PrtyUnitDetailDto>(`/prty/units/${id}`);
}

/** `GET /api/v1/code-value-types/{id}` — resolves unit type display text. */
export function getCodeValueTypeById(id: number): Promise<CodeValueTypeDto> {
  return getPrtyEnvelope<CodeValueTypeDto>(`/code-value-types/${id}`);
}
