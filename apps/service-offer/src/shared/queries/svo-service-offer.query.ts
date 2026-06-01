import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import type { LilySvoListPageableBody } from "@service-offer/shared/api/svo-lily-api";
import { svoServiceOfferService } from "@service-offer/shared/services/svo-service-offer.service";
import type { SvoFormScalarPayload } from "@service-offer/shared/services/svo-service-offer-payload";
import { svoQueryKeys } from "./svo-query-keys";
import { isAllowedAgreementMime } from "@service-offer/shared/lib/svo-file-encode";

export function useSvoServiceOffers() {
  return useQuery({
    queryKey: svoQueryKeys.list(),
    queryFn: () => svoServiceOfferService.list(),
  });
}

/** Server-paged list (`POST .../service-offers/pageable`). */
export function useSvoServiceOffersPage(body: LilySvoListPageableBody) {
  return useQuery({
    queryKey: svoQueryKeys.listPage(body),
    queryFn: () => svoServiceOfferService.listPage(body),
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
}

export function useSvoServiceOffer(id: string | undefined) {
  return useQuery({
    queryKey: svoQueryKeys.detail(id ?? ""),
    queryFn: async () => {
      const row = await svoServiceOfferService.getById(id!);
      if (row == null) {
        throw new Error("Service not found");
      }
      return row;
    },
    enabled: Boolean(id),
  });
}

export function useSvoCreateServiceOffer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { values: SvoFormScalarPayload; agreement: File | null; linked: File[] }) => {
      if (args.agreement && !isAllowedAgreementMime(args.agreement.type, args.agreement.name)) {
        throw new Error("Service agreement must be a PDF or DOCX file.");
      }
      for (const f of args.linked) {
        if (!isAllowedAgreementMime(f.type, f.name)) {
          throw new Error(`Linked file “${f.name}” must be a PDF or DOCX.`);
        }
      }
      return svoServiceOfferService.create({
        ...args.values,
        agreement: args.agreement,
        linked: args.linked,
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: svoQueryKeys.list() });
      void qc.invalidateQueries({ queryKey: [...svoQueryKeys.all, "list-page"] });
      showToast.success({ title: "Service created" });
    },
    onError: (e) => {
      showToast.error({
        title: "Could not create service",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    },
  });
}

export function useSvoUpdateServiceOffer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      id: string;
      values: import("@service-offer/shared/services/svo-service-offer-payload").SvoFormScalarPayload;
      agreementFile: File | null;
      keepLinkedIds: string[];
      newLinkedFiles: File[];
    }) => {
      const existing = await svoServiceOfferService.getById(args.id);
      if (!existing) throw new Error("Service not found");

      for (const f of args.newLinkedFiles) {
        if (!isAllowedAgreementMime(f.type, f.name)) {
          throw new Error(`Linked file “${f.name}” must be a PDF or DOCX.`);
        }
      }

      if (args.agreementFile) {
        if (!isAllowedAgreementMime(args.agreementFile.type, args.agreementFile.name)) {
          throw new Error("Service agreement must be a PDF or DOCX file.");
        }
      }

      return svoServiceOfferService.update({
        id: args.id,
        values: args.values,
        agreementFile: args.agreementFile,
        keepLinkedIds: args.keepLinkedIds,
        newLinkedFiles: args.newLinkedFiles,
        existing,
      });
    },
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: svoQueryKeys.list() });
      void qc.invalidateQueries({ queryKey: [...svoQueryKeys.all, "list-page"] });
      void qc.invalidateQueries({ queryKey: svoQueryKeys.detail(variables.id) });
      showToast.success({ title: "Service updated" });
    },
    onError: (e) => {
      showToast.error({
        title: "Could not update service",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    },
  });
}

export function useSvoDeleteServiceOffer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => svoServiceOfferService.remove(id),
    onSuccess: (_d, id) => {
      void qc.invalidateQueries({ queryKey: svoQueryKeys.list() });
      void qc.invalidateQueries({ queryKey: [...svoQueryKeys.all, "list-page"] });
      void qc.invalidateQueries({ queryKey: svoQueryKeys.detail(id) });
      showToast.success({ title: "Service deleted" });
    },
    onError: (e) => {
      showToast.error({
        title: "Could not delete service",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    },
  });
}
