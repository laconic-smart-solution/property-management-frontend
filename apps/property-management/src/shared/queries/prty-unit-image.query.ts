import { showToast } from "@repo/ui";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyUnitImageService } from "@property-management/shared/services/prty-unit-image.service";
import type {
  PrtyUnitImageCreateRequest,
  PrtyUnitImagePageRequest,
  PrtyUnitImageUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const usePrtyUnitImagesPage = (
  body: PrtyUnitImagePageRequest,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.unitImages.page(JSON.stringify(body)),
    queryFn: () => prtyUnitImageService.page(body),
    enabled,
    placeholderData: keepPreviousData,
  });
};

export const useCreatePrtyUnitImage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PrtyUnitImageCreateRequest) => prtyUnitImageService.create(body),
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.unitImages.all() });
      if (created.unitId != null) {
        void qc.invalidateQueries({
          queryKey: prtyKeys.unitImages.byUnit(created.unitId),
        });
      }
    },
  });
};

export const useUpdatePrtyUnitImage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: PrtyUnitImageUpdateRequest }) =>
      prtyUnitImageService.update(args.id, args.body),
    onSuccess: (_data, args) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.unitImages.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.unitImages.detail(args.id) });
    },
  });
};

export const useDeletePrtyUnitImage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => prtyUnitImageService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.unitImages.all() });
      showToast.success({ title: "Image removed" });
    },
  });
};
