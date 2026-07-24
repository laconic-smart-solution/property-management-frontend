import { zodResolver } from "@hookform/resolvers/zod";
import { usePermissionAuthorization } from "@repo/admin-access";
import {
  Button,
  Checkbox,
  Form,
  FormSelect,
  FormTextInput,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  showToast,
  Textarea,
  useForm,
  type FormSelectOption,
} from "@repo/ui";
import { useMutation } from "@tanstack/react-query";
import { cn } from "@property-management/lib/cn";
import { PageHeader } from "@property-management/components/PageHeader";
import {
  projectFormSchema,
  type ProjectFormValues,
} from "@property-management/features/projects/schemas/project-form.schema";
import { PRTY_PERM } from "@property-management/lib/prty-permission-codes";
import { getApiErrorMessage } from "@property-management/lib/get-api-error-message";
import { usePrtyCities } from "@property-management/shared/queries/prty-geo.query";
import {
  useCreatePrtyProjectNested,
} from "@property-management/shared/queries/prty-project.query";
import { usePrtyUnitTypes } from "@property-management/shared/queries/prty-unit-type.query";
import { generateAiFloorLayout } from "@property-management/features/floor-plan/generate-ai-floor-layout";
import { prtyProjectSetupAiService } from "@property-management/shared/services/prty-project-setup-ai.service";
import type {
  BuildingStatusDto,
  FloorStatusDto,
  PrtyCityDto,
  PrtyNestedBuildingPayload,
  PrtyProjectNestedCreateRequest,
  PrtyProjectSetupAiChatMessage,
  PrtyProjectSetupAiChatResponse,
  PrtyProjectSetupSuggestedStructure,
  PrtyUnitTypeDto,
  UnitStatusDto,
} from "@property-management/shared/types/prty-api.types";
import { createRandomId } from "@repo/utils";
import { ChevronRight, Loader2, Send, Sparkles } from "lucide-react";
import { formatStatusLabel } from "@property-management/components/StatusBadge";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

const TIMEZONE_OPTIONS: FormSelectOption[] = [
  { value: "Asia/Bangkok", label: "Asia/Bangkok" },
  { value: "Asia/Singapore", label: "Asia/Singapore" },
  { value: "Asia/Taipei", label: "Asia/Taipei" },
  { value: "UTC", label: "UTC" },
];

const STATUS_OPTIONS: FormSelectOption[] = [
  { value: "ACTIVE", label: formatStatusLabel("ACTIVE") },
  { value: "MAINTENANCE", label: formatStatusLabel("MAINTENANCE") },
  { value: "CLOSED", label: formatStatusLabel("CLOSED") },
];

const BUILDING_STATUS_OPTIONS: FormSelectOption[] = [
  { value: "ACTIVE", label: formatStatusLabel("ACTIVE") },
  { value: "CLOSED", label: formatStatusLabel("CLOSED") },
];

const FLOOR_STATUS_OPTIONS: FormSelectOption[] = [
  { value: "ACTIVE", label: formatStatusLabel("ACTIVE") },
  { value: "RESTRICTED", label: formatStatusLabel("RESTRICTED") },
  { value: "CLOSED", label: formatStatusLabel("CLOSED") },
];

const UNIT_STATUS_OPTIONS: FormSelectOption[] = [
  { value: "AVAILABLE", label: formatStatusLabel("AVAILABLE") },
  { value: "ON_HOLD", label: formatStatusLabel("ON_HOLD") },
  { value: "OCCUPIED", label: formatStatusLabel("OCCUPIED") },
  { value: "MAINTENANCE", label: formatStatusLabel("MAINTENANCE") },
  { value: "DISABLED", label: formatStatusLabel("DISABLED") },
];

type WizardStep = "basics" | "structure" | "review";

type UnitDraftRow = {
  id: string;
  unitTypeId: number;
  code: string;
  name: string;
  layout: string;
  capacity: string;
  totalAreaSqm: string;
  pricePerMinute: string;
  pricePerMonth: string;
  pricePerYear: string;
  depositPricePerDay: string;
  rentable: boolean;
  bookable: boolean;
  needApproval: boolean;
  facility: boolean;
  status: UnitStatusDto;
};

type FloorDraftRow = {
  id: string;
  floorNumber: string;
  displayName: string;
  layout: string;
  totalAreaSqm: string;
  width: string;
  length: string;
  status: FloorStatusDto;
  units: UnitDraftRow[];
};

type BuildingDraftRow = {
  id: string;
  code: string;
  name: string;
  addressLine1: string;
  addressLine2: string;
  totalAreaSqm: string;
  status: BuildingStatusDto;
  floors: FloorDraftRow[];
};

function newId(): string {
  return createRandomId();
}

function defaultUnitRow(fallbackUnitTypeId: number): UnitDraftRow {
  return {
    id: newId(),
    unitTypeId: fallbackUnitTypeId,
    code: "",
    name: "",
    layout: "",
    capacity: "",
    totalAreaSqm: "",
    pricePerMinute: "",
    pricePerMonth: "",
    pricePerYear: "",
    depositPricePerDay: "",
    rentable: true,
    bookable: true,
    needApproval: false,
    facility: false,
    status: "AVAILABLE",
  };
}

