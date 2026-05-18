import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyProjectService } from "@property-management/shared/services/prty-project.service";
import type {
  PrtyProjectCreateRequest,
  PrtyProjectNestedCreateRequest,
  PrtyProjectPageRequest,
  PrtyProjectUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const usePrtyProjectsPage = (
  body: PrtyProjectPageRequest,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.projects.page(JSON.stringify(body)),
    queryFn: () => prtyProjectService.page(body),
    enabled,
    placeholderData: keepPreviousData,
  });
};

export const usePrtyProjectsAllPage = (
  body: PrtyProjectPageRequest,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.projects.page(`all:${JSON.stringify(body)}`),
    queryFn: () => prtyProjectService.pageAll(body),
    enabled,
    placeholderData: keepPreviousData,
  });
};

export const usePrtyProjects = (options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.projects.list(),
    queryFn: () => prtyProjectService.getAll(),
    enabled,
  });
};

export const usePrtyProject = (id: number | undefined, options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.projects.detail(id ?? -1),
    queryFn: () => prtyProjectService.getById(id!),
    enabled: enabled && id !== undefined && Number.isFinite(id),
  });
};

export const useCreatePrtyProject = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PrtyProjectCreateRequest) => prtyProjectService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.projects.all() });
      showToast.success({ title: "Project created" });
    },
  });
};

export const useCreatePrtyProjectNested = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PrtyProjectNestedCreateRequest) => prtyProjectService.createNested(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.projects.all() });
      showToast.success({ title: "Property created" });
    },
  });
};

export const useUpdatePrtyProject = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: PrtyProjectUpdateRequest }) =>
      prtyProjectService.update(id, body),
    onSuccess: (_data, { id }) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.projects.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.projects.detail(id) });
      showToast.success({ title: "Project updated" });
    },
  });
};

export const useDeletePrtyProject = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => prtyProjectService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.projects.all() });
      showToast.success({ title: "Project deleted" });
    },
  });
};
