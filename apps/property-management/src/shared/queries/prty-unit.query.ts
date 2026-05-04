import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import type {
  PrtyUnitCreateRequest,
  PrtyUnitImportFilePageRequest,
  PrtyUnitPageRequest,
  PrtyUnitUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const usePrtyUnitsPage = (
  body: PrtyUnitPageRequest,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.units.page(JSON.stringify(body)),
    queryFn: () => prtyUnitService.page(body),
    enabled,
    placeholderData: keepPreviousData,
  });
};

export const usePrtyUnits = (options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.units.list(),
    queryFn: () => prtyUnitService.getAll(),
    enabled,
  });
};

export const usePrtyUnit = (id: number | undefined, options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.units.detail(id ?? -1),
    queryFn: () => prtyUnitService.getById(id!),
    enabled: enabled && id !== undefined && Number.isFinite(id),
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
};

export const useCreatePrtyUnit = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PrtyUnitCreateRequest) => prtyUnitService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.units.all() });
      showToast.success({ title: "Unit created" });
    },
  });
};

export const useUpdatePrtyUnit = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: PrtyUnitUpdateRequest }) =>
      prtyUnitService.update(args.id, args.body),
    onSuccess: (_data, args) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.units.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.units.detail(args.id) });
      showToast.success({ title: "Unit updated" });
    },
  });
};

export const useDeletePrtyUnit = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => prtyUnitService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.units.all() });
      showToast.success({ title: "Unit deleted" });
    },
  });
};

export const usePrtyUnitImportFilesPage = (
  body: PrtyUnitImportFilePageRequest,
  options: { enabled?: boolean; refetchIntervalMs?: number } = {},
) => {
  const { enabled = true, refetchIntervalMs } = options;
  return useQuery({
    queryKey: prtyKeys.units.importFilesPage(JSON.stringify(body)),
    queryFn: () => prtyUnitService.pageImportFiles(body),
    enabled,
    placeholderData: keepPreviousData,
    refetchInterval: refetchIntervalMs,
  });
};

export const useUploadPrtyUnitImportFile = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => prtyUnitService.uploadImportFile(file),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.units.all() });
      showToast.success({ title: "Import file uploaded" });
    },
  });
};

export const useDownloadPrtyUnitTemplate = () => {
  return useMutation({
    mutationFn: () => prtyUnitService.downloadTemplate(),
  });
};

export const useExportPrtyUnitsExcel = () => {
  return useMutation({
    mutationFn: (body: PrtyUnitPageRequest) => prtyUnitService.exportExcel(body),
  });
};

export const usePrtyUnitImportErrors = (
  importFileId: number | undefined,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.units.importErrors(importFileId ?? -1),
    queryFn: () => prtyUnitService.listImportErrors(importFileId!),
    enabled: enabled && importFileId != null,
  });
};
