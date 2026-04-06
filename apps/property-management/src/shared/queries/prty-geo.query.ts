import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
import { prtyCityService } from "@property-management/shared/services/prty-city.service";
import { prtyCountryService } from "@property-management/shared/services/prty-country.service";
import type {
  PrtyCityCreateRequest,
  PrtyCityUpdateRequest,
  PrtyCountryCreateRequest,
  PrtyCountryUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const usePrtyCountries = (options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.countries.list(),
    queryFn: () => prtyCountryService.getAll(),
    enabled,
  });
};

export const usePrtyCountry = (id: number | undefined, options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.countries.detail(id ?? -1),
    queryFn: () => prtyCountryService.getById(id!),
    enabled: enabled && id !== undefined && Number.isFinite(id),
  });
};

export const useCreatePrtyCountry = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PrtyCountryCreateRequest) => prtyCountryService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.countries.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.projects.all() });
      showToast.success({ title: "Country created" });
    },
  });
};

export const useUpdatePrtyCountry = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: PrtyCountryUpdateRequest }) =>
      prtyCountryService.update(id, body),
    onSuccess: (_data, { id }) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.countries.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.countries.detail(id) });
      void qc.invalidateQueries({ queryKey: prtyKeys.cities.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.projects.all() });
      showToast.success({ title: "Country updated" });
    },
  });
};

export const useDeletePrtyCountry = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => prtyCountryService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.countries.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.cities.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.projects.all() });
      showToast.success({ title: "Country deleted" });
    },
  });
};

export const usePrtyCities = (options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.cities.list(),
    queryFn: () => prtyCityService.getAll(),
    enabled,
  });
};

export const usePrtyCity = (id: number | undefined, options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: prtyKeys.cities.detail(id ?? -1),
    queryFn: () => prtyCityService.getById(id!),
    enabled: enabled && id !== undefined && Number.isFinite(id),
  });
};

export const useCreatePrtyCity = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PrtyCityCreateRequest) => prtyCityService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.cities.all() });
      showToast.success({ title: "City created" });
    },
  });
};

export const useUpdatePrtyCity = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: PrtyCityUpdateRequest }) =>
      prtyCityService.update(id, body),
    onSuccess: (_data, { id }) => {
      void qc.invalidateQueries({ queryKey: prtyKeys.cities.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.cities.detail(id) });
      showToast.success({ title: "City updated" });
    },
  });
};

export const useDeletePrtyCity = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => prtyCityService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: prtyKeys.cities.all() });
      void qc.invalidateQueries({ queryKey: prtyKeys.projects.all() });
      showToast.success({ title: "City deleted" });
    },
  });
};
