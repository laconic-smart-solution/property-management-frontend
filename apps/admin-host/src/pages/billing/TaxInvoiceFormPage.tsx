import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { saveTaxInvoiceDraft, submitTaxInvoice } from "./tax-invoice-draft-api";
import { getSessionUserNumericId } from "@/shared/auth/session-user-id";
import { usePermissionAuthorization } from "@repo/admin-access";
import { BILLING_PERM } from "./billing-permission-codes";
import {
  buildGenerateReceiptPayload,
  getNextReceiptNumber,
  getReceiptById,
  mapReceiptDetailToTaxInvoiceDetail,
  postGenerateReceipt,
  putUpdateReceipt,
  receiptDetailNumericId,
  type ReceiptDetail,
} from "@/shared/api/lily-receipt-api";
import { suggestReceiptNumber } from "./tax-invoice-number";
import { RECEIPT_VARIANTS, type ReceiptVariantId } from "./receipt-variant";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
  FormControl,
  FormDmyDateInput,
  FormField,
  FormImageInput,
  FormItem,
  FormLabel,
  FormMessage,
  FormMoneyInput,
  FormTextInput,
  FormTextarea,
  FormThaiTaxIdInput,
  FormSelect,
  showToast,
  Skeleton,
  useFieldArray,
  useForm,
  useWatch,
  zodResolver,
  type Resolver,
  ScrollArea,
} from "@repo/ui";
import {
  Building2,
  Calculator,
  FileText,
  ListOrdered,
  PenLine,
  Printer,
  UserRound,
} from "lucide-react";
import { readOrganizationIdFromCookie } from "@repo/auth-shared";
import { InvoiceRoleSignControl } from "@/features/billing/InvoiceRoleSignControl";
import { LilyUserCombobox } from "@/features/billing/LilyUserCombobox";
import { InvoiceUnitFormSelect } from "@/features/billing/InvoiceUnitFormSelect";
import { InvoicePrefixSelect } from "@/features/billing/InvoicePrefixSelect";
import { InvoicePrefixManagerDialog } from "./InvoicePrefixManagerDialog";
import { PageHeader } from "@/components/shell/PageHeader";
import { lilyUserLegalName } from "@/shared/lib/lily-user-display";
import {
  InvoicePreview,
  printInvoiceDocument,
  type TaxInvoicePreviewNavTarget,
} from "@/features/billing/component/Invoice";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  getTaxInvoiceById,
  getTaxInvoiceTransactions,
  type InvcTrxDto,
  type TaxInvoiceDetail,
} from "@/shared/api/lily-tax-invoice-api";
import { getLilyUserProfileByUserId } from "@/shared/api/lily-users-api";
import {
  normalizeLilyImageFileUrl,
  uploadLilyImageFile,
} from "@/shared/api/lily-image-client";
import { organizationService } from "@/shared/services/organization.service";
import type { OrganizationDto } from "@/shared/types/organization.types";
import { getTaxInvoiceFormDefaults } from "./tax-invoice-form.defaults";
import {
  taxInvoiceFormSchema,
  type TaxInvoiceFormValues,
} from "./tax-invoice-form.schema";
import { mapTaxInvoiceDetailToFormValues } from "./tax-invoice-detail-mapper";
import {
  applyBookingCustomerAddressFallback,
  fetchTaxInvoicePrefill,
  fetchTaxInvoicePrefillFromContract,
  mergeTaxInvoicePrefill,
  type TaxInvoicePrefillPayload,
} from "./tax-invoice-prefill";
import { mergeOrganizationSellerProfile } from "./tax-invoice-org-seller";
import {
  computeTaxInvoiceTotals,
  lineAmount,
  roundMoney,
} from "./tax-invoice-form.totals";
import {
  formatTaxInvoiceEntitySummary,
  isTaxInvoiceEditableStatus,
  parseTaxInvoiceSourceFromSearchParams,
  TAX_INVOICE_ENTITY_TYPE_LABEL,
} from "./tax-invoice-entity";
import {
  applyInvoiceSignatureDefaults,
  isReceiptDocumentTitle,
  type TaxInvoiceDocumentKind,
} from "./tax-invoice-document-kind";
import {
  accordionKeyForTaxInvoiceFieldPath,
  formatTaxInvoiceValidationIssues,
  getFirstTaxInvoiceErrorPath,
} from "./tax-invoice-form.validation-feedback";
import { LilyAuthenticatedFileImage } from "./LilyAuthenticatedFileImage";
import { InvoiceIssueRequirementsDialog } from "./InvoiceIssueRequirementsDialog";
import { getInvoiceIssueRequirementGaps } from "./invoice-issue-requirements";
import { TaxInvoiceValidationIssuesDialog } from "./TaxInvoiceValidationIssuesDialog";

/** Lily file URLs need authenticated blob load (same as unit gallery), not raw {@code img src}. */
function taxInvoiceBrandingRemotePreview(url: string) {
  return (
    <LilyAuthenticatedFileImage
      source={url}
      alt=""
      className="w-full"
      imgClassName="mx-auto max-h-40 w-auto max-w-full rounded-md object-contain"
      minHeightClass="min-h-[80px]"
    />
  );
}

