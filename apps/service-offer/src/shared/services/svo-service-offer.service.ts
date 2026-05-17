import {
  lilyUploadToImageApi,
  svoCreateJson,
  svoDelete,
  svoGetById,
  svoPageable,
  svoUpdateMultipart,
  type LilySvoListPageableBody,
  type LilySvoPageMeta,
  type LilySvoServiceOfferDetail,
  type LilySvoServiceOfferListItem,
} from "@service-offer/shared/api/svo-lily-api";
import type { SvoServiceOffer } from "@service-offer/shared/types/svo-api.types";
import { toSvoCreateByUrlBody, buildSvoUpdateFormData, type SvoFormScalarPayload } from "./svo-service-offer-payload";

function mapListItemToOffer(row: LilySvoServiceOfferListItem): SvoServiceOffer {
  return {
    id: String(row.id),
    serviceName: row.serviceName,
    serviceCode: row.serviceCode,
    standardPriceThb: Number(row.standardPriceThb),
    billingCycle: row.billingCycle,
    paymentStructure: row.paymentStructure,
    customSplitNotes: "",
    unitOfMeasurement: row.unitOfMeasurement,
    description: row.description,
    agreementTemplate: null,
    linkedDocuments: [],
    minimumContractPeriod: "",
    internalNotes: "",
    status: row.status,
    createdAt: row.updatedAt,
    updatedAt: row.updatedAt,
    defaultPaymentTerms: [],
    charges: [],
  };
}

function mapDetailToOffer(d: LilySvoServiceOfferDetail): SvoServiceOffer {
  const sid = d.id;
  const ag = d.agreement;
  const agreementTemplate =
    ag == null
      ? null
      : (() => {
          const hasUrl = Boolean(ag.fileUrl?.trim());
          const hasBlob = (ag.size ?? 0) > 0;
          const hasName = Boolean(ag.fileName?.trim());
          if (!hasUrl && !hasBlob && !hasName) {
            return null;
          }
          return {
            id: `agreement-${sid}`,
            name: ag.fileName?.trim() || "Agreement",
            mimeType: ag.mimeType,
            size: ag.size,
            fileUrl: ag.fileUrl?.trim() || undefined,
            apiDownload: hasUrl ? undefined : { serviceOfferId: sid },
          };
        })();
  return {
    id: String(sid),
    serviceName: d.serviceName,
    serviceCode: d.serviceCode,
    standardPriceThb: Number(d.standardPriceThb),
    billingCycle: d.billingCycle,
    paymentStructure: d.paymentStructure,
    customSplitNotes: d.customSplitNotes ?? "",
    unitOfMeasurement: d.unitOfMeasurement,
    description: d.description,
    minimumContractPeriod: d.minimumContractPeriod ?? "",
    internalNotes: d.internalNotes ?? "",
    status: d.status,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    agreementTemplate,
    linkedDocuments: d.linkedDocuments.map((ld) => ({
      id: String(ld.id),
      name: ld.fileName,
      mimeType: ld.mimeType,
      size: ld.size,
      fileUrl: ld.fileUrl?.trim() || undefined,
      apiDownload: ld.fileUrl?.trim() ? undefined : { serviceOfferId: sid, linkedId: ld.id },
    })),
    defaultPaymentTerms: (d.defaultPaymentTerms ?? []).map((t) => ({
      id: t.id,
      deliverables: String(t.deliverables ?? ""),
      paymentPercent: Number(t.paymentPercent),
    })),
    charges: (d.charges ?? []).map((c) => ({
      id: c.id,
      chargeName: String(c.chargeName ?? ""),
      chargeType: c.chargeType,
      amount: Number(c.amount),
      pricingType: c.pricingType,
      paymentTiming: c.paymentTiming ?? "ON_INVOICE",
      paymentTimingNote: c.paymentTimingNote?.trim() ?? "",
      taxable: Boolean(c.taxable),
      optional: Boolean(c.optional),
    })),
  };
}

export const svoServiceOfferService = {
  list: async (): Promise<SvoServiceOffer[]> => {
    const { items } = await svoPageable({
      pageNumber: 1,
      pageSize: 500,
      sortBy: "updatedAt",
      sortOrder: "DESC",
    });
    return items.map(mapListItemToOffer);
  },

  listPage: async (
    body: LilySvoListPageableBody,
  ): Promise<{ items: SvoServiceOffer[]; meta: LilySvoPageMeta | null }> => {
    const out = await svoPageable({
      pageNumber: body.pageNumber ?? 1,
      pageSize: body.pageSize ?? 10,
      sortBy: body.sortBy ?? "updatedAt",
      sortOrder: body.sortOrder ?? "DESC",
      filter: body.filter,
    });
    return { items: out.items.map(mapListItemToOffer), meta: out.meta };
  },

  getById: async (id: string): Promise<SvoServiceOffer | null> => {
    const n = Number(id);
    if (!Number.isFinite(n) || n < 1) {
      return null;
    }
    try {
      const d = await svoGetById(n);
      return mapDetailToOffer(d);
    } catch {
      return null;
    }
  },

  create: async (
    input: SvoFormScalarPayload & { agreement: File | null; linked: File[] },
  ): Promise<SvoServiceOffer> => {
    let agreementUrl: string | null = null;
    if (input.agreement) {
      agreementUrl = await lilyUploadToImageApi(input.agreement, "svo/service-offers");
    }
    const linkedUrls: string[] = [];
    for (const f of input.linked) {
      linkedUrls.push(await lilyUploadToImageApi(f, "svo/service-offers/linked"));
    }
    const body = toSvoCreateByUrlBody(input, agreementUrl, linkedUrls);
    const d = await svoCreateJson(body);
    return mapDetailToOffer(d);
  },

  update: async (args: {
    id: string;
    values: SvoFormScalarPayload;
    agreementFile: File | null;
    keepLinkedIds: string[];
    newLinkedFiles: File[];
    existing: SvoServiceOffer;
  }): Promise<SvoServiceOffer> => {
    const n = Number(args.id);
    if (!Number.isFinite(n) || n < 1) {
      throw new Error("Invalid id");
    }
    const form = buildSvoUpdateFormData(
      args.values,
      args.agreementFile,
      args.keepLinkedIds,
      args.newLinkedFiles,
      args.existing.linkedDocuments,
    );
    const d = await svoUpdateMultipart(n, form);
    return mapDetailToOffer(d);
  },

  remove: async (id: string): Promise<void> => {
    const n = Number(id);
    if (!Number.isFinite(n) || n < 1) {
      throw new Error("Invalid id");
    }
    await svoDelete(n);
  },
};

export type { SvoFormScalarPayload };