function optionalMoneyPayload(value: string): number | undefined {
  const trimmed = value.trim();
  if (trimmed === "") return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function defaultFloorRow(fallbackUnitTypeId: number): FloorDraftRow {
  return {
    id: newId(),
    floorNumber: "1",
    displayName: "Floor 1",
    layout: "",
    totalAreaSqm: "",
    width: "",
    length: "",
    status: "ACTIVE",
    units: [defaultUnitRow(fallbackUnitTypeId)],
  };
}

function defaultBuildingRow(fallbackUnitTypeId: number): BuildingDraftRow {
  return {
    id: newId(),
    code: "",
    name: "",
    addressLine1: "",
    addressLine2: "",
    totalAreaSqm: "",
    status: "ACTIVE",
    floors: [defaultFloorRow(fallbackUnitTypeId)],
  };
}

function parseBuildingStatus(s: string | null | undefined): BuildingStatusDto {
  const u = s?.trim().toUpperCase();
  return u === "CLOSED" ? "CLOSED" : "ACTIVE";
}

function parseFloorStatus(s: string | null | undefined): FloorStatusDto {
  const u = s?.trim().toUpperCase();
  if (u === "RESTRICTED" || u === "CLOSED") return u;
  return "ACTIVE";
}

function parseUnitStatus(s: string | null | undefined): UnitStatusDto {
  const u = s?.trim().toUpperCase();
  const allowed: UnitStatusDto[] = [
    "AVAILABLE",
    "ON_HOLD",
    "OCCUPIED",
    "MAINTENANCE",
    "DISABLED",
  ];
  if (u && allowed.includes(u as UnitStatusDto)) return u as UnitStatusDto;
  return "AVAILABLE";
}

function parseProjectStatus(s: string | null | undefined): ProjectFormValues["status"] {
  const u = s?.trim().toUpperCase();
  if (u === "MAINTENANCE" || u === "CLOSED") return u;
  return "ACTIVE";
}

function normalizeUnitTypeKey(raw: string | null | undefined): string {
  return (raw ?? "").trim().toUpperCase().replace(/\s+/g, "_");
}

function resolveUnitTypeId(
  unitTypes: PrtyUnitTypeDto[],
  aiType: string | null | undefined,
): number | undefined {
  const key = normalizeUnitTypeKey(aiType);
  if (!key) return undefined;
  for (const t of unitTypes) {
    if (t.id == null || !t.type) continue;
    if (normalizeUnitTypeKey(t.type) === key) return t.id;
  }
  return undefined;
}

function resolveCityId(
  cities: PrtyCityDto[],
  cityId: number | null | undefined,
  cityName: string | null | undefined,
): number | undefined {
  if (cityId != null && cities.some((c) => c.id === cityId)) {
    return cityId;
  }
  const name = cityName?.trim().toLowerCase();
  if (!name) return undefined;
  const hit = cities.find((c) => c.name?.trim().toLowerCase() === name);
  return hit?.id;
}

function structureFromAi(
  structure: PrtyProjectSetupSuggestedStructure,
  unitTypes: PrtyUnitTypeDto[],
): BuildingDraftRow[] {
  const fallbackTypeId = unitTypes.find((t) => t.id != null)?.id ?? 0;
  const buildings = structure.buildings ?? [];
  if (buildings.length === 0) {
    return [defaultBuildingRow(fallbackTypeId)];
  }
  return buildings.map((b) => {
    const floorsRaw = b.floors ?? [];
    const floors: FloorDraftRow[] =
      floorsRaw.length === 0
        ? [defaultFloorRow(fallbackTypeId)]
        : floorsRaw.map((f) => {
            const unitsRaw = f.units ?? [];
            const units: UnitDraftRow[] =
              unitsRaw.length === 0
                ? [defaultUnitRow(fallbackTypeId)]
                : unitsRaw.map((u) => {
                    const tid = resolveUnitTypeId(unitTypes, u.unitType) ?? fallbackTypeId;
                    return {
                      id: newId(),
                      unitTypeId: tid,
                      code: u.code ?? "",
                      name: u.name ?? "",
                      layout: "",
                      capacity: u.capacity != null ? String(u.capacity) : "",
                      totalAreaSqm: "",
                      pricePerMinute: "",
                      pricePerMonth: "",
                      pricePerYear: "",
                      depositPricePerDay: "",
                      rentable: true,
                      bookable: true,
                      needApproval: false,
                      facility: false,
                      status: parseUnitStatus(u.status),
                    };
                  });
            return {
              id: newId(),
              floorNumber:
                f.floorNumber != null && Number.isFinite(f.floorNumber) ? String(f.floorNumber) : "1",
              displayName: f.displayName?.trim() ? f.displayName : "Floor",
              layout: "",
              totalAreaSqm: "",
              width: "",
              length: "",
              status: parseFloorStatus(f.status),
              units,
            };
          });
    return {
      id: newId(),
      code: b.code ?? "",
      name: b.name ?? "",
      addressLine1: b.addressLine1 ?? "",
      addressLine2: b.addressLine2 ?? "",
      totalAreaSqm: "",
      status: parseBuildingStatus(b.status),
      floors,
    };
  });
}

function validateStructure(buildings: BuildingDraftRow[]): string | null {
  for (const b of buildings) {
    if (!b.code.trim() || !b.name.trim()) {
      return "Each building needs a code and name.";
    }
    for (const f of b.floors) {
      const fn = Number(f.floorNumber);
      if (!Number.isFinite(fn) || f.displayName.trim() === "") {
        return "Each floor needs a valid floor number and display name.";
      }
      for (const u of f.units) {
        if (!u.unitTypeId || !u.code.trim() || !u.name.trim()) {
          return "Each unit needs a type, code, and name.";
        }
      }
    }
  }
  return null;
}

function toNestedPayload(
  basics: ProjectFormValues,
  buildings: BuildingDraftRow[],
  unitTypes: PrtyUnitTypeDto[],
): PrtyProjectNestedCreateRequest {
  return {
    project: {
      name: basics.name.trim(),
      cityId: basics.cityId,
      timezone: basics.timezone,
      status: basics.status,
    },
    buildings: buildings.map(
      (b): PrtyNestedBuildingPayload => ({
        code: b.code.trim(),
        name: b.name.trim(),
        addressLine1: b.addressLine1.trim() || undefined,
        addressLine2: b.addressLine2.trim() || undefined,
        totalAreaSqm:
          b.totalAreaSqm.trim() === "" ? undefined : Number(b.totalAreaSqm),
        status: b.status,
        floors: b.floors.map((f) => {
          const layoutUnits = f.units.map((u) => ({
            code: u.code.trim(),
            name: u.name.trim(),
            unitTypeId: u.unitTypeId,
            capacity:
              u.capacity.trim() === "" ? 1 : Math.max(1, Number(u.capacity) || 1),
            pricePerMinute:
              u.pricePerMinute.trim() === ""
                ? undefined
                : Number(u.pricePerMinute),
            pricePerMonth: optionalMoneyPayload(u.pricePerMonth),
            pricePerYear: optionalMoneyPayload(u.pricePerYear),
            depositPricePerDay: optionalMoneyPayload(u.depositPricePerDay),
            bookable: u.bookable,
            rentable: u.rentable,
            needApproval: u.needApproval,
            facility: u.facility,
            status: u.status,
          }));

          const generated =
            f.layout.trim() === "" && layoutUnits.length > 0
              ? generateAiFloorLayout(layoutUnits, unitTypes, {
                  shuffle: true,
                  seed: `nested-${b.id}-${f.id}-${Date.now()}`,
                })
              : null;

          return {
            floorNumber: Number(f.floorNumber),
            displayName: f.displayName.trim(),
            layout: f.layout.trim() || generated?.layout,
            totalAreaSqm:
              f.totalAreaSqm.trim() === ""
                ? generated?.totalAreaSqm
                : Number(f.totalAreaSqm),
            width:
              f.width.trim() === "" ? generated?.width : Number(f.width),
            length:
              f.length.trim() === "" ? generated?.length : Number(f.length),
            status: f.status,
            units: f.units.map((u, unitIdx) => ({
              unitTypeId: u.unitTypeId,
              code: u.code.trim(),
              name: u.name.trim(),
              layout:
                u.layout.trim() || generated?.units[unitIdx]?.layout || undefined,
              capacity: u.capacity.trim() === "" ? undefined : Number(u.capacity),
              totalAreaSqm:
                u.totalAreaSqm.trim() === ""
                  ? generated?.units[unitIdx]?.totalAreaSqm
                  : Number(u.totalAreaSqm),
              pricePerMinute:
                u.pricePerMinute.trim() === ""
                  ? undefined
                  : Number(u.pricePerMinute),
              promoPrice: null,
              pricePerMonth: optionalMoneyPayload(u.pricePerMonth),
              pricePerYear: optionalMoneyPayload(u.pricePerYear),
              depositPricePerDay: optionalMoneyPayload(u.depositPricePerDay),
              minimumReservationTimeHours: undefined,
              availableFromTime: undefined,
              availableToTime: undefined,
              rentable: u.rentable,
              bookable: u.bookable,
              needApproval: u.needApproval,
              facility: u.facility,
              status: u.status,
            })),
          };
        }),
      }),
    ),
  };
}

export function ProjectCreateWithAiPage() {
  const navigate = useNavigate();
  const { hasPermission, isLoading: permLoading } = usePermissionAuthorization();

  const cities = usePrtyCities();
  const unitTypesQ = usePrtyUnitTypes();
  const nestedCreate = useCreatePrtyProjectNested();

  const [step, setStep] = useState<WizardStep>("basics");
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<PrtyProjectSetupAiChatMessage[]>([]);
  const [lastAi, setLastAi] = useState<PrtyProjectSetupAiChatResponse | null>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });
  }, [chatMessages]);

  const fallbackUnitTypeId = useMemo(
    () => unitTypesQ.data?.find((t) => t.id != null)?.id ?? 0,
    [unitTypesQ.data],
  );

  const [buildings, setBuildings] = useState<BuildingDraftRow[]>(() => [
    defaultBuildingRow(0),
  ]);

  const cityOptions = useMemo((): FormSelectOption[] => {
    return (cities.data ?? [])
      .filter((c) => c.id != null)
      .map((c) => ({
        value: String(c.id),
        label: [c.name, c.countryName].filter(Boolean).join(", ") || `City ${c.id}`,
      }));
  }, [cities.data]);

  const unitTypeOptions = useMemo((): FormSelectOption[] => {
    return (unitTypesQ.data ?? [])
      .filter((t) => t.id != null)
      .map((t) => ({
        value: String(t.id),
        label: t.type?.trim() ? t.type : `Type #${t.id}`,
      }));
  }, [unitTypesQ.data]);

  const unitTypeLabel = useCallback(
    (unitTypeId: number) => {
      const t = unitTypesQ.data?.find((row) => row.id === unitTypeId);
      if (t?.type?.trim()) return t.type.trim();
      if (t?.id != null) return `Type #${t.id}`;
      return unitTypeId > 0 ? `Type #${unitTypeId}` : "—";
    },
    [unitTypesQ.data],
  );

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: {
      name: "",
      cityId: 0,
      timezone: "Asia/Bangkok",
      status: "ACTIVE",
    },
  });

  const didSyncCity = useRef(false);
  useEffect(() => {
    if (didSyncCity.current) return;
    const firstId = cities.data?.find((c) => c.id != null)?.id ?? 0;
    if (firstId <= 0) return;
    didSyncCity.current = true;
    if (form.getValues("cityId") === 0) {
      form.setValue("cityId", firstId);
    }
  }, [cities.data, form]);

  const didSyncUnitTypes = useRef(false);
  useEffect(() => {
    if (didSyncUnitTypes.current || fallbackUnitTypeId <= 0) return;
    didSyncUnitTypes.current = true;
    setBuildings((prev) =>
      prev.map((b) => ({
        ...b,
        floors: b.floors.map((f) => ({
          ...f,
          units: f.units.map((u) =>
            u.unitTypeId <= 0 ? { ...u, unitTypeId: fallbackUnitTypeId } : u,
          ),
        })),
      })),
    );
  }, [fallbackUnitTypeId]);

  const aiChat = useMutation({
    mutationFn: prtyProjectSetupAiService.chat,
    onError: (e: unknown) => {
      showToast.error({
        title: "AI request failed",
        description: getApiErrorMessage(e),
      });
    },
  });

  const buildClientContext = useCallback(() => {
    return JSON.stringify({
      step,
      cities: (cities.data ?? [])
        .filter((c) => c.id != null)
        .map((c) => ({
          id: c.id,
          name: c.name,
          countryName: c.countryName,
        })),
      unitTypes: (unitTypesQ.data ?? [])
        .filter((t) => t.id != null)
        .map((t) => ({ id: t.id, type: t.type })),
      draft: {
        basics: form.getValues(),
        buildings,
      },
    });
  }, [step, cities.data, unitTypesQ.data, buildings, form]);

  const sendChat = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || aiChat.isPending) return;
      const userMsg: PrtyProjectSetupAiChatMessage = { role: "USER", content: trimmed };
      const nextThread = [...chatMessages, userMsg];
      setChatMessages(nextThread);
      setChatInput("");
      try {
        const res = await aiChat.mutateAsync({
          messages: nextThread,
          clientContext: buildClientContext(),
        });
        setChatMessages([...nextThread, { role: "ASSISTANT", content: res.reply }]);
        setLastAi(res);
      } catch {
        setChatMessages((m) => m.slice(0, -1));
      }
    },
    [aiChat, chatMessages, buildClientContext],
  );

  const applyBasics = useCallback(() => {
    const sb = lastAi?.suggestedBasics;
    if (!sb) return;
    const cur = form.getValues();
    const cityId =
      resolveCityId(cities.data ?? [], sb.cityId ?? undefined, sb.cityName ?? undefined) ??
      cur.cityId;
    form.reset({
      name: sb.name?.trim() || cur.name,
      cityId: cityId > 0 ? cityId : cur.cityId,
      timezone: sb.timezone?.trim() || cur.timezone,
      status: parseProjectStatus(sb.status ?? undefined),
    });
    showToast.success({ title: "Applied basics from assistant" });
  }, [lastAi, form, cities.data]);

  const applyStructure = useCallback(() => {
    const st = lastAi?.suggestedStructure;
    if (!st?.buildings?.length) return;
    const hasMeaningfulData = buildings.some(
      (b) =>
        b.code.trim() !== "" ||
        b.name.trim() !== "" ||
        b.addressLine1.trim() !== "" ||
        b.addressLine2.trim() !== "" ||
        b.floors.some((f) => f.units.some((u) => u.code.trim() !== "" || u.name.trim() !== "")),
    );
    if (
      hasMeaningfulData &&
      !window.confirm("Replace your current buildings / floors / units with the AI draft?")
    ) {
      return;
    }
    setBuildings(structureFromAi(st, unitTypesQ.data ?? []));
    showToast.success({ title: "Merged structure from assistant" });
  }, [lastAi, buildings, unitTypesQ.data]);

  const onContinueFromBasics = () => {
    void form.handleSubmit(() => setStep("structure"))();
  };

  const onContinueFromStructure = () => {
    const err = validateStructure(buildings);
    if (err) {
      showToast.error({ title: "Check structure", description: err });
      return;
    }
    setStep("review");
  };

  const onCreateAll = async () => {
    const basics = form.getValues();
    const err = validateStructure(buildings);
    if (err) {
      showToast.error({ title: "Check structure", description: err });
      setStep("structure");
      return;
    }
    const payload = toNestedPayload(basics, buildings, unitTypesQ.data ?? []);
    try {
      const created = await nestedCreate.mutateAsync(payload);
      if (created.id != null) {
        navigate(`/properties/${String(created.id)}`);
      }
    } catch (e: unknown) {
      showToast.error({
        title: "Could not create property",
        description: getApiErrorMessage(e),
      });
    }
  };

  if (!permLoading && !hasPermission(PRTY_PERM.projectCreate)) {
    return <Navigate to="/properties" replace />;
  }

  const steps: { id: WizardStep; label: string }[] = [
    { id: "basics", label: "Project basics" },
    { id: "structure", label: "Buildings & floors" },
    { id: "review", label: "Review" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Properties", to: "/home?module=property-management" },
          { label: "AI Property Assistant" },
        ]}
        title="AI Property Assistant"
      />

      <div className="flex flex-col gap-6 xl:flex-row xl:items-stretch">
        <div className="min-w-0 min-h-0 flex-1 space-y-6">
          <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-4">
            {steps.map((s, idx) => (
              <div
                key={s.id}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium",
                  step === s.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-stone-200 bg-white text-stone-600",
                )}
              >
                <span className="flex size-6 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold text-stone-700">
                  {idx + 1}
                </span>
                {s.label}
              </div>
            ))}
          </div>

          {step === "basics" ? (
            <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-stone-900">Project basics</h2>
              <p className="mt-1 text-sm text-stone-500">
                Name, location, and status. Use the assistant to suggest values.
              </p>
              <Form {...form}>
                <div className="mt-6 space-y-4">
                  <FormTextInput
                    form={form}
                    name="name"
                    label="Project name"
                    required
                    placeholder="e.g. Zenic Tower"
                  />
                  <FormSelect
                    form={form}
                    name="cityId"
                    label="City"
                    required
                    valueType="number"
                    placeholder={cities.isPending ? "Loading cities…" : "Select city"}
                    options={cityOptions}
                    disabled={cities.isPending || cityOptions.length === 0}
                  />
                  <FormSelect
                    form={form}
                    name="timezone"
                    label="Timezone"
                    required
                    options={TIMEZONE_OPTIONS}
                  />
                  <FormSelect
                    form={form}
                    name="status"
                    label="Status"
                    required
                    options={STATUS_OPTIONS}
                  />
                </div>
              </Form>
              <div className="mt-8 flex flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" asChild>
                  <Link to="/properties">Cancel</Link>
                </Button>
                <Button type="button" onClick={() => void onContinueFromBasics()}>
                  Continue to buildings
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          ) : null}

          {step === "structure" ? (
            <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-stone-900">Buildings, floors & units</h2>
                  <p className="mt-1 text-sm text-stone-500">
                    Edit the hierarchy before review. Floor plan layouts are generated automatically when you create.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setBuildings((b) => [...b, defaultBuildingRow(fallbackUnitTypeId)])
                  }
                >
                  Add building
                </Button>
              </div>

              <div className="mt-6 space-y-8">
                {buildings.map((b, bi) => (
                  <div
                    key={b.id}
                    className="rounded-lg border border-stone-200 bg-stone-50/50 p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-stone-800">Building {bi + 1}</p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        disabled={buildings.length <= 1}
                        onClick={() =>
                          setBuildings((prev) => prev.filter((x) => x.id !== b.id))
                        }
                      >
                        Remove building
                      </Button>
                    </div>
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <div>
                        <Label>Code</Label>
                        <Input
                          value={b.code}
                          onChange={(e) => {
                            const v = e.target.value;
                            setBuildings((prev) =>
                              prev.map((x) => (x.id === b.id ? { ...x, code: v } : x)),
                            );
                          }}
                          placeholder="B1"
                        />
                      </div>
                      <div>
                        <Label>Name</Label>
                        <Input
                          value={b.name}
                          onChange={(e) => {
                            const v = e.target.value;
                            setBuildings((prev) =>
                              prev.map((x) => (x.id === b.id ? { ...x, name: v } : x)),
                            );
                          }}
                          placeholder="Ocean Tower"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Label>Address line 1</Label>
                        <Input
                          value={b.addressLine1}
                          onChange={(e) => {
                            const v = e.target.value;
                            setBuildings((prev) =>
                              prev.map((x) => (x.id === b.id ? { ...x, addressLine1: v } : x)),
                            );
                          }}
                        />
                      </div>
                      <div>
                        <Label>Building status</Label>
                        <Select
                          value={b.status}
                          onValueChange={(v) => {
                            setBuildings((prev) =>
                              prev.map((x) =>
                                x.id === b.id ? { ...x, status: v as BuildingStatusDto } : x,
                              ),
                            );
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {BUILDING_STATUS_OPTIONS.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="mt-6 space-y-4 border-t border-stone-200 pt-4">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-stone-700">Floors</p>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setBuildings((prev) =>
                              prev.map((x) =>
                                x.id === b.id
                                  ? {
                                      ...x,
                                      floors: [...x.floors, defaultFloorRow(fallbackUnitTypeId)],
                                    }
                                  : x,
                              ),
                            )
                          }
                        >
                          Add floor
                        </Button>
                      </div>
                      {b.floors.map((f, fi) => (
                        <div key={f.id} className="rounded-md border border-stone-200 bg-white p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium text-stone-600">Floor {fi + 1}</p>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="text-destructive"
                              disabled={b.floors.length <= 1}
                              onClick={() =>
                                setBuildings((prev) =>
                                  prev.map((x) =>
                                    x.id === b.id
                                      ? { ...x, floors: x.floors.filter((fl) => fl.id !== f.id) }
                                      : x,
                                  ),
                                )
                              }
                            >
                              Remove floor
                            </Button>
                          </div>
                          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
                            <div className="space-y-1.5 sm:col-span-2 sm:min-w-0">
                              <Label className="text-xs font-medium text-stone-700">Floor #</Label>
                              <Input
                                className="h-9 w-full"
                                type="number"
                                value={f.floorNumber}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setBuildings((prev) =>
                                    prev.map((x) =>
                                      x.id === b.id
                                        ? {
                                            ...x,
                                            floors: x.floors.map((fl) =>
                                              fl.id === f.id ? { ...fl, floorNumber: v } : fl,
                                            ),
                                          }
                                        : x,
                                    ),
                                  );
                                }}
                              />
                            </div>
                            <div className="space-y-1.5 sm:col-span-7 sm:min-w-0">
                              <Label className="text-xs font-medium text-stone-700">Display name</Label>
                              <Input
                                className="h-9 w-full"
                                value={f.displayName}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setBuildings((prev) =>
                                    prev.map((x) =>
                                      x.id === b.id
                                        ? {
                                            ...x,
                                            floors: x.floors.map((fl) =>
                                              fl.id === f.id ? { ...fl, displayName: v } : fl,
                                            ),
                                          }
                                        : x,
                                    ),
                                  );
                                }}
                              />
                            </div>
                            <div className="space-y-1.5 sm:col-span-3 sm:min-w-0">
                              <Label className="text-xs font-medium text-stone-700">Floor status</Label>
                              <Select
                                value={f.status}
                                onValueChange={(v) => {
                                  setBuildings((prev) =>
                                    prev.map((x) =>
                                      x.id === b.id
                                        ? {
                                            ...x,
                                            floors: x.floors.map((fl) =>
                                              fl.id === f.id
                                                ? { ...fl, status: v as FloorStatusDto }
                                                : fl,
                                            ),
                                          }
                                        : x,
                                    ),
                                  );
                                }}
                              >
                                <SelectTrigger className="h-9 w-full">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {FLOOR_STATUS_OPTIONS.map((o) => (
                                    <SelectItem key={o.value} value={o.value}>
                                      {o.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          <div className="mt-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
                                Units
                              </p>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setBuildings((prev) =>
                                    prev.map((x) =>
                                      x.id === b.id
                                        ? {
                                            ...x,
                                            floors: x.floors.map((fl) =>
                                              fl.id === f.id
                                                ? {
                                                    ...fl,
                                                    units: [
                                                      ...fl.units,
                                                      defaultUnitRow(fallbackUnitTypeId),
                                                    ],
                                                  }
                                                : fl,
                                            ),
                                          }
                                        : x,
                                    ),
                                  )
                                }
                              >
                                Add unit
                              </Button>
                            </div>
                            {f.units.map((u) => (
                              <div
                                key={u.id}
                                className="grid gap-3 rounded-lg border border-stone-100 bg-stone-50/80 p-3 md:grid-cols-12"
                              >
                                <div className="space-y-1.5 min-w-0 md:col-span-3">
                                  <Label className="text-xs font-medium text-stone-700">Type</Label>
                                  <Select
                                    value={String(u.unitTypeId)}
                                    onValueChange={(v) => {
                                      const id = Number(v);
                                      setBuildings((prev) =>
                                        prev.map((bx) =>
                                          bx.id === b.id
                                            ? {
                                                ...bx,
                                                floors: bx.floors.map((fl) =>
                                                  fl.id === f.id
                                                    ? {
                                                        ...fl,
                                                        units: fl.units.map((ux) =>
                                                          ux.id === u.id
                                                            ? { ...ux, unitTypeId: id }
                                                            : ux,
                                                        ),
                                                      }
                                                    : fl,
                                                ),
                                              }
                                            : bx,
                                        ),
                                      );
                                    }}
                                  >
                                    <SelectTrigger className="h-9 w-full">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {unitTypeOptions.map((o) => (
                                        <SelectItem key={o.value} value={o.value}>
                                          {o.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-1.5 min-w-0 md:col-span-3">
                                  <Label className="text-xs font-medium text-stone-700">Code</Label>
                                  <Input
                                    className="h-9 w-full"
                                    value={u.code}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      setBuildings((prev) =>
                                        prev.map((bx) =>
                                          bx.id === b.id
                                            ? {
                                                ...bx,
                                                floors: bx.floors.map((fl) =>
                                                  fl.id === f.id
                                                    ? {
                                                        ...fl,
                                                        units: fl.units.map((ux) =>
                                                          ux.id === u.id ? { ...ux, code: v } : ux,
                                                        ),
                                                      }
                                                    : fl,
                                                ),
                                              }
                                            : bx,
                                        ),
                                      );
                                    }}
                                  />
                                </div>
                                <div className="space-y-1.5 min-w-0 md:col-span-3">
                                  <Label className="text-xs font-medium text-stone-700">Name</Label>
                                  <Input
                                    className="h-9 w-full"
                                    value={u.name}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      setBuildings((prev) =>
                                        prev.map((bx) =>
                                          bx.id === b.id
                                            ? {
                                                ...bx,
                                                floors: bx.floors.map((fl) =>
                                                  fl.id === f.id
                                                    ? {
                                                        ...fl,
                                                        units: fl.units.map((ux) =>
                                                          ux.id === u.id ? { ...ux, name: v } : ux,
                                                        ),
                                                      }
                                                    : fl,
                                                ),
                                              }
                                            : bx,
                                        ),
                                      );
                                    }}
                                  />
                                </div>
                                <div className="space-y-1.5 min-w-0 md:col-span-3">
                                  <Label className="text-xs font-medium text-stone-700">Status</Label>
                                  <Select
                                    value={u.status}
                                    onValueChange={(v) => {
                                      setBuildings((prev) =>
                                        prev.map((bx) =>
                                          bx.id === b.id
                                            ? {
                                                ...bx,
                                                floors: bx.floors.map((fl) =>
                                                  fl.id === f.id
                                                    ? {
                                                        ...fl,
                                                        units: fl.units.map((ux) =>
                                                          ux.id === u.id
                                                            ? { ...ux, status: v as UnitStatusDto }
                                                            : ux,
                                                        ),
                                                      }
                                                    : fl,
                                                ),
                                              }
                                            : bx,
                                        ),
                                      );
                                    }}
                                  >
                                    <SelectTrigger className="h-9 w-full">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {UNIT_STATUS_OPTIONS.map((o) => (
                                        <SelectItem key={o.value} value={o.value}>
                                          {o.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-3 border-t border-stone-200/90 pt-3 md:col-span-12">
                                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                                    <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-700">
                                      <Checkbox
                                        checked={u.rentable}
                                        onCheckedChange={(c) => {
                                          setBuildings((prev) =>
                                            prev.map((bx) =>
                                              bx.id === b.id
                                                ? {
                                                    ...bx,
                                                    floors: bx.floors.map((fl) =>
                                                      fl.id === f.id
                                                        ? {
                                                            ...fl,
                                                            units: fl.units.map((ux) =>
                                                              ux.id === u.id
                                                                ? {
                                                                    ...ux,
                                                                    rentable: c === true,
                                                                  }
                                                                : ux,
                                                            ),
                                                          }
                                                        : fl,
                                                    ),
                                                  }
                                                : bx,
                                            ),
                                          );
                                        }}
                                      />
                                      Rentable
                                    </label>
                                    <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-700">
                                      <Checkbox
                                        checked={u.bookable}
                                        onCheckedChange={(c) => {
                                          setBuildings((prev) =>
                                            prev.map((bx) =>
                                              bx.id === b.id
                                                ? {
                                                    ...bx,
                                                    floors: bx.floors.map((fl) =>
                                                      fl.id === f.id
                                                        ? {
                                                            ...fl,
                                                            units: fl.units.map((ux) =>
                                                              ux.id === u.id
                                                                ? {
                                                                    ...ux,
                                                                    bookable: c === true,
                                                                  }
                                                                : ux,
                                                            ),
                                                          }
                                                        : fl,
                                                    ),
                                                  }
                                                : bx,
                                            ),
                                          );
                                        }}
                                      />
                                      Bookable
                                    </label>
                                    <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-700">
                                      <Checkbox
                                        checked={u.needApproval}
                                        onCheckedChange={(c) => {
                                          setBuildings((prev) =>
                                            prev.map((bx) =>
                                              bx.id === b.id
                                                ? {
                                                    ...bx,
                                                    floors: bx.floors.map((fl) =>
                                                      fl.id === f.id
                                                        ? {
                                                            ...fl,
                                                            units: fl.units.map((ux) =>
                                                              ux.id === u.id
                                                                ? {
                                                                    ...ux,
                                                                    needApproval: c === true,
                                                                  }
                                                                : ux,
                                                            ),
                                                          }
                                                        : fl,
                                                    ),
                                                  }
                                                : bx,
                                            ),
                                          );
                                        }}
                                      />
                                      Needs approval
                                    </label>
                                    <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-700">
                                      <Checkbox
                                        checked={u.facility}
                                        onCheckedChange={(c) => {
                                          setBuildings((prev) =>
                                            prev.map((bx) =>
                                              bx.id === b.id
                                                ? {
                                                    ...bx,
                                                    floors: bx.floors.map((fl) =>
                                                      fl.id === f.id
                                                        ? {
                                                            ...fl,
                                                            units: fl.units.map((ux) =>
                                                              ux.id === u.id
                                                                ? {
                                                                    ...ux,
                                                                    facility: c === true,
                                                                  }
                                                                : ux,
                                                            ),
                                                          }
                                                        : fl,
                                                    ),
                                                  }
                                                : bx,
                                            ),
                                          );
                                        }}
                                      />
                                      Facility
                                    </label>
                                  </div>
                                  {!u.facility && u.rentable ? (
                                    <div className="grid gap-3 sm:grid-cols-3">
                                      <div className="space-y-1">
                                        <Label className="text-xs text-stone-600">
                                          Price per month (THB)
                                        </Label>
                                        <Input
                                          type="number"
                                          min={0}
                                          step="0.01"
                                          placeholder="Optional"
                                          className="h-9"
                                          value={u.pricePerMonth}
                                          onChange={(e) => {
                                            const value = e.target.value;
                                            setBuildings((prev) =>
                                              prev.map((bx) =>
                                                bx.id === b.id
                                                  ? {
                                                      ...bx,
                                                      floors: bx.floors.map((fl) =>
                                                        fl.id === f.id
                                                          ? {
                                                              ...fl,
                                                              units: fl.units.map((ux) =>
                                                                ux.id === u.id
                                                                  ? { ...ux, pricePerMonth: value }
                                                                  : ux,
                                                              ),
                                                            }
                                                          : fl,
                                                      ),
                                                    }
                                                  : bx,
                                              ),
                                            );
                                          }}
                                        />
                                      </div>
                                      <div className="space-y-1">
                                        <Label className="text-xs text-stone-600">
                                          Price per year (THB)
                                        </Label>
                                        <Input
                                          type="number"
                                          min={0}
                                          step="0.01"
                                          placeholder="Optional"
                                          className="h-9"
                                          value={u.pricePerYear}
                                          onChange={(e) => {
                                            const value = e.target.value;
                                            setBuildings((prev) =>
                                              prev.map((bx) =>
                                                bx.id === b.id
                                                  ? {
                                                      ...bx,
                                                      floors: bx.floors.map((fl) =>
                                                        fl.id === f.id
                                                          ? {
                                                              ...fl,
                                                              units: fl.units.map((ux) =>
                                                                ux.id === u.id
                                                                  ? { ...ux, pricePerYear: value }
                                                                  : ux,
                                                              ),
                                                            }
                                                          : fl,
                                                      ),
                                                    }
                                                  : bx,
                                              ),
                                            );
                                          }}
                                        />
                                      </div>
                                      <div className="space-y-1">
                                        <Label className="text-xs text-stone-600">
                                          Holding deposit price per day (THB)
                                        </Label>
                                        <Input
                                          type="number"
                                          min={0}
                                          step="0.01"
                                          placeholder="Optional"
                                          className="h-9"
                                          value={u.depositPricePerDay}
                                          onChange={(e) => {
                                            const value = e.target.value;
                                            setBuildings((prev) =>
                                              prev.map((bx) =>
                                                bx.id === b.id
                                                  ? {
                                                      ...bx,
                                                      floors: bx.floors.map((fl) =>
                                                        fl.id === f.id
                                                          ? {
                                                              ...fl,
                                                              units: fl.units.map((ux) =>
                                                                ux.id === u.id
                                                                  ? {
                                                                      ...ux,
                                                                      depositPricePerDay: value,
                                                                    }
                                                                  : ux,
                                                              ),
                                                            }
                                                          : fl,
                                                      ),
                                                    }
                                                  : bx,
                                              ),
                                            );
                                          }}
                                        />
                                      </div>
                                    </div>
                                  ) : null}
                                  <div className="flex justify-end">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      className="text-destructive"
                                      disabled={f.units.length <= 1}
                                      onClick={() =>
                                        setBuildings((prev) =>
                                          prev.map((bx) =>
                                            bx.id === b.id
                                              ? {
                                                  ...bx,
                                                  floors: bx.floors.map((fl) =>
                                                    fl.id === f.id
                                                      ? {
                                                          ...fl,
                                                          units: fl.units.filter((ux) => ux.id !== u.id),
                                                        }
                                                      : fl,
                                                  ),
                                                }
                                              : bx,
                                          ),
                                        )
                                      }
                                    >
                                      Remove unit
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap justify-between gap-2">
                <Button type="button" variant="outline" onClick={() => setStep("basics")}>
                  Back
                </Button>
                <Button type="button" onClick={onContinueFromStructure}>
                  Continue to review
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          ) : null}

          {step === "review" ? (
            <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-stone-900">Review</h2>
              <p className="mt-1 text-sm text-stone-500">
                Confirm project and hierarchy. A starter floor plan grid will be created for each floor.
              </p>
              <div className="mt-6 space-y-4 text-sm">
                <div>
                  <p className="font-medium text-stone-800">Project</p>
                  <p className="text-stone-600">{form.getValues("name") || "—"}</p>
                  <p className="text-stone-500">
                    {(() => {
                      const cityId = form.getValues("cityId");
                      const cityRow = (cities.data ?? []).find((c) => c.id === cityId);
                      const cityLabel =
                        cityRow != null
                          ? [cityRow.name, cityRow.countryName].filter(Boolean).join(", ") ||
                            `City #${cityId}`
                          : cityId > 0
                            ? `City #${cityId}`
                            : "—";
                      return `${cityLabel} · ${form.getValues("timezone")} · ${form.getValues("status")}`;
                    })()}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-stone-800">Buildings</p>
                  <div className="mt-2 space-y-4">
                    {buildings.map((b) => {
                      const unitTotal = b.floors.reduce((n, f) => n + f.units.length, 0);
                      return (
                      <div
                        key={b.id}
                        className="rounded-lg border border-stone-100 bg-stone-50/60 p-3"
                      >
                        <p className="font-medium text-stone-700">
                          {b.code?.trim() || "(no code)"} — {b.name?.trim() || "(no name)"}
                        </p>
                        <p className="text-xs text-stone-500">
                          {b.status}
                          {b.addressLine1?.trim() ? ` · ${b.addressLine1.trim()}` : ""}
                          {b.addressLine2?.trim() ? ` · ${b.addressLine2.trim()}` : ""}
                          <span className="text-stone-400">
                            {" "}
                            · {b.floors.length} floor{b.floors.length === 1 ? "" : "s"}, {unitTotal}{" "}
                            unit{unitTotal === 1 ? "" : "s"}
                          </span>
                        </p>
                        <div className="mt-3 space-y-3 border-t border-stone-200/80 pt-3">
                          {b.floors.map((f, fi) => (
                            <div key={f.id}>
                              <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
                                Floor{" "}
                                <span className="normal-case text-stone-700">
                                  {f.floorNumber?.trim() || String(fi + 1)}
                                  {f.displayName?.trim() ? ` · ${f.displayName.trim()}` : ""}
                                </span>
                                <span className="font-normal normal-case text-stone-500">
                                  {" "}
                                  · {f.status}
                                </span>
                              </p>
                              {f.units.length === 0 ? (
                                <p className="mt-1 text-xs text-stone-400">No units</p>
                              ) : (
                                <ul className="mt-1.5 space-y-1 border-l-2 border-stone-200 pl-3 text-xs text-stone-600">
                                  {f.units.map((u) => {
                                    const flags = [
                                      u.rentable ? "Rentable" : null,
                                      u.bookable ? "Bookable" : null,
                                      u.needApproval ? "Needs approval" : null,
                                      u.facility ? "Facility" : null,
                                    ].filter(Boolean) as string[];
                                    return (
                                      <li key={u.id}>
                                        <span className="font-mono font-medium text-stone-800">
                                          {u.code?.trim() || "—"}
                                        </span>
                                        <span className="text-stone-500"> · </span>
                                        <span>{u.name?.trim() || "—"}</span>
                                        <span className="text-stone-500"> · </span>
                                        <span>{unitTypeLabel(u.unitTypeId)}</span>
                                        <span className="text-stone-500"> · </span>
                                        <span>{u.status}</span>
                                        {flags.length > 0 ? (
                                          <span className="text-stone-400"> · {flags.join(", ")}</span>
                                        ) : null}
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="mt-8 flex flex-wrap justify-between gap-2">
                <Button type="button" variant="outline" onClick={() => setStep("structure")}>
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={() => void onCreateAll()}
                  disabled={nestedCreate.isPending}
                >
                  {nestedCreate.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : null}
                  Create all
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <aside className="flex w-full shrink-0 flex-col xl:sticky xl:top-4 xl:w-[min(100%,560px)] xl:min-w-[380px] xl:self-start 2xl:w-[min(100%,640px)]">
          <div className="flex h-[min(78vh,52rem)] min-h-[22rem] max-h-[calc(100vh-8rem)] flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
            <div className="flex shrink-0 items-center gap-2 border-b border-stone-200 bg-stone-50 px-4 py-3">
              <Sparkles className="size-4 shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-stone-900">AI Property Assistant</p>
                <p className="text-xs text-stone-500">Powered by OpenAI · long replies scroll below</p>
              </div>
            </div>
            <div
              ref={chatScrollRef}
              className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-4 [scrollbar-gutter:stable]"
            >
              <p className="rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm leading-relaxed text-stone-700">
                Paste a full spec to get <span className="font-medium">Apply</span> /{" "}
                <span className="font-medium">Merge</span> actions without suggestion chips, or ask questions to
                explore ideas (chips appear). Use <span className="font-medium">Shift+Enter</span> for a new line.
              </p>
              {chatMessages.map((m, i) => (
                <div
                  key={`${i}-${m.role}`}
                  className={cn(
                    "w-full rounded-xl px-4 py-3 text-sm leading-relaxed shadow-sm [overflow-wrap:anywhere]",
                    "whitespace-pre-wrap break-words",
                    m.role === "USER"
                      ? "ml-auto max-w-[min(100%,36rem)] bg-primary text-primary-foreground"
                      : "mr-auto max-w-none border border-stone-200/90 bg-stone-50 text-stone-800",
                  )}
                >
                  {m.content}
                </div>
              ))}
              {lastAi && !lastAi.applyOnly && lastAi.quickReplies.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                  {lastAi.quickReplies.map((q) => (
                    <Button
                      key={q}
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-auto min-h-9 w-full justify-start whitespace-normal px-3 py-2 text-left text-xs leading-snug"
                      onClick={() => void sendChat(q)}
                      disabled={aiChat.isPending}
                    >
                      {q}
                    </Button>
                  ))}
                </div>
              ) : null}
            </div>
            {(lastAi?.suggestedBasics &&
              (lastAi.suggestedBasics.name ||
                lastAi.suggestedBasics.cityName ||
                lastAi.suggestedBasics.cityId ||
                lastAi.suggestedBasics.timezone ||
                lastAi.suggestedBasics.status)) &&
            step === "basics" ? (
              <div className="shrink-0 border-t border-stone-200 bg-stone-50/80 px-4 py-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={applyBasics}
                >
                  Apply basics
                </Button>
              </div>
            ) : null}
            {lastAi?.suggestedStructure?.buildings?.length &&
            (step === "structure" || (step === "basics" && lastAi.applyOnly)) ? (
              <div className="shrink-0 border-t border-stone-200 bg-stone-50/80 px-4 py-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={applyStructure}
                >
                  Merge structure
                </Button>
              </div>
            ) : null}
            <div className="shrink-0 border-t border-stone-200 bg-white p-3">
              <div className="flex items-end gap-2">
                <Textarea
                  className="min-h-[5rem] max-h-48 flex-1 resize-y text-sm leading-relaxed"
                  placeholder="Ask anything about this project…"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void sendChat(chatInput);
                    }
                  }}
                />
                <Button
                  type="button"
                  size="icon"
                  className="size-10 shrink-0"
                  disabled={aiChat.isPending || !chatInput.trim()}
                  onClick={() => void sendChat(chatInput)}
                  aria-label="Send"
                >
                  {aiChat.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