function formatThb(n: number): string {
  return new Intl.NumberFormat("en-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

function toDmyString(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
    return trimmed;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (match) {
    const [, y, m, d] = match;
    return `${d}/${m}/${y}`;
  }
  return null;
}

export type TaxInvoiceFormPageProps = {
  /** `invoice` = ORIGINAL INVOICE & RECEIPT; `receipt` = ORIGINAL TAX INVOICE & RECEIPT (+ Received by). */
  documentKind?: TaxInvoiceDocumentKind;
  /** Which receipt a `receipt` document is saved as. */
  receiptVariant?: ReceiptVariantId;
};

export function TaxReceiptFormPage() {
  return <TaxInvoiceFormPage documentKind="receipt" />;
}

export function CustomerReceiptFormPage() {
  return (
    <TaxInvoiceFormPage documentKind="receipt" receiptVariant="customer" />
  );
}

export function TaxInvoiceFormPage({
  documentKind: documentKindProp = "invoice",
  receiptVariant: receiptVariantId = "tax",
}: TaxInvoiceFormPageProps = {}) {
  const receiptVariant = RECEIPT_VARIANTS[receiptVariantId];
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { hasPermission, hasAssignedPermission } = usePermissionAuthorization();
  const canUpdateReceipt = hasPermission(BILLING_PERM.updateReceipt);
  const canSignApprovedBy = hasAssignedPermission(BILLING_PERM.signApprovedBy);
  const canForceIssueInvoice = hasAssignedPermission(
    BILLING_PERM.forceIssueInvoice,
  );
  const canForceIssueReceipt = hasAssignedPermission(
    BILLING_PERM.forceIssueReceipt,
  );
  const [prefillPayload, setPrefillPayload] =
    useState<TaxInvoicePrefillPayload | null>(null);
  const [savedDraftId, setSavedDraftId] = useState<number | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewValues, setPreviewValues] =
    useState<TaxInvoiceFormValues | null>(null);
  /** Draft id returned from the save that immediately preceded opening the preview (used for submit). */
  const [issueDraftId, setIssueDraftId] = useState<number | null>(null);
  const [issuing, setIssuing] = useState(false);
  const [editDetail, setEditDetail] = useState<TaxInvoiceDetail | null>(null);
  const [editLoadError, setEditLoadError] = useState<string | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  /** Source tax invoice when generating a receipt snapshot (`?fromInvoiceId=`). */
  const [fromInvoiceDetail, setFromInvoiceDetail] =
    useState<TaxInvoiceDetail | null>(null);
  const [fromInvoiceTransactions, setFromInvoiceTransactions] = useState<
    InvcTrxDto[]
  >([]);
  const [fromInvoiceTrxPaymentDate, setFromInvoiceTrxPaymentDate] =
    useState<string | null>(null);
  const [fromInvoiceLoadError, setFromInvoiceLoadError] = useState<string | null>(
    null,
  );
  const [fromInvoiceLoading, setFromInvoiceLoading] = useState(false);
  /** Existing receipt snapshot when editing (`?receiptId=`). */
  const [editReceiptDetail, setEditReceiptDetail] =
    useState<ReceiptDetail | null>(null);
  const [editReceiptLoadError, setEditReceiptLoadError] = useState<string | null>(
    null,
  );
  /** Next number from the server; kept in state so a later form reset does not lose it. */
  const [nextReceiptNumber, setNextReceiptNumber] = useState("");
  const [prefixManagerOpen, setPrefixManagerOpen] = useState(false);
  const [editReceiptLoading, setEditReceiptLoading] = useState(false);
  const [orgSellerProfile, setOrgSellerProfile] = useState<OrganizationDto | null>(
    null,
  );

  const organizationId = useMemo(() => {
    const raw = readOrganizationIdFromCookie();
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) && n > 0 ? n : null;
  }, []);

  const [accordionOpen, setAccordionOpen] = useState<string[]>(() => [
    "seller",
    "customer",
    "document",
    "lines",
    "totals",
    "remarks",
    "signatures",
    "template",
  ]);
  const [validationIssueDialogOpen, setValidationIssueDialogOpen] =
    useState(false);
  const [validationIssueLines, setValidationIssueLines] = useState<string[]>(
    [],
  );
  const [issueRequirementsDialogOpen, setIssueRequirementsDialogOpen] =
    useState(false);
  const [issueRequirementLines, setIssueRequirementLines] = useState<string[]>(
    [],
  );
  const [forceCandidateValues, setForceCandidateValues] =
    useState<TaxInvoiceFormValues | null>(null);
  const [previewForceIssue, setPreviewForceIssue] = useState(false);

  const draftIdFromUrl = useMemo(() => {
    const raw = searchParams.get("draftId")?.trim();
    if (!raw || !/^\d+$/.test(raw)) {
      return null;
    }
    const n = Number(raw);
    return n > 0 ? n : null;
  }, [searchParams]);

  const fromInvoiceId = useMemo(() => {
    const raw = searchParams.get("fromInvoiceId")?.trim();
    if (!raw || !/^\d+$/.test(raw)) {
      return null;
    }
    const n = Number(raw);
    return n > 0 ? n : null;
  }, [searchParams]);

  const fromTrxId = useMemo(() => {
    const raw = searchParams.get("fromTrxId")?.trim();
    if (!raw || !/^\d+$/.test(raw)) {
      return null;
    }
    const n = Number(raw);
    return n > 0 ? n : null;
  }, [searchParams]);

  const receiptIdFromUrl = useMemo(() => {
    const raw = searchParams.get("receiptId")?.trim();
    if (!raw || !/^\d+$/.test(raw)) {
      return null;
    }
    const n = Number(raw);
    return n > 0 ? n : null;
  }, [searchParams]);

  /** Prefill + save as receipt snapshot (create from invoice or edit existing). */
  const isEditingReceiptSnapshot =
    receiptIdFromUrl != null && documentKindProp === "receipt";
  const isReceiptFromInvoice =
    !isEditingReceiptSnapshot &&
    fromInvoiceId != null &&
    documentKindProp === "receipt";
  const isReceiptSnapshotFlow =
    isReceiptFromInvoice || isEditingReceiptSnapshot;

  useEffect(() => {
    if (draftIdFromUrl != null) {
      setSavedDraftId(draftIdFromUrl);
    }
  }, [draftIdFromUrl]);

  useEffect(() => {
    if (!isEditingReceiptSnapshot || receiptIdFromUrl == null) {
      setEditReceiptDetail(null);
      setEditReceiptLoadError(null);
      setEditReceiptLoading(false);
      return;
    }
    let cancelled = false;
    setEditReceiptLoading(true);
    setEditReceiptLoadError(null);
    setEditReceiptDetail(null);
    void (async () => {
      try {
        const r = await getReceiptById(
          receiptIdFromUrl,
          receiptVariant.apiPath,
        );
        if (!cancelled) setEditReceiptDetail(r);
      } catch (e: unknown) {
        if (!cancelled) {
          setEditReceiptLoadError(
            axiosErrorMessage(e, "Failed to load receipt"),
          );
          setEditReceiptDetail(null);
        }
      } finally {
        if (!cancelled) setEditReceiptLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEditingReceiptSnapshot, receiptIdFromUrl, receiptVariant]);

  useEffect(() => {
    if (fromInvoiceId == null || documentKindProp !== "receipt" || isEditingReceiptSnapshot) {
      setFromInvoiceDetail(null);
      setFromInvoiceTransactions([]);
      setFromInvoiceTrxPaymentDate(null);
      setFromInvoiceLoadError(null);
      setFromInvoiceLoading(false);
      return;
    }
    let cancelled = false;
    setFromInvoiceLoading(true);
    setFromInvoiceLoadError(null);
    setFromInvoiceDetail(null);
    setFromInvoiceTransactions([]);
    setFromInvoiceTrxPaymentDate(null);
    void (async () => {
      try {
        const [d, trxs] = await Promise.all([
          getTaxInvoiceById(fromInvoiceId),
          getTaxInvoiceTransactions(fromInvoiceId).catch(() => [] as InvcTrxDto[]),
        ]);
        if (cancelled) return;
        setFromInvoiceDetail(d);
        setFromInvoiceTransactions(trxs || []);
        const matchingTrx = fromTrxId
          ? (trxs || []).find((t) => t.id === fromTrxId)
          : null;
        if (matchingTrx?.paymentDate) {
          setFromInvoiceTrxPaymentDate(matchingTrx.paymentDate);
        } else if (trxs && trxs.length > 0 && trxs[0]?.paymentDate) {
          setFromInvoiceTrxPaymentDate(trxs[0].paymentDate);
        }
      } catch (e: unknown) {
        if (!cancelled) {
          setFromInvoiceLoadError(
            axiosErrorMessage(e, "Failed to load source tax invoice"),
          );
          setFromInvoiceDetail(null);
          setFromInvoiceTransactions([]);
          setFromInvoiceTrxPaymentDate(null);
        }
      } finally {
        if (!cancelled) setFromInvoiceLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fromInvoiceId, fromTrxId, documentKindProp, isEditingReceiptSnapshot]);

  useEffect(() => {
    if (draftIdFromUrl == null || isReceiptSnapshotFlow) {
      if (!isReceiptSnapshotFlow) {
        setEditDetail(null);
        setEditLoadError(null);
        setEditLoading(false);
      }
      return;
    }
    let cancelled = false;
    setEditLoading(true);
    setEditLoadError(null);
    setEditDetail(null);
    void (async () => {
      try {
        const d = await getTaxInvoiceById(draftIdFromUrl);
        if (cancelled) return;
        if (!isTaxInvoiceEditableStatus(d.status)) {
          setEditLoadError(
            `This invoice cannot be edited here (status: ${d.status ?? "unknown"}). Only draft, pending, or issued invoices can be opened in the editor.`,
          );
          setEditDetail(null);
        } else {
          setEditDetail(d);
        }
      } catch (e: unknown) {
        if (!cancelled) {
          setEditLoadError(axiosErrorMessage(e, "Failed to load tax invoice"));
          setEditDetail(null);
        }
      } finally {
        if (!cancelled) setEditLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [draftIdFromUrl, isReceiptSnapshotFlow]);

  useEffect(() => {
    const fromReceipt =
      editReceiptDetail?.organizationId != null &&
      editReceiptDetail.organizationId > 0
        ? editReceiptDetail.organizationId
        : null;
    const fromInvoice =
      fromInvoiceDetail?.organizationId != null &&
      fromInvoiceDetail.organizationId > 0
        ? fromInvoiceDetail.organizationId
        : editDetail?.organizationId != null && editDetail.organizationId > 0
          ? editDetail.organizationId
          : null;
    const raw = readOrganizationIdFromCookie();
    const fromCookie = raw ? Number(raw) : NaN;
    const id =
      fromReceipt ??
      fromInvoice ??
      (Number.isFinite(fromCookie) && fromCookie > 0 ? fromCookie : null);
    if (id == null) {
      setOrgSellerProfile(null);
      return;
    }
    let cancelled = false;
    void organizationService
      .getById(id)
      .then((o) => {
        if (!cancelled) setOrgSellerProfile(o);
      })
      .catch(() => {
        if (!cancelled) setOrgSellerProfile(null);
      });
    return () => {
      cancelled = true;
    };
  }, [
    editDetail?.organizationId,
    fromInvoiceDetail?.organizationId,
    editReceiptDetail?.organizationId,
  ]);

  const resolvedSource = useMemo(
    () => parseTaxInvoiceSourceFromSearchParams(searchParams),
    [searchParams],
  );

  const contractPrefillId = useMemo(() => {
    const raw = searchParams.get("contractId")?.trim();
    if (raw && /^\d+$/.test(raw)) {
      const n = Number(raw);
      if (n > 0) return n;
    }
    if (
      (resolvedSource?.entityType === "SERVICE_CONTRACT" ||
        resolvedSource?.entityType === "RENTAL_CONTRACT") &&
      resolvedSource.entityId > 0
    ) {
      return resolvedSource.entityId;
    }
    return null;
  }, [searchParams, resolvedSource]);

  const contractPrefillEntityType = useMemo((): "SERVICE_CONTRACT" | "RENTAL_CONTRACT" => {
    const fromUrl = searchParams.get("entityType")?.trim();
    if (fromUrl === "RENTAL_CONTRACT") return "RENTAL_CONTRACT";
    if (resolvedSource?.entityType === "RENTAL_CONTRACT") return "RENTAL_CONTRACT";
    return "SERVICE_CONTRACT";
  }, [searchParams, resolvedSource]);

  useEffect(() => {
    if (draftIdFromUrl != null || isReceiptSnapshotFlow) {
      setPrefillPayload(null);
      return;
    }
    if (contractPrefillId != null) {
      let cancelled = false;
      void (async () => {
        try {
          const data = await fetchTaxInvoicePrefillFromContract({
            contractId: contractPrefillId,
            entityType: contractPrefillEntityType,
          });
          if (!cancelled) setPrefillPayload(data);
        } catch (e) {
          if (!cancelled) {
            setPrefillPayload(null);
            showToast.error({
              title: "Prefill failed",
              description:
                e instanceof Error
                  ? e.message
                  : "Could not load contract prefill from Lily.",
            });
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }
    if (resolvedSource?.entityType !== "CUSTOMER_BOOKING") {
      setPrefillPayload(null);
      return;
    }
    const bookingId = resolvedSource.entityId;
    const bookingReference =
      searchParams.get("bookingReference")?.trim() ?? undefined;
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchTaxInvoicePrefill({
          bookingId,
          bookingReference,
        });
        if (!cancelled) setPrefillPayload(data);
      } catch (e) {
        if (!cancelled) {
          setPrefillPayload(null);
          showToast.error({
            title: "Prefill failed",
            description:
              e instanceof Error
                ? e.message
                : "Could not load booking from Lily.",
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [draftIdFromUrl, isReceiptSnapshotFlow, resolvedSource, searchParams, contractPrefillId, contractPrefillEntityType]);

  const entityContextKey = useMemo(
    () =>
      editReceiptDetail != null
        ? `editReceipt:${receiptDetailNumericId(editReceiptDetail) ?? receiptIdFromUrl}|${editReceiptDetail.templateRevision ?? ""}`
        : fromInvoiceDetail != null
          ? `fromInvoice:${fromInvoiceDetail.id}|${fromInvoiceDetail.templateRevision ?? ""}`
          : editDetail != null
            ? `edit:${editDetail.id}|${editDetail.templateRevision ?? ""}|${editDetail.status ?? ""}`
            : resolvedSource
              ? `${resolvedSource.entityType}:${resolvedSource.entityId}|${searchParams.get("bookingReference")?.trim() ?? ""}|sc:${contractPrefillId ?? ""}`
              : `manual|${searchParams.get("bookingReference")?.trim() ?? ""}`,
    [
      editReceiptDetail,
      receiptIdFromUrl,
      fromInvoiceDetail,
      editDetail,
      resolvedSource,
      searchParams,
      contractPrefillId,
    ],
  );

  const resolvedDocumentKind = useMemo((): TaxInvoiceDocumentKind => {
    if (isReceiptSnapshotFlow) return "receipt";
    if (editDetail != null) {
      return isReceiptDocumentTitle(editDetail.document?.documentTitleEn)
        ? "receipt"
        : "invoice";
    }
    return documentKindProp;
  }, [isReceiptSnapshotFlow, editDetail, documentKindProp]);

  const defaultValues = useMemo(() => {
    if (editReceiptDetail != null) {
      const mapped = mapTaxInvoiceDetailToFormValues(
        mapReceiptDetailToTaxInvoiceDetail(editReceiptDetail),
      );
      const titles = receiptVariant.titles;
      const withTitles = {
        ...mapped,
        document: {
          ...mapped.document,
          documentTitleTh: titles.documentTitleTh,
          documentTitleEn: titles.documentTitleEn,
          documentLabel: mapped.document.documentLabel?.trim() || "",
        },
      };
      const withSig = applyInvoiceSignatureDefaults(withTitles, "receipt");
      return orgSellerProfile
        ? mergeOrganizationSellerProfile(withSig, orgSellerProfile)
        : withSig;
    }
    if (fromInvoiceDetail != null) {
      const mapped = mapTaxInvoiceDetailToFormValues(fromInvoiceDetail);
      const titles = receiptVariant.titles;

      const matchingTrx = fromTrxId
        ? fromInvoiceTransactions.find((t) => t.id === fromTrxId)
        : fromInvoiceTransactions.length === 1
          ? fromInvoiceTransactions[0]
          : null;

      const targetPaymentDate =
        toDmyString(matchingTrx?.paymentDate) ||
        toDmyString(fromInvoiceDetail.paymentDateDmy) ||
        toDmyString(fromInvoiceDetail.paymentDate) ||
        toDmyString(fromInvoiceTrxPaymentDate);
      const resolvedDate = targetPaymentDate || mapped.document.documentDate;

      let subtotal = mapped.subtotal;
      let vatAmount = mapped.vatAmount;
      let grandTotal = mapped.grandTotal;
      let beforeVat = mapped.beforeVat;
      let items = mapped.items;

      if (matchingTrx && Number(matchingTrx.amount) > 0) {
        const trxAmount = Number(matchingTrx.amount);
        grandTotal = trxAmount;
        const vatPercent = Number(mapped.vatPercent) || 0;
        const isVatActive = mapped.vatEnabled === "yes" && vatPercent > 0;

        if (isVatActive) {
          subtotal = Math.round((trxAmount / (1 + vatPercent / 100)) * 100) / 100;
          vatAmount = Math.round((trxAmount - subtotal) * 100) / 100;
          beforeVat = subtotal;
        } else {
          subtotal = trxAmount;
          vatAmount = 0;
          beforeVat = trxAmount;
        }

        if (items.length === 1) {
          items = [
            {
              ...items[0],
              quantity: 1,
              unitPrice: subtotal,
              amount: subtotal,
            },
          ];
        } else if (items.length > 1 && mapped.subtotal > 0) {
          const ratio = subtotal / mapped.subtotal;
          let runningTotal = 0;
          items = items.map((it, idx) => {
            if (idx === items.length - 1) {
              const lastAmt = Math.round((subtotal - runningTotal) * 100) / 100;
              return {
                ...it,
                unitPrice: Math.round((lastAmt / (it.quantity || 1)) * 100) / 100,
                amount: lastAmt,
              };
            }
            const itemAmt = Math.round(it.amount * ratio * 100) / 100;
            runningTotal += itemAmt;
            return {
              ...it,
              unitPrice: Math.round((itemAmt / (it.quantity || 1)) * 100) / 100,
              amount: itemAmt,
            };
          });
        }
      }

      const withTitles = {
        ...mapped,
        subtotal,
        vatAmount,
        grandTotal,
        beforeVat,
        discount: 0,
        discountKind: "fixed" as const,
        discountPercentage: 0,
        discountEnabled: "no" as const,
        document: {
          ...mapped.document,
          documentTitleTh: titles.documentTitleTh,
          documentTitleEn: titles.documentTitleEn,
          documentDate: resolvedDate,
          dueDate: "",
          taxInvoiceNumber:
            nextReceiptNumber ||
            `${receiptVariant.numberPrefix}${suggestReceiptNumber({
              documentDateDmy: resolvedDate,
            })}`,
          documentLabel: mapped.document.documentLabel?.trim() || "",
        },
        items: items.map((it, idx, arr) => ({
          ...it,
          referenceInvoice:
            idx === arr.length - 1
              ? fromInvoiceDetail.document?.taxInvoiceNumber?.trim() ||
                (fromInvoiceDetail.id ? `Invoice #${fromInvoiceDetail.id}` : "") ||
                it.referenceInvoice?.trim() ||
                ""
              : "",
        })),
        signatures: {
          ...mapped.signatures,
          receivedByDate: resolvedDate,
          accountantDate: resolvedDate,
          approvedByDate: resolvedDate,
        },
      };
      const withSig = applyInvoiceSignatureDefaults(withTitles, "receipt");
      return orgSellerProfile
        ? mergeOrganizationSellerProfile(withSig, orgSellerProfile)
        : withSig;
    }
    if (editDetail != null) {
      const mapped = mapTaxInvoiceDetailToFormValues(editDetail);
      return orgSellerProfile
        ? mergeOrganizationSellerProfile(mapped, orgSellerProfile)
        : mapped;
    }
    const base = getTaxInvoiceFormDefaults({
      linkedBookingReference: searchParams.get("bookingReference"),
      linkedBookingId:
        resolvedSource?.entityType === "CUSTOMER_BOOKING"
          ? String(resolvedSource.entityId)
          : searchParams.get("bookingId"),
      entityType: resolvedSource?.entityType,
      entityId: resolvedSource?.entityId,
      documentKind: documentKindProp,
    });
    const merged = prefillPayload
      ? mergeTaxInvoicePrefill(base, prefillPayload)
      : base;
    const withBookingAddress = applyBookingCustomerAddressFallback(
      merged,
      resolvedSource?.entityType,
    );
    const withOrg = orgSellerProfile
      ? mergeOrganizationSellerProfile(withBookingAddress, orgSellerProfile)
      : withBookingAddress;
    return applyInvoiceSignatureDefaults(withOrg, documentKindProp);
  }, [
    editReceiptDetail,
    fromInvoiceDetail,
    fromInvoiceTrxPaymentDate,
    nextReceiptNumber,
    receiptVariant,
    editDetail,
    entityContextKey,
    prefillPayload,
    orgSellerProfile,
    resolvedSource,
    searchParams,
    documentKindProp,
  ]);

  const form = useForm<TaxInvoiceFormValues>({
    defaultValues,
    resolver: zodResolver(
      taxInvoiceFormSchema,
    ) as unknown as Resolver<TaxInvoiceFormValues>,
    mode: "onBlur",
  });

  const { control, setValue, getValues, handleSubmit, reset, formState, setFocus } =
    form;
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  const formSnapshot = useWatch({ control }) as TaxInvoiceFormValues;

  const entityTypeWatch = useWatch({ control, name: "entityType" });
  const entityIdWatch = useWatch({ control, name: "entityId" });
  const itemsWatch = useWatch({ control, name: "items" });
  const discountWatch = useWatch({ control, name: "discount" });
  const discountKindWatch = useWatch({ control, name: "discountKind" });
  const discountEnabledWatch = useWatch({ control, name: "discountEnabled" });
  const discountPercentageWatch = useWatch({
    control,
    name: "discountPercentage",
  });
  const vatEnabledWatch = useWatch({ control, name: "vatEnabled" });
  const vatWatch = useWatch({ control, name: "vatPercent" });
  const sellerLogoFile = useWatch({ control, name: "seller.logoFile" });
  const sellerStampFile = useWatch({ control, name: "seller.stampFile" });
  const sellerLogoUrl = useWatch({ control, name: "seller.logoUrl" });
  const sellerStampImageUrl = useWatch({
    control,
    name: "seller.stampImageUrl",
  });
  const accountantSignUrl = useWatch({
    control,
    name: "signatures.accountantSignatureImageUrl",
  }) ?? "";
  const approvedBySignUrl = useWatch({
    control,
    name: "signatures.approvedBySignatureImageUrl",
  }) ?? "";
  const subtotalW = useWatch({ control, name: "subtotal" });
  const beforeVatW = useWatch({ control, name: "beforeVat" });
  const vatAmountW = useWatch({ control, name: "vatAmount" });
  const grandTotalW = useWatch({ control, name: "grandTotal" });
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingStamp, setUploadingStamp] = useState(false);

  const documentDateWatch = useWatch({ control, name: "document.documentDate" });
  const prevDocDateRef = useRef(defaultValues.document.documentDate);

  useEffect(() => {
    reset(defaultValues, { keepDirtyValues: true, keepErrors: false });
    prevDocDateRef.current = defaultValues.document.documentDate;
  }, [defaultValues, reset]);

  useEffect(() => {
    if (editReceiptDetail != null || editDetail != null) {
      return;
    }
    let cancelled = false;
    void getNextReceiptNumber(receiptVariant.apiPath)
      .then((num) => {
        if (!cancelled && typeof num === "string" && num.trim()) {
          setNextReceiptNumber(num.trim());
          setValue("document.taxInvoiceNumber", num.trim(), { shouldDirty: false });
        }
      })
      .catch(() => {
        // keep fallback
      });
    return () => {
      cancelled = true;
    };
  }, [editReceiptDetail, editDetail, receiptVariant, setValue]);

  // Synchronize Accountant date, Approved by date, and Received by date with Document date
  useEffect(() => {
    if (
      documentDateWatch &&
      documentDateWatch !== prevDocDateRef.current
    ) {
      prevDocDateRef.current = documentDateWatch;
      setValue("signatures.accountantDate", documentDateWatch, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue("signatures.approvedByDate", documentDateWatch, {
        shouldDirty: true,
        shouldValidate: true,
      });
      if (resolvedDocumentKind === "receipt") {
        setValue("signatures.receivedByDate", documentDateWatch, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
    }
  }, [documentDateWatch, resolvedDocumentKind, setValue]);

  // When generating a receipt from an invoice, prefill Document date, Received by date, Accountant date, and Approved by date with TRX payment date
  useEffect(() => {
    if (isReceiptFromInvoice && fromInvoiceDetail != null) {
      const targetPaymentDate =
        toDmyString(fromInvoiceDetail.paymentDateDmy) ||
        toDmyString(fromInvoiceDetail.paymentDate) ||
        toDmyString(fromInvoiceTrxPaymentDate);
      if (targetPaymentDate) {
        setValue("document.documentDate", targetPaymentDate, {
          shouldDirty: false,
          shouldValidate: true,
        });
        setValue("signatures.receivedByDate", targetPaymentDate, {
          shouldDirty: false,
          shouldValidate: true,
        });
        setValue("signatures.accountantDate", targetPaymentDate, {
          shouldDirty: false,
          shouldValidate: true,
        });
        setValue("signatures.approvedByDate", targetPaymentDate, {
          shouldDirty: false,
          shouldValidate: true,
        });
        prevDocDateRef.current = targetPaymentDate;
      }
    }
  }, [
    isReceiptFromInvoice,
    fromInvoiceDetail,
    fromInvoiceTrxPaymentDate,
    setValue,
  ]);

  useEffect(() => {
    if (!(sellerLogoFile instanceof File)) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        setUploadingLogo(true);
        const fileUrl = await uploadLilyImageFile(
          sellerLogoFile,
          "tax-invoice-assets/logo",
        );
        if (cancelled) return;
        setValue("seller.logoUrl", normalizeLilyImageFileUrl(fileUrl), {
          shouldDirty: true,
          shouldValidate: false,
        });
        setValue("seller.logoFile", null, {
          shouldDirty: true,
          shouldValidate: false,
        });
        showToast.success({
          title: "Company logo uploaded",
        });
      } catch (e) {
        if (cancelled) return;
        showToast.error({
          title: "Could not upload logo",
          description: e instanceof Error ? e.message : "Unknown error",
        });
      } finally {
        if (!cancelled) setUploadingLogo(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sellerLogoFile, setValue]);

  useEffect(() => {
    if (!(sellerStampFile instanceof File)) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        setUploadingStamp(true);
        const fileUrl = await uploadLilyImageFile(
          sellerStampFile,
          "tax-invoice-assets/stamp",
        );
        if (cancelled) return;
        setValue("seller.stampImageUrl", normalizeLilyImageFileUrl(fileUrl), {
          shouldDirty: true,
          shouldValidate: false,
        });
        setValue("seller.stampFile", null, {
          shouldDirty: true,
          shouldValidate: false,
        });
        showToast.success({
          title: "Company stamp uploaded",
        });
      } catch (e) {
        if (cancelled) return;
        showToast.error({
          title: "Could not upload stamp",
          description: e instanceof Error ? e.message : "Unknown error",
        });
      } finally {
        if (!cancelled) setUploadingStamp(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sellerStampFile, setValue]);

  useEffect(() => {
    if (entityTypeWatch === "CUSTOMER_BOOKING") {
      const id = Number(entityIdWatch);
      if (!Number.isFinite(id) || id <= 0) {
        return;
      }
      const cur = getValues("document.linkedBookingId")?.trim() ?? "";
      if (cur !== String(id)) {
        setValue("document.linkedBookingId", String(id), {
          shouldValidate: false,
          shouldDirty: true,
        });
      }
      return;
    }
    if (entityTypeWatch === "SERVICE_CONTRACT" || entityTypeWatch === "RENTAL_CONTRACT") {
      return;
    }
    if (entityTypeWatch === "SERVICE_OFFER") {
      const ref = getValues("document.linkedBookingReference")?.trim() ?? "";
      const lid = getValues("document.linkedBookingId")?.trim() ?? "";
      if (ref !== "" || lid !== "") {
        setValue("document.linkedBookingReference", "", {
          shouldValidate: false,
          shouldDirty: true,
        });
        setValue("document.linkedBookingId", "", {
          shouldValidate: false,
          shouldDirty: true,
        });
      }
    }
  }, [entityTypeWatch, entityIdWatch, getValues, setValue]);

  // Keep line amounts, row numbers, and summary totals in sync (template auto-calculations).
  useEffect(() => {
    if (!Array.isArray(itemsWatch)) {
      return;
    }
    const discountKind = discountKindWatch === "percent" ? "percent" : "fixed";
    const vatPercent = Number(vatWatch);
    const safeVat = Number.isFinite(vatPercent) ? vatPercent : 0;

    itemsWatch.forEach((row, i) => {
      const q = Number(row?.quantity) || 0;
      const p = Number(row?.unitPrice) || 0;
      const amount = lineAmount(q, p);
      const no = i + 1;
      if (getValues(`items.${i}.amount`) !== amount) {
        setValue(`items.${i}.amount`, amount, {
          shouldDirty: true,
          shouldValidate: false,
        });
      }
      if (getValues(`items.${i}.no`) !== no) {
        setValue(`items.${i}.no`, no, {
          shouldDirty: true,
          shouldValidate: false,
        });
      }
    });

    const rowsForTotal = (itemsWatch as TaxInvoiceFormValues["items"]).map(
      (row, i) => ({
        ...row,
        no: i + 1,
        quantity: Number(row?.quantity) || 0,
        unitPrice: Number(row?.unitPrice) || 0,
        amount: lineAmount(
          Number(row?.quantity) || 0,
          Number(row?.unitPrice) || 0,
        ),
      }),
    );
    const totals = computeTaxInvoiceTotals({
      items: rowsForTotal,
      discount: Number(discountWatch) || 0,
      discountKind,
      discountPercentage: Number(discountPercentageWatch) || 0,
      discountEnabled: discountEnabledWatch === "yes" ? "yes" : "no",
      vatEnabled: vatEnabledWatch === "yes" ? "yes" : "no",
      vatPercent: safeVat,
    });
    if (discountEnabledWatch === "yes" && discountKind === "percent") {
      const synced = totals.discountAppliedThb;
      if (getValues("discount") !== synced) {
        setValue("discount", synced, {
          shouldValidate: false,
          shouldDirty: false,
        });
      }
    }
    (["subtotal", "beforeVat", "vatAmount", "grandTotal"] as const).forEach(
      (k) => {
        if (getValues(k) !== totals[k]) {
          setValue(k, totals[k], { shouldValidate: false, shouldDirty: true });
        }
      },
    );
  }, [
    discountEnabledWatch,
    discountKindWatch,
    discountPercentageWatch,
    discountWatch,
    getValues,
    itemsWatch,
    setValue,
    vatEnabledWatch,
    vatWatch,
  ]);

  const scrollToInvoiceField = useCallback(
    (target: TaxInvoicePreviewNavTarget) => {
      const accordionKey = target.kind === "line" ? "lines" : target.kind;
      setAccordionOpen((prev) =>
        prev.includes(accordionKey) ? prev : [...prev, accordionKey],
      );

      const id =
        target.kind === "line"
          ? `tax-inv-line-${target.index}`
          : `tax-inv-section-${target.kind}`;

      const runScroll = () => {
        const el = document.getElementById(id);
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
        requestAnimationFrame(() => {
          const fields = el?.querySelectorAll<HTMLElement>(
            'input:not([readonly]):not([disabled]):not([type="hidden"]), textarea:not([readonly]):not([disabled]), select:not([disabled])',
          );
          const pick = fields?.[0];
          if (pick) {
            pick.focus({ preventScroll: true });
            return;
          }
          el?.querySelector<HTMLElement>("button:not([disabled])")?.focus({
            preventScroll: true,
          });
        });
      };

      window.setTimeout(runScroll, 200);
    },
    [],
  );

  const persistTaxInvoiceDraft = useCallback(
    async (successToast: "manual" | "progress") => {
      if (isReceiptSnapshotFlow) {
        if (isEditingReceiptSnapshot && !canUpdateReceipt) {
          throw new Error(
            "You do not have permission to edit receipts (billing.receipt.update).",
          );
        }
        const invoiceIdForReceipt =
          (editReceiptDetail?.invoiceId != null &&
          editReceiptDetail.invoiceId > 0
            ? editReceiptDetail.invoiceId
            : null) ?? fromInvoiceId;
        if (invoiceIdForReceipt == null) {
          throw new Error("Missing tax invoice id for receipt save.");
        }
        const approveByUserId =
          (editReceiptDetail?.approveByUserId != null &&
          editReceiptDetail.approveByUserId > 0
            ? editReceiptDetail.approveByUserId
            : null) ?? getSessionUserNumericId();
        if (approveByUserId == null) {
          throw new Error(
            "Sign in again so your Lily user id is available for “received by”.",
          );
        }
        const receiptGaps = getInvoiceIssueRequirementGaps(getValues());
        if (receiptGaps.length > 0) {
          throw new Error(
            `Cannot save receipt yet: ${receiptGaps
              .map((g) => g.message)
              .join(" ")} Use the main submit button${
              canForceIssueReceipt ? " (Force issue)" : ""
            }.`,
          );
        }
        const payload = buildGenerateReceiptPayload({
          values: getValues(),
          invoiceId: invoiceIdForReceipt,
          approveByUserId,
          approvedDate: editReceiptDetail?.approvedDate ?? undefined,
          trxId: fromTrxId ?? undefined,
        });
        const currentReceiptId =
          (editReceiptDetail != null
            ? receiptDetailNumericId(editReceiptDetail)
            : null) ?? receiptIdFromUrl;
        const created =
          isEditingReceiptSnapshot && currentReceiptId != null
            ? await putUpdateReceipt(
                currentReceiptId,
                payload,
                receiptVariant.apiPath,
              )
            : await postGenerateReceipt(payload, receiptVariant.apiPath);
        const rid = receiptDetailNumericId(created) ?? currentReceiptId;
        if (rid == null) {
          throw new Error("Receipt saved but no receipt id was returned.");
        }
        if (successToast === "manual") {
          showToast.success({
            title: isEditingReceiptSnapshot
              ? "Receipt updated"
              : "Receipt saved",
            description: `Receipt #${rid} linked to invoice #${invoiceIdForReceipt}.`,
          });
        } else {
          showToast.success({
            title: "Progress saved",
            description: `Receipt #${rid}`,
          });
        }
        navigate(`${receiptVariant.detailPath}/${rid}`, { replace: true });
        return rid;
      }
      const wasUpdate = savedDraftId != null;
      const data = await saveTaxInvoiceDraft(getValues(), savedDraftId);
      setSavedDraftId(data.id);
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          p.set("draftId", String(data.id));
          return p;
        },
        { replace: true },
      );
      if (successToast === "manual") {
        showToast.success({
          title: wasUpdate ? "Draft updated" : "Draft saved",
          description: `Lily tax invoice id ${data.id}. This page link now includes draftId for later edits.`,
        });
      } else {
        showToast.success({
          title: "Progress saved",
          description: `Draft #${data.id}`,
        });
      }
      return data.id;
    },
    [
      getValues,
      savedDraftId,
      setSearchParams,
      isReceiptSnapshotFlow,
      isEditingReceiptSnapshot,
      canUpdateReceipt,
      canForceIssueReceipt,
      receiptIdFromUrl,
      fromInvoiceId,
      editReceiptDetail,
      receiptVariant,
      navigate,
    ],
  );

  const handlePersistDraftFailure = useCallback(
    (e: unknown, context: "manual" | "nav") => {
      const conflict = e as Error & { existingTaxInvoiceId?: number };
      if (
        typeof conflict.existingTaxInvoiceId === "number" &&
        conflict.existingTaxInvoiceId > 0
      ) {
        setSavedDraftId(conflict.existingTaxInvoiceId);
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.set("draftId", String(conflict.existingTaxInvoiceId));
            return next;
          },
          { replace: true },
        );
        showToast.error({
          title: "Invoice already exists for this source",
          description:
            context === "manual"
              ? `${conflict.message} Draft id ${conflict.existingTaxInvoiceId} is now selected — press “Update draft” to save.`
              : `${conflict.message} Draft id ${conflict.existingTaxInvoiceId} is selected — adjust the form or use Save draft.`,
        });
        return;
      }
      showToast.error({
        title:
          context === "manual"
            ? "Could not save draft"
            : "Could not save progress",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    },
    [setSearchParams],
  );

  const canForceIssue = isReceiptSnapshotFlow
    ? canForceIssueReceipt
    : canForceIssueInvoice;

  const runPreviewFlow = async (
    values: TaxInvoiceFormValues,
    force: boolean,
  ) => {
      const issueGaps = getInvoiceIssueRequirementGaps(values);
      const forceIssue = issueGaps.length > 0 && force && canForceIssue;
      if (issueGaps.length > 0 && !forceIssue) {
        setForceCandidateValues(values);
        setIssueRequirementLines(issueGaps.map((g) => g.message));
        setIssueRequirementsDialogOpen(true);
        const firstPath = issueGaps[0]?.fieldPath;
        if (firstPath) {
          const section = accordionKeyForTaxInvoiceFieldPath(firstPath);
          setAccordionOpen((prev) =>
            prev.includes(section) ? prev : [...prev, section],
          );
          window.setTimeout(() => {
            setFocus(firstPath as Parameters<typeof setFocus>[0]);
          }, 150);
        }
        return;
      }
      try {
        if (isReceiptSnapshotFlow) {
          if (isEditingReceiptSnapshot && !canUpdateReceipt) {
            showToast.error({
              title: "Permission denied",
              description:
                "You do not have permission to edit receipts (billing.receipt.update).",
            });
            return;
          }
          const invoiceIdForReceipt =
            (editReceiptDetail?.invoiceId != null &&
            editReceiptDetail.invoiceId > 0
              ? editReceiptDetail.invoiceId
              : null) ?? fromInvoiceId;
          if (invoiceIdForReceipt == null) {
            showToast.error({
              title: "Missing invoice",
              description: "Cannot save receipt without a linked tax invoice id.",
            });
            return;
          }
          const approveByUserId =
            (editReceiptDetail?.approveByUserId != null &&
            editReceiptDetail.approveByUserId > 0
              ? editReceiptDetail.approveByUserId
              : null) ?? getSessionUserNumericId();
          if (approveByUserId == null) {
            showToast.error({
              title: "Missing user id",
              description:
                "Sign in again so your Lily user id is available for “received by”.",
            });
            return;
          }
          const payload = buildGenerateReceiptPayload({
            values,
            invoiceId: invoiceIdForReceipt,
            approveByUserId,
            approvedDate: editReceiptDetail?.approvedDate ?? undefined,
            trxId: fromTrxId ?? undefined,
            forceIssue,
          });
          const currentReceiptId =
            (editReceiptDetail != null
              ? receiptDetailNumericId(editReceiptDetail)
              : null) ?? receiptIdFromUrl;
          const created =
            isEditingReceiptSnapshot && currentReceiptId != null
              ? await putUpdateReceipt(
                  currentReceiptId,
                  payload,
                  receiptVariant.apiPath,
                )
              : await postGenerateReceipt(payload, receiptVariant.apiPath);
          const rid = receiptDetailNumericId(created) ?? currentReceiptId;
          if (rid == null) {
            throw new Error("Receipt saved but no receipt id was returned.");
          }
          showToast.success({
            title: isEditingReceiptSnapshot
              ? "Receipt updated"
              : "Receipt generated",
            description: `Receipt #${rid} linked to invoice #${invoiceIdForReceipt}.`,
          });
          navigate(`${receiptVariant.detailPath}/${rid}`, { replace: true });
          return;
        }
        const data = await saveTaxInvoiceDraft(values, savedDraftId);
        setSavedDraftId(data.id);
        setIssueDraftId(data.id);
        setSearchParams(
          (prev) => {
            const p = new URLSearchParams(prev);
            p.set("draftId", String(data.id));
            return p;
          },
          { replace: true },
        );
        setPreviewForceIssue(forceIssue);
        setPreviewValues(values);
        setPreviewOpen(true);
      } catch (e) {
        const conflict = e as Error & { existingTaxInvoiceId?: number };
        if (
          typeof conflict.existingTaxInvoiceId === "number" &&
          conflict.existingTaxInvoiceId > 0
        ) {
          setSavedDraftId(conflict.existingTaxInvoiceId);
          setIssueDraftId(conflict.existingTaxInvoiceId);
          setSearchParams(
            (prev) => {
              const next = new URLSearchParams(prev);
              next.set("draftId", String(conflict.existingTaxInvoiceId));
              return next;
            },
            { replace: true },
          );
          showToast.error({
            title: "Invoice already exists for this source",
            description: `${conflict.message} Draft id ${conflict.existingTaxInvoiceId} is selected — adjust the form and try again.`,
          });
        } else {
          showToast.error({
            title: isReceiptSnapshotFlow
              ? "Could not save receipt"
              : "Could not save draft for preview",
            description: e instanceof Error ? e.message : "Unknown error",
          });
        }
      }
  };

  const onSubmitForPreview = handleSubmit(
    (values) => runPreviewFlow(values, false),
    (errors) => {
      const lines = formatTaxInvoiceValidationIssues(errors);
      const display =
        lines.length > 0
          ? lines
          : [
              "Some required fields are missing or invalid. Scroll the form and look for red messages next to each field.",
            ];
      setValidationIssueLines(display);
      setValidationIssueDialogOpen(true);

      const firstPath = getFirstTaxInvoiceErrorPath(errors);
      if (firstPath) {
        const section = accordionKeyForTaxInvoiceFieldPath(firstPath);
        setAccordionOpen((prev) =>
          prev.includes(section) ? prev : [...prev, section],
        );
        window.setTimeout(() => {
          setFocus(firstPath);
        }, 150);
      }

      showToast.error({
        title: "Fix the errors in the dialog",
        description:
          display.length > 0
            ? display.slice(0, 3).join("\n") +
              (display.length > 3
                ? `\n… +${display.length - 3} more (full list in dialog)`
                : "")
            : "Complete the required fields, then try again.",
        duration: 12_000,
      });
    },
  );

  const onConfirmIssue = useCallback(async () => {
    if (!previewValues) {
      return;
    }
    const draftId = issueDraftId ?? savedDraftId;
    setIssuing(true);
    try {
      const data = await submitTaxInvoice(previewValues, draftId, {
        forceIssue: previewForceIssue,
      });
      setPreviewOpen(false);
      setPreviewValues(null);
      setPreviewForceIssue(false);
      setIssueDraftId(null);
      showToast.success({
        title: "Tax invoice issued",
        description: `Lily tax invoice id ${data.id} with status ISSUED.`,
      });
      try {
        const d = await getTaxInvoiceById(data.id);
        if (isTaxInvoiceEditableStatus(d.status)) {
          setEditDetail(d);
        }
      } catch {
        // Detail page is still available; form header may lag until reload
      }
    } catch (e) {
      const conflict = e as Error & { existingTaxInvoiceId?: number };
      if (
        typeof conflict.existingTaxInvoiceId === "number" &&
        conflict.existingTaxInvoiceId > 0
      ) {
        setSavedDraftId(conflict.existingTaxInvoiceId);
        setIssueDraftId(conflict.existingTaxInvoiceId);
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.set("draftId", String(conflict.existingTaxInvoiceId));
            return next;
          },
          { replace: true },
        );
        showToast.error({
          title: "Invoice already exists for this source",
          description: `${conflict.message} Draft id ${conflict.existingTaxInvoiceId} — adjust and try Confirm again.`,
        });
      } else {
        showToast.error({
          title: "Issue failed",
          description: e instanceof Error ? e.message : "Unknown error",
        });
      }
    } finally {
      setIssuing(false);
    }
  }, [
    issueDraftId,
    previewForceIssue,
    previewValues,
    savedDraftId,
    setSearchParams,
  ]);

  const isIssuedInvoice = useMemo(
    () =>
      String(editDetail?.status ?? "")
        .trim()
        .toUpperCase() === "ISSUED",
    [editDetail?.status],
  );

  const taxInvoiceDetailHref = useMemo(() => {
    const id = editDetail?.id ?? draftIdFromUrl ?? savedDraftId;
    return id != null && id > 0 ? `/billing/tax-invoice/${id}` : null;
  }, [editDetail?.id, draftIdFromUrl, savedDraftId]);

  const onSaveDraft = useCallback(async () => {
    setSavingDraft(true);
    try {
      await persistTaxInvoiceDraft("manual");
    } catch (e) {
      handlePersistDraftFailure(e, "manual");
    } finally {
      setSavingDraft(false);
    }
  }, [handlePersistDraftFailure, persistTaxInvoiceDraft]);

  const submitDisabled =
    formState.isSubmitting ||
    savingDraft ||
    issuing ||
    uploadingLogo ||
    uploadingStamp ||
    (isReceiptSnapshotFlow && isEditingReceiptSnapshot && !canUpdateReceipt);

  const handleFormSubmit = useCallback(
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (isIssuedInvoice) {
        return;
      }
      void onSubmitForPreview(e);
    },
    [isIssuedInvoice, onSubmitForPreview],
  );

  const closePreview = useCallback(() => {
    setPreviewOpen(false);
    setPreviewValues(null);
    setPreviewForceIssue(false);
    setIssueDraftId(null);
  }, []);

  const invoiceFormRef = useRef<HTMLFormElement>(null);

  if (
    (isReceiptFromInvoice && fromInvoiceLoading) ||
    (isEditingReceiptSnapshot && editReceiptLoading)
  ) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-2/3 max-w-md" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (isEditingReceiptSnapshot && editReceiptLoadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[
            { label: "Billing & Payment" },
            { label: "Edit receipt" },
          ]}
          title="Cannot load receipt"
        />
        <p className="text-sm text-destructive">{editReceiptLoadError}</p>
      </div>
    );
  }

  if (isReceiptFromInvoice && fromInvoiceLoadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[
            { label: "Billing & Payment" },
            { label: "Generate receipt" },
          ]}
          title="Cannot load source invoice"
        />
        <p className="text-sm text-destructive">{fromInvoiceLoadError}</p>
      </div>
    );
  }

  if (draftIdFromUrl != null && editLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-2/3 max-w-md" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (draftIdFromUrl != null && editLoadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[
            { label: "Billing & Payment" },
            { label: "Billing document" },
          ]}
          title="Cannot edit this document"
        />
        <p className="text-sm text-destructive">{editLoadError}</p>
      </div>
    );
  }

  const isEditingExisting = editDetail != null;
  const isGeneratingReceiptFromInvoice =
    isReceiptFromInvoice && fromInvoiceDetail != null;
  const isEditingReceiptLoaded =
    isEditingReceiptSnapshot && editReceiptDetail != null;
  const receiptSnapshotInvoiceId =
    (editReceiptDetail?.invoiceId != null && editReceiptDetail.invoiceId > 0
      ? editReceiptDetail.invoiceId
      : null) ?? fromInvoiceId;

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full max-h-full gap-4 xl:overflow-hidden">
      <div className="shrink-0">
        <PageHeader
        breadcrumbs={[
          { label: "Billing & Payment" },
          {
            label: isEditingReceiptLoaded
              ? "Edit receipt"
              : isGeneratingReceiptFromInvoice
                ? "Generate receipt"
                : isEditingExisting
                  ? resolvedDocumentKind === "receipt"
                    ? "Edit receipt"
                    : "Edit tax invoice"
                  : resolvedDocumentKind === "receipt"
                    ? "Create receipt"
                    : "Create tax invoice",
          },
        ]}
        title={
          isEditingReceiptLoaded
            ? "Edit receipt"
            : isGeneratingReceiptFromInvoice
              ? "Generate receipt from invoice"
              : isEditingExisting
                ? resolvedDocumentKind === "receipt"
                  ? "Edit invoice & receipt"
                  : "Edit tax invoice"
                : resolvedDocumentKind === "receipt"
                  ? "New invoice & receipt"
                  : "New tax invoice"
        }
        description={
          isEditingReceiptLoaded
            ? `Updating frozen receipt #${receiptDetailNumericId(editReceiptDetail) ?? receiptIdFromUrl}. Save upserts the snapshot for invoice #${receiptSnapshotInvoiceId ?? "—"}.`
            : isGeneratingReceiptFromInvoice
              ? `Prefills from tax invoice #${fromInvoiceDetail.id}. Save creates a frozen receipt snapshot (not a new tax invoice).`
              : isEditingExisting
                ? isIssuedInvoice
                  ? `Lily document #${editDetail.id} is issued. Use View detail for the read-only document page, or update the draft and save.`
                  : `Updating Lily document #${editDetail.id} (${editDetail.status ?? "—"}). Save draft or review & issue when ready.`
                : "Thai B2B/B2C template with a live preview. Click areas on the preview to jump to the matching fields. Save anytime as a Lily draft."
        }
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              className="shrink-0"
              disabled={
                savingDraft ||
                (isReceiptSnapshotFlow && isEditingReceiptSnapshot && !canUpdateReceipt)
              }
              title={
                isReceiptSnapshotFlow && isEditingReceiptSnapshot && !canUpdateReceipt
                  ? "You do not have permission to edit receipts (billing.receipt.update)"
                  : undefined
              }
              onClick={() => void onSaveDraft()}
            >
              {savingDraft
                ? "Saving…"
                : isReceiptSnapshotFlow
                  ? "Save receipt"
                  : savedDraftId
                    ? "Update draft"
                    : "Save draft"}
            </Button>
            {isIssuedInvoice && taxInvoiceDetailHref ? (
              <Button
                type="button"
                asChild
                className="shrink-0 bg-[#D49A42] text-white hover:bg-[#b8822f]"
              >
                <Link to={taxInvoiceDetailHref}>View detail</Link>
              </Button>
            ) : (
              <Button
                type="button"
                disabled={submitDisabled}
                className="shrink-0 bg-[#D49A42] text-white hover:bg-[#b8822f]"
                onClick={() => invoiceFormRef.current?.requestSubmit()}
              >
                {formState.isSubmitting
                  ? "Saving…"
                  : isReceiptSnapshotFlow
                    ? "Save & view"
                    : "Review & issue"}
              </Button>
            )}
          </>
        }
      />
      </div>

      {isEditingReceiptLoaded ? (
        <div className="shrink-0 rounded-lg border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
          <span className="font-semibold">Editing receipt </span>
          <span className="font-mono">
            #{receiptDetailNumericId(editReceiptDetail) ?? receiptIdFromUrl}
          </span>
          {receiptSnapshotInvoiceId != null ? (
            <>
              {" "}
              · linked invoice{" "}
              <Link
                to={`/billing/tax-invoice/${receiptSnapshotInvoiceId}`}
                className="font-medium underline-offset-4 hover:underline"
              >
                #{receiptSnapshotInvoiceId}
              </Link>
            </>
          ) : null}
        </div>
      ) : null}
      {editDetail ? (
        <div className="shrink-0 rounded-lg border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
          <span className="font-semibold">
            Editing{" "}
            {resolvedDocumentKind === "receipt" ? "receipt " : "invoice "}
          </span>
          <span className="font-mono">#{editDetail.id}</span>
          {editDetail.document?.taxInvoiceNumber?.trim() ? (
            <>
              {" "}
              ·{" "}
              <span className="font-medium">
                {editDetail.document.taxInvoiceNumber.trim()}
              </span>
            </>
          ) : null}
          <span className="text-amber-900/90">
            {" "}
            —{" "}
            {formatTaxInvoiceEntitySummary(
              editDetail.entityType,
              editDetail.entityId ?? null,
              {
                bookingId: editDetail.bookingId,
                linkedBookingReference:
                  editDetail.document?.linkedBookingReference,
              },
            )}
          </span>
        </div>
      ) : resolvedSource ? (
        <div className="shrink-0 rounded-lg border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
          <span className="font-semibold">Invoice source: </span>
          {TAX_INVOICE_ENTITY_TYPE_LABEL[resolvedSource.entityType]} · id{" "}
          <span className="font-mono">{resolvedSource.entityId}</span>
          {resolvedSource.entityType === "CUSTOMER_BOOKING" ? (
            <span className="text-amber-900/90">
              {" "}
              — customer and lines can be pre-filled from Lily when available.
            </span>
          ) : resolvedSource.entityType === "SERVICE_CONTRACT" ? (
            <span className="text-amber-900/90">
              {" "}
              — line items and parties are pre-filled from the service contract
              when available.
            </span>
          ) : resolvedSource.entityType === "RENTAL_CONTRACT" ? (
            <span className="text-amber-900/90">
              {" "}
              — line items and parties are pre-filled from the rental contract
              (agreed rent and customer) when available.
            </span>
          ) : (
            <span className="text-amber-900/90">
              {" "}
              — fill seller, customer, and line items manually (no booking
              prefill).
            </span>
          )}
        </div>
      ) : !draftIdFromUrl ? (
        <div className="shrink-0 rounded-lg border border-stone-200 bg-stone-50/90 px-4 py-3 text-sm text-stone-700">
          Standalone invoice — no booking or contract link is required. Fill
          seller, customer, and line items manually. To pre-fill from a booking
          or contract, open this page with{" "}
          <code className="rounded bg-white px-1 py-0.5 font-mono text-xs">
            ?entityType=SERVICE_OFFER&amp;entityId=…
          </code>{" "}
          or legacy{" "}
          <code className="rounded bg-white px-1 py-0.5 font-mono text-xs">
            ?bookingId=…
          </code>
          .
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(460px,560px)_minmax(0,1fr)] 2xl:grid-cols-[minmax(520px,640px)_minmax(0,1fr)] xl:grid-rows-1 xl:items-stretch xl:gap-8 flex-1 min-h-0 xl:h-full xl:max-h-full xl:overflow-hidden">
        <ScrollArea className="h-full min-h-0 pr-3 [&>div>div]:!block [&>div>div]:!w-full [&>div>div]:!min-w-0">
          <Form {...form}>
            <form
              ref={invoiceFormRef}
              className="space-y-6 w-full min-w-0"
              onSubmit={handleFormSubmit}
              noValidate
            >
              <Accordion
                type="multiple"
                value={accordionOpen}
                onValueChange={setAccordionOpen}
                className="w-full space-y-3"
              >
                <AccordionItem
                  value="seller"
                  id="tax-inv-section-seller"
                  className="scroll-mt-24 border-stone-200/90"
                >
                  <AccordionTrigger className="px-4 py-4 hover:no-underline data-[state=open]:bg-stone-50/90">
                    <span className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <Building2
                        className="size-5 text-[#D49A42]"
                        aria-hidden
                      />
                      Company (seller)
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="[&>div]:border-none [&>div]:px-4 [&>div]:pb-5 [&>div]:pt-1">
                    <p className="mb-6 max-w-xl text-sm text-stone-600">
                      Logo and stamp appear on the printed invoice. Legal name,
                      tax ID, and address must match your Revenue Department
                      registration.
                    </p>

                    <section
                      className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 sm:p-5"
                      aria-labelledby="seller-step-branding-heading"
                    >
                      <h4
                        id="seller-step-branding-heading"
                        className="mb-4 text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Branding
                      </h4>
                      <div className="flex flex-col gap-6">
                        <FormImageInput
                          form={form}
                          name="seller.logoFile"
                          label="Company logo"
                          disabled={uploadingLogo}
                          remoteUrl={
                            sellerLogoUrl?.trim() ? sellerLogoUrl : null
                          }
                          renderRemotePreview={taxInvoiceBrandingRemotePreview}
                          onClearRemote={() =>
                            setValue("seller.logoUrl", "", {
                              shouldDirty: true,
                              shouldValidate: false,
                            })
                          }
                          dropzoneClassName="min-h-[160px] bg-white/90"
                        />
                        <FormImageInput
                          form={form}
                          name="seller.stampFile"
                          label="Company stamp / seal"
                          disabled={uploadingStamp}
                          remoteUrl={
                            sellerStampImageUrl?.trim()
                              ? sellerStampImageUrl
                              : null
                          }
                          renderRemotePreview={taxInvoiceBrandingRemotePreview}
                          onClearRemote={() =>
                            setValue("seller.stampImageUrl", "", {
                              shouldDirty: true,
                              shouldValidate: false,
                            })
                          }
                          dropzoneClassName="min-h-[160px] bg-white/90"
                        />
                      </div>
                    </section>

                    <section
                      className="space-y-4"
                      aria-labelledby="seller-step-registration-heading"
                    >
                      <h4
                        id="seller-step-registration-heading"
                        className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Registration
                      </h4>
                      <div className="flex flex-col gap-4">
                        <FormTextInput
                          form={form}
                          name="seller.companyName"
                          label="Company name"
                          placeholder="Laconic Property Management Co., Ltd."
                          required
                        />
                        <FormThaiTaxIdInput
                          form={form}
                          name="seller.taxId"
                          label="Company tax ID"
                          // description="13 digits, Thai Revenue Department format."
                          placeholder="0105567015789"
                          required
                        />
                      </div>
                      <FormTextarea
                        form={form}
                        name="seller.address"
                        label="Registered address"
                        placeholder="123 Sukhumvit Road, Khlong Toei, Bangkok 10110"
                        rows={4}
                        required
                      />
                    </section>

                    <section
                      className="space-y-4"
                      aria-labelledby="seller-step-contact-heading"
                    >
                      <h4
                        id="seller-step-contact-heading"
                        className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Contact
                      </h4>
                      <div className="flex flex-col gap-4">
                        <FormTextInput
                          form={form}
                          name="seller.phone"
                          label="Phone"
                          placeholder="02-123-4567"
                        />
                        <FormTextInput
                          form={form}
                          name="seller.email"
                          label="Email"
                          type="email"
                          placeholder="billing@laconic.co.th"
                        />
                      </div>
                    </section>

                    <section
                      className="space-y-4"
                      aria-labelledby="seller-step-signatory-heading"
                    >
                      <h4
                        id="seller-step-signatory-heading"
                        className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Authorized signatory
                      </h4>
                      <div className="flex flex-col gap-4">
                        <FormTextInput
                          form={form}
                          name="seller.signatoryTitle"
                          label="Signatory title / label"
                          placeholder="Authorized signature"
                        />
                        <FormTextInput
                          form={form}
                          name="seller.signatoryName"
                          label="In the name of (Thai)"
                          placeholder="ในนามของบริษัท ซีนิคฮับ จำกัด"
                          required
                        />
                        <FormTextInput
                          form={form}
                          name="seller.signatoryNameEn"
                          label="In the name of (English)"
                          placeholder="In the name of Zenichub Co., Ltd"
                        />
                      </div>
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem
                  value="customer"
                  id="tax-inv-section-customer"
                  className="scroll-mt-24 border-stone-200/90"
                >
                  <AccordionTrigger className="px-4 py-4 hover:no-underline data-[state=open]:bg-stone-50/90">
                    <span className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <UserRound
                        className="size-5 text-[#D49A42]"
                        aria-hidden
                      />
                      Customer (buyer)
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="[&>div]:border-none [&>div]:px-4 [&>div]:pb-5 [&>div]:pt-1">
                    <p className="mb-6 max-w-xl text-sm text-stone-600">
                      Link a Lily customer user (saved as{" "}
                      <code className="rounded bg-stone-100 px-1 font-mono text-xs">
                        customer_user_id
                      </code>
                      ), then confirm legal name, tax ID, and address match the buyer’s tax
                      registration.
                    </p>

                    <section
                      className="space-y-4"
                      aria-labelledby="customer-step-identity-heading"
                    >
                      <h4
                        id="customer-step-identity-heading"
                        className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Customer identity
                      </h4>
                      <FormField
                        control={control}
                        name="customer.customerUserId"
                        render={({ field, fieldState }) => (
                          <FormItem>
                            <FormLabel className="text-foreground">
                              Customer user
                              <span className="text-destructive"> *</span>
                            </FormLabel>
                            <FormControl>
                              <LilyUserCombobox
                                value={
                                  typeof field.value === "number" && field.value > 0
                                    ? field.value
                                    : null
                                }
                                organizationId={organizationId}
                                invalid={Boolean(fieldState.error)}
                                onChange={(userId, user) => {
                                  field.onChange(userId);
                                  if (user) {
                                    const legal = lilyUserLegalName(user);
                                    if (legal) {
                                      setValue("customer.name", legal, {
                                        shouldDirty: true,
                                        shouldValidate: true,
                                      });
                                    }
                                  }
                                  if (typeof userId === "number" && userId > 0) {
                                    void getLilyUserProfileByUserId(userId).then((profile) => {
                                      if (!profile) return;
                                      if (profile.tenantTaxId?.trim()) {
                                        setValue("customer.taxId", profile.tenantTaxId.trim(), {
                                          shouldDirty: true,
                                          shouldValidate: true,
                                        });
                                      }
                                      const addr =
                                        profile.tenantBillingAddress?.trim() ||
                                        profile.address?.trim();
                                      if (addr) {
                                        setValue("customer.address", addr, {
                                          shouldDirty: true,
                                          shouldValidate: true,
                                        });
                                      }
                                      const phone =
                                        profile.tenantCompanyContactPhNo?.trim() ||
                                        profile.phoneNumber?.trim();
                                      if (phone) {
                                        setValue("customer.phone", phone, {
                                          shouldDirty: true,
                                          shouldValidate: true,
                                        });
                                      }
                                    });
                                  }
                                }}
                              />
                            </FormControl>
                            <p className="text-muted-foreground text-xs">
                              Search by name, email, or @username. Prefilled bookings may
                              already select the guest user.
                            </p>
                            <FormMessage className="text-xs" />
                          </FormItem>
                        )}
                      />
                      <FormTextInput
                        form={form}
                        name="customer.name"
                        label="Customer / legal name"
                        placeholder="บริษัท ตัวอย่าง จำกัด / Example Customer Co., Ltd."
                        required
                      />
                      <div className="flex flex-col gap-4">
                        <FormThaiTaxIdInput
                          form={form}
                          name="customer.taxId"
                          label="Customer tax ID"
                          // description="13 digits, Thai Revenue Department format."
                          placeholder="0105567015789"
                        />
                        <FormTextInput
                          form={form}
                          name="customer.phone"
                          label="Phone"
                          placeholder="081-234-5678"
                        />
                      </div>
                    </section>

                    <section
                      className="space-y-4"
                      aria-labelledby="customer-step-address-heading"
                    >
                      <h4
                        id="customer-step-address-heading"
                        className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Billing address
                      </h4>
                      <FormTextarea
                        form={form}
                        name="customer.address"
                        label="Address"
                        placeholder="เลขที่ / อาคาร / ถนน / แขวง / เขต / จังหวัด / รหัสไปรษณีย์"
                        rows={4}
                        required
                      />
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem
                  value="document"
                  id="tax-inv-section-document"
                  className="scroll-mt-24 border-stone-200/90"
                >
                  <AccordionTrigger className="px-4 py-4 hover:no-underline data-[state=open]:bg-stone-50/90">
                    <span className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <FileText className="size-5 text-[#D49A42]" aria-hidden />
                      Document
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="[&>div]:border-none [&>div]:px-4 [&>div]:pb-5 [&>div]:pt-1">
                    <p className="mb-6 max-w-xl text-sm text-stone-600">
                      Titles, issue date, tax invoice number, and footer. Linking
                      to a booking or contract is optional when opened from
                      Billing.
                    </p>

                    {/* <section
                    className="space-y-4"
                    aria-labelledby="document-step-source-heading"
                  >
                    <h4
                      id="document-step-source-heading"
                      className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                    >
                      Invoice source
                    </h4>
                    {entitySourceSummary ? (
                      <div className="rounded-lg border border-stone-200 bg-stone-50/80 px-4 py-3 text-sm text-stone-800">
                        <span className="font-medium">
                          {entitySourceSummary.label}
                        </span>
                        <span className="mx-2 text-stone-400">·</span>
                        <span className="tabular-nums text-stone-600">
                          ID {entitySourceSummary.id}
                        </span>
                      </div>
                    ) : (
                      <div
                        className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
                        role="status"
                      >
                        <p className="font-medium">No valid Lily source</p>
                        <p className="mt-1 text-amber-900/90">
                          Open this page from a booking or service-offer flow
                          with{" "}
                          <code className="rounded bg-amber-100/80 px-1 font-mono text-xs">
                            ?entityType=…&entityId=…
                          </code>{" "}
                          or legacy{" "}
                          <code className="rounded bg-amber-100/80 px-1 font-mono text-xs">
                            ?bookingId=…
                          </code>
                          .
                        </p>
                      </div>
                    )}
                  </section> */}

                    <section
                      className="space-y-4"
                      aria-labelledby="document-step-titles-heading"
                    >
                      <h4
                        id="document-step-titles-heading"
                        className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Document titles
                      </h4>
                      <p className="text-xs text-stone-500">
                        Thai title follows this flow (
                        {resolvedDocumentKind === "receipt"
                          ? "invoice & receipt"
                          : "tax invoice only"}
                        ). English title is editable.
                      </p>
                      <div className="flex flex-col gap-4">
                        <FormTextInput
                          form={form}
                          name="document.documentTitleTh"
                          label="Document title (Thai)"
                          className="bg-stone-50 text-stone-800"
                          placeholder="ใบกำกับภาษี / Tax invoice"
                          required
                          readOnly
                        />
                        <FormTextInput
                          form={form}
                          name="document.documentTitleEn"
                          label="Document title (English)"
                          placeholder="ORIGINAL TAX INVOICE & RECEIPT"
                          required
                        />
                      </div>
                    </section>

                    <section
                      className="space-y-4"
                      aria-labelledby="document-step-date-number-heading"
                    >
                      <h4
                        id="document-step-date-number-heading"
                        className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Issue date & number
                      </h4>
                      <div className="flex flex-col gap-4">
                        <FormDmyDateInput
                          form={form}
                          name="document.documentDate"
                          label="Document date"
                          required
                        />
                        <div className="space-y-1">
                          <FormTextInput
                            form={form}
                            name="document.taxInvoiceNumber"
                            label="Tax invoice number"
                            placeholder="YYYYMM-NNN (e.g. 202604-019)"
                            required
                          />
                          <p className="text-xs text-stone-500">
                            Prefilled from document month + booking id; edit if
                            needed.
                          </p>
                        </div>
                        <FormDmyDateInput
                          form={form}
                          name="document.dueDate"
                          label="Due date (optional)"
                        />
                      </div>
                    </section>

                    <section
                      className="space-y-4"
                      aria-labelledby="document-step-footer-heading"
                    >
                      <h4
                        id="document-step-footer-heading"
                        className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Footer & references
                      </h4>
                      <div className="flex flex-col gap-4">
                        <FormTextInput
                          form={form}
                          name="document.documentLabel"
                          label="Footer document label (optional)"
                        />
                        <FormTextInput
                          form={form}
                          name="document.linkedBookingReference"
                          label="Linked booking reference (optional)"
                          readOnly
                        />
                        <FormTextInput
                          form={form}
                          name="document.linkedBookingId"
                          label="Linked booking id (optional)"
                          readOnly
                        />
                      </div>
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem
                  value="lines"
                  id="tax-inv-section-lines"
                  className="scroll-mt-24 border-stone-200/90"
                >
                  <AccordionTrigger className="px-4 py-4 hover:no-underline data-[state=open]:bg-stone-50/90">
                    <span className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <ListOrdered
                        className="size-5 text-[#D49A42]"
                        aria-hidden
                      />
                      Line items
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="[&>div]:border-none [&>div]:px-4 [&>div]:pb-5 [&>div]:pt-1">
                    <p className="mb-6 max-w-xl text-sm text-stone-600">
                      Each line is quantity × unit price in THB. Add a reference
                      invoice or document id when you need an audit trail (e.g.
                      booking invoice).
                    </p>

                    <section
                      className="space-y-4"
                      aria-labelledby="lines-step-lines-heading"
                    >
                      <div className="flex flex-col gap-1">
                        <h4
                          id="lines-step-lines-heading"
                          className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                        >
                          Invoice lines
                        </h4>
                        <p className="text-xs text-stone-500">
                          {fields.length} line{fields.length === 1 ? "" : "s"}
                        </p>
                      </div>
                      <div className="space-y-4">
                        {fields.map((field, i) => (
                          <div
                            key={field.id}
                            id={`tax-inv-line-${i}`}
                            className="scroll-mt-28 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm ring-1 ring-stone-950/5"
                          >
                            <div className="flex items-center justify-between gap-2 border-b border-stone-100 bg-stone-50/80 px-4 py-3 sm:px-5">
                              <span className="text-sm font-semibold text-stone-900 shrink-0">
                                Line {i + 1}
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                <InvoicePrefixSelect
                                  onSelect={(prefix) => {
                                    if (prefix.description != null) {
                                      form.setValue(`items.${i}.description`, prefix.description, {
                                        shouldValidate: true,
                                        shouldDirty: true,
                                      });
                                    }
                                    if (prefix.descriptionDetail != null) {
                                      form.setValue(`items.${i}.descriptionDetails`, prefix.descriptionDetail, {
                                        shouldValidate: true,
                                        shouldDirty: true,
                                      });
                                    }
                                    if (prefix.note != null) {
                                      form.setValue(`items.${i}.note`, prefix.note, {
                                        shouldValidate: true,
                                        shouldDirty: true,
                                      });
                                    }
                                  }}
                                  onOpenManager={() => setPrefixManagerOpen(true)}
                                />
                                {fields.length > 1 ? (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="shrink-0 text-rose-600"
                                    onClick={() => {
                                      const isRemovingLast = i === fields.length - 1;
                                      const lastRef = form.getValues(`items.${i}.referenceInvoice`)?.trim();
                                      remove(i);
                                      if (isRemovingLast && lastRef && fields.length > 1) {
                                        const newLastIndex = fields.length - 2;
                                        form.setValue(
                                          `items.${newLastIndex}.referenceInvoice`,
                                          lastRef,
                                          { shouldValidate: true, shouldDirty: true },
                                        );
                                      }
                                    }}
                                  >
                                    Remove
                                  </Button>
                                ) : null}
                              </div>
                            </div>
                            <div className="space-y-6 p-4 sm:p-5">
                              <div className="grid gap-4">
                                <FormTextInput
                                  form={form}
                                  name={`items.${i}.description`}
                                  label="Description (Details)"
                                  placeholder="e.g. Monthly management fee, cleaning service"
                                  required
                                />
                                <div className="flex flex-col gap-4">
                                  <FormTextarea
                                    form={form}
                                    name={`items.${i}.descriptionDetails`}
                                    label="Sub-detail"
                                    placeholder="e.g. Additional details, scope, or schedule"
                                    rows={2}
                                  />
                                  <FormTextarea
                                    form={form}
                                    name={`items.${i}.note`}
                                    label="Note / terms"
                                    placeholder="PO number, scope, or payment terms"
                                    rows={2}
                                  />
                                </div>
                                {i === fields.length - 1 ? (
                                  <FormTextInput
                                    form={form}
                                    name={`items.${i}.referenceInvoice`}
                                    label="Reference invoice"
                                    placeholder="e.g. INV-2026-001234"
                                    required={
                                      isReceiptSnapshotFlow ||
                                      resolvedDocumentKind === "receipt"
                                    }
                                  />
                                ) : null}
                              </div>
                              <div className="border-t border-stone-100 pt-5">
                                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-500">
                                  Quantity & price
                                </p>
                                <div className="flex flex-col gap-4">
                                  <FormMoneyInput
                                    form={form}
                                    name={`items.${i}.quantity`}
                                    label="Quantity"
                                    currencyHint="qty"
                                    allowEmpty={false}
                                    placeholder="1"
                                  />
                                  <InvoiceUnitFormSelect
                                    form={form}
                                    name={`items.${i}.unit`}
                                    label="Unit"
                                    required
                                  />
                                  <FormMoneyInput
                                    form={form}
                                    name={`items.${i}.unitPrice`}
                                    label="Unit price (THB)"
                                    placeholder="0.00"
                                    required
                                    allowNegative
                                  />
                                  <div>
                                    <p className="text-sm font-medium text-stone-800">
                                      Line amount (THB)
                                    </p>
                                    <p className="mt-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 font-mono text-sm tabular-nums text-stone-900">
                                      {formatThb(
                                        lineAmount(
                                          Number(itemsWatch?.[i]?.quantity) ||
                                            0,
                                          Number(itemsWatch?.[i]?.unitPrice) ||
                                            0,
                                        ),
                                      )}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-col gap-3 border-t border-stone-100 pt-2">
                        <p className="text-xs text-stone-500">
                          Add another service or product line when the invoice
                          spans multiple charges.
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full shrink-0"
                          onClick={() => {
                            const existingRef =
                              form
                                .getValues("items")
                                ?.slice()
                                .reverse()
                                .find((it) => it.referenceInvoice?.trim())
                                ?.referenceInvoice?.trim() ||
                              fromInvoiceDetail?.document?.taxInvoiceNumber?.trim() ||
                              (fromInvoiceDetail?.id
                                ? `Invoice #${fromInvoiceDetail.id}`
                                : "") ||
                              "";
                            fields.forEach((_, idx) => {
                              form.setValue(`items.${idx}.referenceInvoice`, "");
                            });
                            append({
                              no: fields.length + 1,
                              description: "",
                              descriptionDetails: "",
                              note: "",
                              referenceInvoice: existingRef,
                              quantity: 1,
                              unit: "Pack",
                              unitPrice: 0,
                              amount: 0,
                            });
                          }}
                        >
                          Add line
                        </Button>
                      </div>
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem
                  value="totals"
                  id="tax-inv-section-totals"
                  className="scroll-mt-24 border-stone-200/90"
                >
                  <AccordionTrigger className="px-4 py-4 hover:no-underline data-[state=open]:bg-stone-50/90">
                    <span className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <Calculator
                        className="size-5 text-[#D49A42]"
                        aria-hidden
                      />
                      Totals & VAT
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="[&>div]:border-none [&>div]:px-4 [&>div]:pb-5 [&>div]:pt-1">
                    <p className="mb-6 max-w-xl text-sm text-stone-600">
                      Turn discount and VAT on or off. When enabled, choose a
                      fixed THB amount or a percentage of the line subtotal
                      (discount applies before VAT). The summary and preview
                      update live.
                    </p>

                    <div className="flex flex-col gap-6">
                      <section
                        className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm ring-1 ring-stone-950/5"
                        aria-labelledby="summary-step-adjustments-heading"
                      >
                        <h4
                          id="summary-step-adjustments-heading"
                          className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                        >
                          Discount & VAT rate
                        </h4>
                        <div className="flex flex-col gap-4">
                          <FormSelect
                            form={form}
                            name="discountEnabled"
                            label="Apply Discount"
                            options={[
                              { value: "yes", label: "Yes" },
                              { value: "no", label: "No" },
                            ]}
                            placeholder="Select"
                          />
                          {discountEnabledWatch === "yes" ? (
                            <>
                              <FormSelect
                                form={form}
                                name="discountKind"
                                label="Discount type"
                                options={[
                                  {
                                    value: "fixed",
                                    label: "Fixed amount (THB)",
                                  },
                                  {
                                    value: "percent",
                                    label: "Percentage (%)",
                                  },
                                ]}
                                placeholder="Select discount type"
                              />
                              {discountKindWatch === "percent" ? (
                                <FormMoneyInput
                                  form={form}
                                  name="discountPercentage"
                                  label="Discount percentage"
                                  currencyHint="%"
                                  placeholder="0"
                                  min={0}
                                  max={100}
                                />
                              ) : (
                                <FormMoneyInput
                                  form={form}
                                  name="discount"
                                  label="Discount amount"
                                  placeholder="0.00"
                                  min={0}
                                />
                              )}
                            </>
                          ) : null}
                          <FormSelect
                            form={form}
                            name="vatEnabled"
                            label="Apply VAT"
                            options={[
                              { value: "yes", label: "Yes" },
                              { value: "no", label: "No" },
                            ]}
                            placeholder="Select"
                          />
                          {vatEnabledWatch === "yes" ? (
                            <FormSelect
                              form={form}
                              name="vatPercent"
                              label="VAT %"
                              valueType="number"
                              options={[
                                { value: "0", label: "0%" },
                                { value: "7", label: "7% (Thailand standard)" },
                                { value: "10", label: "10%" },
                              ]}
                              placeholder="Select VAT rate"
                            />
                          ) : null}
                        </div>
                      </section>

                      <section
                        className="space-y-4 rounded-xl border border-stone-200 bg-stone-50 p-5 shadow-sm ring-1 ring-stone-950/5"
                        aria-labelledby="summary-step-totals-heading"
                      >
                        <h4
                          id="summary-step-totals-heading"
                          className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                        >
                          Calculated totals (THB)
                        </h4>
                        <div className="space-y-2.5 rounded-lg border border-stone-200/80 bg-white p-4 text-sm shadow-sm">
                          <div className="flex justify-between gap-4">
                            <span className="text-stone-600">Subtotal</span>
                            <span className="font-mono font-medium tabular-nums text-stone-900">
                              {formatThb(Number(subtotalW) || 0)}
                            </span>
                          </div>
                          {discountEnabledWatch === "yes" ? (
                            <div className="flex justify-between gap-4">
                              <span className="text-stone-600">
                                Discount
                                {discountKindWatch === "percent" ? (
                                  <span className="font-normal text-stone-500">
                                    {" "}
                                    (
                                    {(
                                      Number(discountPercentageWatch) || 0
                                    ).toLocaleString(undefined, {
                                      maximumFractionDigits: 2,
                                    })}
                                    %)
                                  </span>
                                ) : null}
                              </span>
                              <span className="font-mono font-medium tabular-nums text-rose-700">
                                −
                                {formatThb(
                                  roundMoney(
                                    Math.max(0, Number(subtotalW) || 0) -
                                      Math.max(0, Number(beforeVatW) || 0),
                                  ),
                                )}
                              </span>
                            </div>
                          ) : null}
                          <div className="flex justify-between gap-4">
                            <span className="text-stone-600">Before VAT</span>
                            <span className="font-mono font-medium tabular-nums text-stone-900">
                              {formatThb(Number(beforeVatW) || 0)}
                            </span>
                          </div>
                          {vatEnabledWatch === "yes" ? (
                            <div className="flex justify-between gap-4">
                              <span className="text-stone-600">
                                VAT ({Number(vatWatch) || 0}%)
                              </span>
                              <span className="font-mono font-medium tabular-nums text-stone-900">
                                {formatThb(Number(vatAmountW) || 0)}
                              </span>
                            </div>
                          ) : null}
                          <div className="flex justify-between gap-4 border-t border-stone-200 pt-3 text-base font-semibold text-stone-900">
                            <span>Grand total</span>
                            <span className="font-mono tabular-nums">
                              {formatThb(Number(grandTotalW) || 0)}
                            </span>
                          </div>
                        </div>
                      </section>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem
                  value="remarks"
                  id="tax-inv-section-remarks"
                  className="scroll-mt-24 border-stone-200/90"
                >
                  <AccordionTrigger className="px-4 py-4 hover:no-underline data-[state=open]:bg-stone-50/90">
                    <span className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <PenLine className="size-5 text-[#D49A42]" aria-hidden />
                      Notes & payment
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="[&>div]:border-none [&>div]:px-4 [&>div]:pb-5 [&>div]:pt-1">
                    <section
                      className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm ring-1 ring-stone-950/5"
                      aria-labelledby="remarks-step-notes-heading"
                    >
                      <h4
                        id="remarks-step-notes-heading"
                        className="text-xs font-semibold uppercase tracking-wide text-stone-500"
                      >
                        Withholding & banking
                      </h4>
                      <div className="flex flex-col gap-4">
                        <FormTextarea
                          form={form}
                          name="remarks.withholdingTaxNoteTh"
                          label="Withholding tax note (Thai)"
                          placeholder="e.g. หมายเหตุ : บริษัทได้รับการยกเว้นหักภาษี ณ ที่จ่าย 3% ตามเลขที่บัตรส่งเสริม 68-0755-2-00-5-0"
                          rows={3}
                          required
                        />
                        <FormTextarea
                          form={form}
                          name="remarks.withholdingTaxNoteEn"
                          label="Withholding tax note (English)"
                          placeholder="e.g. Remark : Please do not withhold Tax 3% - Tax exemption by BOI No. 68-0755-2-00-5-0"
                          rows={3}
                          required
                        />
                        <FormTextarea
                          form={form}
                          name="remarks.paymentInstructionTh"
                          label="Payment instruction (Thai)"
                          wrapperClassName="w-full"
                          placeholder="e.g. กรุณาโอนเงินเข้าบัญชีในนาม บจก. ซีนิคฮับ"
                          rows={2}
                          required
                        />
                        <FormTextarea
                          form={form}
                          name="remarks.bankAccountDetails"
                          label="Bank account details"
                          wrapperClassName="w-full"
                          placeholder="e.g. บัญชีออมทรัพย์ ธ.กสิกรไทย สาขาถนนรัชดาภิเษก(สุขุมวิท-พระราม4) เลขที่บัญชี 212-8-05026-7"
                          rows={3}
                          required
                        />
                      </div>
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem
                  value="signatures"
                  id="tax-inv-section-signatures"
                  className="scroll-mt-24 border-stone-200/90"
                >
                  <AccordionTrigger className="px-4 py-4 hover:no-underline data-[state=open]:bg-stone-50/90">
                    <span className="flex items-center gap-2 text-base font-semibold text-stone-900">
                      <PenLine className="size-5 text-[#D49A42]" aria-hidden />
                      Signature dates
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="[&>div]:border-none [&>div]:px-4 [&>div]:pb-5 [&>div]:pt-1">
                    <p className="mb-4 max-w-xl text-sm text-stone-600">
                      Dates printed in the signature block on the invoice.
                    </p>
                    <section
                      className="space-y-4"
                      aria-labelledby="remarks-step-signatures-heading"
                    >
                      <h4
                        id="remarks-step-signatures-heading"
                        className="sr-only"
                      >
                        Signature lines
                      </h4>
                      <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-4 shadow-sm ring-1 ring-stone-950/5 sm:p-5">
                        <div className="flex flex-col gap-4">
                          <FormDmyDateInput
                            form={form}
                            name="signatures.customerDate"
                            label="Customer date"
                            placeholder="DD/MM/YYYY"
                          />
                          {resolvedDocumentKind === "receipt" ? (
                            <FormDmyDateInput
                              form={form}
                              name="signatures.receivedByDate"
                              label="Received by date"
                              placeholder="DD/MM/YYYY"
                              required
                            />
                          ) : null}
                          <FormDmyDateInput
                            form={form}
                            name="signatures.accountantDate"
                            label="Accountant date"
                            placeholder="DD/MM/YYYY"
                            required
                          />
                          <InvoiceRoleSignControl
                            label="Accountant"
                            imageUrl={accountantSignUrl}
                            canSign
                            onSigned={(url) =>
                              setValue("signatures.accountantSignatureImageUrl", url, {
                                shouldDirty: true,
                              })
                            }
                            onCleared={() =>
                              setValue("signatures.accountantSignatureImageUrl", "", {
                                shouldDirty: true,
                              })
                            }
                          />
                          <FormDmyDateInput
                            form={form}
                            name="signatures.approvedByDate"
                            label="Approved by date"
                            placeholder="DD/MM/YYYY"
                            required
                          />
                          <InvoiceRoleSignControl
                            label="Approved by"
                            imageUrl={approvedBySignUrl}
                            canSign={canSignApprovedBy}
                            onSigned={(url) =>
                              setValue("signatures.approvedBySignatureImageUrl", url, {
                                shouldDirty: true,
                              })
                            }
                            onCleared={() =>
                              setValue("signatures.approvedBySignatureImageUrl", "", {
                                shouldDirty: true,
                              })
                            }
                          />
                        </div>
                      </div>
                    </section>
                  </AccordionContent>
                </AccordionItem>

              </Accordion>

              <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-10 sm:flex-row sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="ghost" asChild>
                    <Link to="/billing">Cancel</Link>
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={savingDraft}
                    onClick={() => void onSaveDraft()}
                  >
                    {savingDraft
                      ? "Saving…"
                      : savedDraftId
                        ? "Update draft"
                        : "Save draft"}
                  </Button>
                  {savedDraftId ? (
                    <span className="text-xs text-stone-500">
                      Lily draft{" "}
                      <span className="font-mono text-stone-700">
                        #{savedDraftId}
                      </span>
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2 sm:justify-end">
                  {isIssuedInvoice && taxInvoiceDetailHref ? (
                    <Button
                      type="button"
                      asChild
                      className="bg-[#D49A42] text-white hover:bg-[#b8822f]"
                    >
                      <Link to={taxInvoiceDetailHref}>View detail</Link>
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      disabled={submitDisabled}
                      className="bg-[#D49A42] text-white hover:bg-[#b8822f]"
                    >
                      {formState.isSubmitting
                        ? "Saving draft…"
                        : "Review & issue"}
                    </Button>
                  )}
                </div>
              </div>
            </form>
          </Form>
        </ScrollArea>

        <aside className="hidden min-h-0 xl:flex xl:flex-col h-full max-h-full overflow-hidden">
          <div className="flex h-full min-h-0 flex-1 flex-col gap-3 overflow-hidden">
            <div className="shrink-0 border-l-4 border-[#D49A42] pl-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-500">
                Live preview
              </p>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-stone-600">
                Updates as you type. Click anywhere on the invoice to jump to
                the matching fields.
              </p>
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-gradient-to-b from-stone-50 via-white to-stone-100/80 p-3 shadow-md ring-1 ring-stone-950/4">
              <div className="min-h-0 flex-1 overflow-x-auto overflow-y-auto rounded-xl bg-stone-100/60 p-2 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-stone-300/90">
                <InvoicePreview
                  data={formSnapshot}
                  plainReceipt={receiptVariant.id === "customer"}
                  embedded
                  interactive
                  onNavigate={scrollToInvoiceField}
                  minLineRows={2}
                  className="mx-auto min-h-0 max-w-[820px] shadow-lg"
                />
              </div>
            </div>
          </div>
        </aside>
      </div>

      <div className="rounded-2xl border border-stone-200/90 bg-gradient-to-b from-stone-50 to-white p-4 shadow-sm ring-1 ring-stone-950/4 xl:hidden">
        <div className="mb-3 border-l-4 border-[#D49A42] pl-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-500">
            Live preview
          </p>
          <p className="mt-1 text-sm text-stone-600">
            Tap the invoice to jump to fields.
          </p>
        </div>
        <div className="max-h-[min(560px,72vh)] overflow-x-auto overflow-y-auto rounded-xl border border-stone-200/80 bg-stone-100/70 p-2 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-stone-300/90">
          <InvoicePreview
            data={formSnapshot}
            plainReceipt={receiptVariant.id === "customer"}
            embedded
            interactive
            onNavigate={scrollToInvoiceField}
            minLineRows={2}
            className="mx-auto min-h-0 max-w-[820px] shadow-md"
          />
        </div>
      </div>

      <Dialog
        open={previewOpen}
        onOpenChange={(open) => {
          if (!open) {
            closePreview();
          }
        }}
      >
        <DialogContent className="flex max-h-[min(92vh,900px)] w-full max-w-[min(960px,calc(100vw-1.5rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(960px,calc(100vw-2rem))]">
          <DialogHeader className="shrink-0 space-y-1 border-b border-stone-200 px-4 py-3 text-left sm:px-6">
            <DialogTitle>Review tax invoice</DialogTitle>
            <DialogDescription>
              {savedDraftId != null ? (
                <span className="font-mono text-stone-800">
                  draft #{savedDraftId}
                </span>
              ) : null}
              {savedDraftId != null ? " · " : null}
              Check the layout below, then confirm to issue the tax invoice.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto bg-stone-100 px-3 py-4 sm:px-6">
            {previewValues ? (
              <InvoicePreview
                id="tax-invoice-form-dialog-preview"
                data={previewValues}
                plainReceipt={receiptVariant.id === "customer"}
                className="shadow-lg"
                minLineRows={2}
              />
            ) : null}
          </div>
          <DialogFooter className="shrink-0 gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 sm:px-6">
            <Button
              type="button"
              variant="outline"
              disabled={issuing}
              onClick={closePreview}
            >
              Back to edit
            </Button>
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => {
                const title =
                  previewValues?.document?.taxInvoiceNumber?.trim() || "Tax Invoice";
                printInvoiceDocument("tax-invoice-form-dialog-preview", title);
              }}
            >
              <Printer className="size-4" />
              Print
            </Button>
            <Button
              type="button"
              className="bg-[#D49A42] text-white hover:bg-[#b8822f]"
              disabled={issuing || !previewValues}
              onClick={() => void onConfirmIssue()}
            >
              {issuing
                ? "Issuing…"
                : previewForceIssue
                  ? "Confirm & force issue invoice"
                  : "Confirm & issue invoice"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TaxInvoiceValidationIssuesDialog
        open={validationIssueDialogOpen}
        onOpenChange={setValidationIssueDialogOpen}
        lines={validationIssueLines}
      />

      <InvoiceIssueRequirementsDialog
        open={issueRequirementsDialogOpen}
        onOpenChange={setIssueRequirementsDialogOpen}
        lines={issueRequirementLines}
        documentLabel={isReceiptSnapshotFlow ? "receipt" : "invoice"}
        onForceIssue={
          canForceIssue && forceCandidateValues
            ? () => void runPreviewFlow(forceCandidateValues, true)
            : undefined
        }
      />

      <InvoicePrefixManagerDialog
        open={prefixManagerOpen}
        onOpenChange={setPrefixManagerOpen}
      />
    </div>
  );
}
