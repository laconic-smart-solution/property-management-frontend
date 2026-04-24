import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import {
  svoServiceOfferService,
  svoBuildPersistedFiles,
} from "@service-offer/shared/services/svo-service-offer.service";
import type { SvoPersistedFile, SvoServiceOffer } from "@service-offer/shared/types/svo-api.types";
import { svoQueryKeys } from "./svo-query-keys";
import { readFileAsPersisted, newSvoFileId } from "@service-offer/shared/lib/svo-file-encode";
import { isAllowedAgreementMime } from "@service-offer/shared/lib/svo-file-encode";

export function useSvoServiceOffers() {
  return useQuery({
    queryKey: svoQueryKeys.list(),
    queryFn: () => svoServiceOfferService.list(),
  });
}

export function useSvoServiceOffer(id: string | undefined) {
  return useQuery({
    queryKey: svoQueryKeys.detail(id ?? ""),
    queryFn: () => svoServiceOfferService.getById(id!),
    enabled: Boolean(id),
  });
}

export function useSvoCreateServiceOffer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      values: Omit<SvoServiceOffer, "id" | "createdAt" | "updatedAt" | "agreementTemplate" | "linkedDocuments">;
      agreement: File;
      linked: File[];
    }) => {
      if (!isAllowedAgreementMime(args.agreement.type, args.agreement.name)) {
        throw new Error("Service agreement must be a PDF or DOCX file.");
      }
      for (const f of args.linked) {
        if (!isAllowedAgreementMime(f.type, f.name)) {
          throw new Error(`Linked file “${f.name}” must be a PDF or DOCX.`);
        }
      }
      const { agreementTemplate, linkedDocuments } = await svoBuildPersistedFiles({
        agreement: args.agreement,
        linked: args.linked,
      });
      return svoServiceOfferService.create({
        ...args.values,
        agreementTemplate,
        linkedDocuments,
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: svoQueryKeys.list() });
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
      values: Partial<Omit<SvoServiceOffer, "id" | "createdAt" | "updatedAt" | "agreementTemplate" | "linkedDocuments">>;
      agreementFile: File | null;
      /** Full list of existing linked docs to keep (after user removals). */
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

      let agreementTemplate = existing.agreementTemplate;
      if (args.agreementFile) {
        if (!isAllowedAgreementMime(args.agreementFile.type, args.agreementFile.name)) {
          throw new Error("Service agreement must be a PDF or DOCX file.");
        }
        agreementTemplate = await readFileAsPersisted(args.agreementFile, newSvoFileId());
      }

      const keptLinked = (existing.linkedDocuments ?? []).filter((d) => args.keepLinkedIds.includes(d.id));
      const newLinked: SvoPersistedFile[] = [];
      for (const f of args.newLinkedFiles) {
        newLinked.push(await readFileAsPersisted(f, newSvoFileId()));
      }

      return svoServiceOfferService.update(args.id, {
        ...args.values,
        agreementTemplate,
        linkedDocuments: [...keptLinked, ...newLinked],
      });
    },
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: svoQueryKeys.list() });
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
