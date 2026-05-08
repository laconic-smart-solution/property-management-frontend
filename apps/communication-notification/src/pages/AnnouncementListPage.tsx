import { zodResolver } from "@hookform/resolvers/zod";
import { usePermissionAuthorization } from "@repo/admin-access";
import { useDebounce, usePagination, useUrlQueryParam } from "@repo/hooks";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Drawer,
  DrawerContent,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import {
  AlertTriangle,
  CalendarCheck,
  CalendarX,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Megaphone,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import { cn } from "@communication-notification/lib/cn";
import { COMM_PERM } from "@communication-notification/lib/comm-permission-codes";
import {
  PRIORITY_STYLES,
  STATUS_STYLES,
} from "@communication-notification/features/announcements/constants";
import { AnnouncementEntityCombobox } from "@communication-notification/features/announcements/components/AnnouncementEntityCombobox";
import { todayIsoDate, getEffectiveStatus } from "@communication-notification/shared/lib/announcement.utils";
import {
  useCommAnnouncementsPage,
  useCreateCommAnnouncement,
  useDeleteCommAnnouncement,
  useUpdateCommAnnouncement,
} from "@communication-notification/shared/queries/comm-announcement.query";
import type {
  Announcement,
  AnnouncementActionType,
  AnnouncementEntityType,
  AnnouncementPriority,
  AnnouncementStatus,
} from "@communication-notification/shared/types/comm-api.types";
import type { MouseEvent as ReactMouseEvent, ReactNode } from "react";

const formSchema = z
  .object({
    entityType: z.enum(["NONE", "PROJECT", "BUILDING", "FLOOR", "UNIT"]),
    entityId: z.number().int().positive().nullable(),
    title: z.string().trim().min(1).max(120),
    body: z.string().trim().min(1),
    priority: z.enum(["NORMAL", "IMPORTANT", "URGENT"]),
    sendEmail: z.boolean(),
    requiresAction: z.boolean(),
    actionType: z.enum(["POLL", "ACK", "PAYMENT", "CTA"]).nullable(),
    pollOptions: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(32),
          label: z.string().trim().min(1).max(80),
        }),
      )
      .min(0),
    ctaLabel: z.string().trim().max(40).optional(),
    ctaHref: z.string().trim().max(240).optional(),
    publishDate: z.string().min(1),
    publishTime: z.string().min(1),
    expiryDate: z.string().optional(),
    expiryTime: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    const hasEntityType = val.entityType !== "NONE";
    const hasEntityId = val.entityId != null;
    if (hasEntityType && !hasEntityId) {
      ctx.addIssue({
        code: "custom",
        path: ["entityId"],
        message: "Please select an entity.",
      });
    }
    if (!hasEntityType && hasEntityId) {
      ctx.addIssue({
        code: "custom",
        path: ["entityType"],
        message: "Please select an entity type.",
      });
    }
    const today = todayIsoDate();
    if (val.publishDate < today) {
      ctx.addIssue({ code: "custom", path: ["publishDate"], message: "Publish date must be today or later." });
    }
    if (val.expiryDate) {
      const publishAt = toLocalDateTime(val.publishDate, val.publishTime || "00:00");
      const expiryAt = toLocalDateTime(
        val.expiryDate,
        (val.expiryTime || "").trim() || "23:59",
      );
      if (expiryAt <= publishAt) {
        ctx.addIssue({
          code: "custom",
          path: ["expiryDate"],
          message: "Expiry must be after publish date/time.",
        });
      }
    }

    if (val.requiresAction) {
      if (!val.actionType) {
        ctx.addIssue({ code: "custom", path: ["actionType"], message: "Please select an action type." });
      }
      if (val.actionType === "POLL") {
        if (!val.pollOptions || val.pollOptions.length < 2) {
          ctx.addIssue({
            code: "custom",
            path: ["pollOptions"],
            message: "Poll must have at least 2 options.",
          });
        }
      }
      if (val.actionType === "PAYMENT" || val.actionType === "CTA") {
        if (!val.ctaHref?.trim()) {
          ctx.addIssue({ code: "custom", path: ["ctaHref"], message: "Target link is required." });
        }
        if (!val.ctaLabel?.trim()) {
          ctx.addIssue({ code: "custom", path: ["ctaLabel"], message: "Button label is required." });
        }
      }
    }
  });

type AnnouncementFormValues = z.infer<typeof formSchema>;
type TabKey = "All" | "Published" | "Draft" | "Expired";
const ANNOUNCEMENT_ENTITY_TYPES = ["PROJECT", "BUILDING", "FLOOR", "UNIT"] as const;
type AnnouncementEntitySelectValue = "NONE" | AnnouncementEntityType;
const ENTITY_LABEL: Record<AnnouncementEntityType, string> = {
  PROJECT: "Project",
  BUILDING: "Building",
  FLOOR: "Floor",
  UNIT: "Unit",
};

function isAnnouncementEntityType(value: unknown): value is AnnouncementEntityType {
  return value === "PROJECT" || value === "BUILDING" || value === "FLOOR" || value === "UNIT";
}

function formatDate(date: string | undefined): string {
  if (!date) return "—";
  return new Date(`${date}T00:00:00`).toLocaleDateString();
}

function formatTime(time: string | undefined): string {
  if (!time?.trim()) return "—";
  const [hRaw, mRaw] = time.split(":");
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time;
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDateTime(date: string): string {
  return new Date(date).toLocaleString();
}

function safeJsonParse(raw: string | null | undefined): unknown | null {
  if (!raw?.trim()) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function entityDetailPath(entityType: AnnouncementEntityType | undefined, entityId: number | undefined): string {
  if (!entityType || !entityId) {
    return "/properties";
  }
  switch (entityType) {
    case "PROJECT":
      return `/properties/${entityId}`;
    case "BUILDING":
      return `/properties/buildings/${entityId}`;
    case "FLOOR":
      return `/properties/floors/${entityId}`;
    case "UNIT":
      return `/properties/units/${entityId}`;
    default:
      return "/properties";
  }
}

function toLocalDateTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00`);
}

function currentTimeHHmm(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function currentUserId(): number {
  const raw = readSessionFromCookies()?.user?.id ?? "1";
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : 1;
}

export function AnnouncementListPage() {
  const { hasPermission, hasSomePermission, isLoading: permLoading } =
    usePermissionAuthorization();
  const canListAnnouncements =
    !permLoading &&
    hasSomePermission([COMM_PERM.viewAnnouncements, COMM_PERM.announcementPage]);
  const canReadAnnouncement = !permLoading && hasPermission(COMM_PERM.announcementRead);
  const canCreateAnnouncement = !permLoading && hasPermission(COMM_PERM.announcementCreate);
  const canUpdateAnnouncement = !permLoading && hasPermission(COMM_PERM.announcementUpdate);
  const canDeleteAnnouncement = !permLoading && hasPermission(COMM_PERM.announcementDelete);

  const { page, pageSize, setPage, setPageSize } = usePagination({ defaultPage: 1, defaultPageSize: 20 });
  const [q, setQ] = useUrlQueryParam("q", "");
  const [priorityFilter, setPriorityFilter] = useUrlQueryParam("priority", "ALL");
  const [entityTypeFilter, setEntityTypeFilter] = useUrlQueryParam("entityType", "ALL");
  const [entityFilterId, setEntityFilterId] = useState<number | null>(null);
  const debouncedQ = useDebounce(q, 350);
  const [activeStatusTab, setActiveStatusTab] = useState<TabKey>("All");
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [viewing, setViewing] = useState<Announcement | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Announcement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    setEntityFilterId(null);
  }, [entityTypeFilter]);

  const statusFilter: AnnouncementStatus | undefined = useMemo(() => {
    if (activeStatusTab === "Published") return "PUBLISHED";
    if (activeStatusTab === "Draft") return "DRAFT";
    if (activeStatusTab === "Expired") return "EXPIRED";
    return undefined;
  }, [activeStatusTab]);

  const entityTypeFilterValue = isAnnouncementEntityType(entityTypeFilter)
    ? entityTypeFilter
    : undefined;

  const filter = useMemo(
    () => ({
      title: debouncedQ.trim() || undefined,
      priority: priorityFilter !== "ALL" ? (priorityFilter as AnnouncementPriority) : undefined,
      entityType: entityTypeFilterValue,
      entityId: entityTypeFilterValue && entityFilterId != null ? entityFilterId : undefined,
      status: statusFilter,
    }),
    [debouncedQ, priorityFilter, entityTypeFilterValue, entityFilterId, statusFilter],
  );

  const pageQuery = useCommAnnouncementsPage({
    pageNumber: page,
    pageSize,
    sortBy: "createdAt",
    sortOrder: "DESC",
    filter,
  });

  const createMutation = useCreateCommAnnouncement();
  const updateMutation = useUpdateCommAnnouncement();
  const deleteMutation = useDeleteCommAnnouncement();

  const rows = useMemo(
    () => (pageQuery.data?.data ?? []).map((r) => ({ ...r, status: getEffectiveStatus(r) })),
    [pageQuery.data?.data],
  );
  const totalCount = pageQuery.data?.totalCount ?? 0;
  const totalPages = pageQuery.data?.totalPages ?? 1;
  const publishedCount = rows.filter((x) => x.status === "PUBLISHED").length;
  const draftCount = rows.filter((x) => x.status === "DRAFT").length;
  const urgentActiveCount = rows.filter((x) => x.priority === "URGENT" && x.status === "PUBLISHED").length;

  const form = useForm<AnnouncementFormValues>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    defaultValues: {
      entityType: "NONE",
      entityId: null,
      title: "",
      body: "",
      priority: "NORMAL",
      sendEmail: false,
      requiresAction: false,
      actionType: null,
      pollOptions: [
        { id: "A", label: "Option A" },
        { id: "B", label: "Option B" },
      ],
      ctaLabel: "",
      ctaHref: "",
      publishDate: todayIsoDate(),
      publishTime: currentTimeHHmm(),
      expiryDate: "",
      expiryTime: "",
    },
  });

  const openCreateModal = () => {
    setEditing(null);
    form.reset({
      entityType: "NONE",
      entityId: null,
      title: "",
      body: "",
      priority: "NORMAL",
      sendEmail: false,
      requiresAction: false,
      actionType: null,
      pollOptions: [
        { id: "A", label: "Option A" },
        { id: "B", label: "Option B" },
      ],
      ctaLabel: "",
      ctaHref: "",
      publishDate: todayIsoDate(),
      publishTime: currentTimeHHmm(),
      expiryDate: "",
      expiryTime: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (a: Announcement) => {
    setViewing(null);
    // Let drawer close transition start before showing edit dialog.
    window.setTimeout(() => {
      setEditing(a);
      const actionCfg = safeJsonParse(a.actionConfigJson);
      const actionType = (a.actionType ?? null) as AnnouncementActionType | null;
      form.reset({
        entityType: (a.entityType ?? "NONE") as AnnouncementEntitySelectValue,
        entityId: a.entityId ?? null,
        title: a.title,
        body: a.body,
        priority: a.priority,
        sendEmail: Boolean(a.sendEmail),
        requiresAction: Boolean(a.requiresAction),
        actionType,
        pollOptions:
          actionType === "POLL" && actionCfg && Array.isArray((actionCfg as any).options)
            ? ((actionCfg as any).options as Array<any>)
                .filter((o) => o && typeof o.id === "string" && typeof o.label === "string")
                .map((o) => ({ id: String(o.id), label: String(o.label) }))
            : [
                { id: "A", label: "Option A" },
                { id: "B", label: "Option B" },
              ],
        ctaLabel:
          (actionType === "CTA" || actionType === "PAYMENT") && actionCfg && typeof (actionCfg as any).label === "string"
            ? String((actionCfg as any).label)
            : "",
        ctaHref:
          (actionType === "CTA" || actionType === "PAYMENT") && actionCfg && typeof (actionCfg as any).href === "string"
            ? String((actionCfg as any).href)
            : "",
        publishDate: a.publishDate,
        publishTime: a.publishTime,
        expiryDate: a.expiryDate ?? "",
        expiryTime: a.expiryTime ?? "",
      });
      setModalOpen(true);
    }, 120);
  };

  const saveAnnouncement = async (status: AnnouncementStatus) => {
    const result = await form.trigger();
    if (!result) return;
    const values = form.getValues();
    const actionConfigJson =
      values.requiresAction && values.actionType === "POLL"
        ? JSON.stringify({ options: values.pollOptions })
        : values.requiresAction && (values.actionType === "CTA" || values.actionType === "PAYMENT")
          ? JSON.stringify({ label: values.ctaLabel?.trim(), href: values.ctaHref?.trim() })
          : null;
    const payload = {
      entityType: values.entityType === "NONE" ? undefined : values.entityType,
      entityId: values.entityType === "NONE" ? undefined : (values.entityId ?? undefined),
      createdBy: editing?.createdBy ?? currentUserId(),
      title: values.title.trim(),
      body: values.body.trim(),
      priority: values.priority,
      sendEmail: values.sendEmail,
      requiresAction: values.requiresAction,
      actionType: values.requiresAction ? values.actionType : null,
      actionConfigJson: values.requiresAction ? actionConfigJson : null,
      publishDate: values.publishDate,
      publishTime: values.publishTime,
      expiryDate: values.expiryDate?.trim() ? values.expiryDate : undefined,
      expiryTime: values.expiryTime?.trim() ? values.expiryTime : undefined,
      status,
    } as const;
    if (editing) {
      await updateMutation.mutateAsync({ id: editing.id, body: payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
    setModalOpen(false);
  };

  const publishNow = async (a: Announcement) => {
    await updateMutation.mutateAsync({
      id: a.id,
      body: {
        entityType: a.entityType,
        entityId: a.entityId,
        createdBy: a.createdBy,
        title: a.title,
        body: a.body,
        priority: a.priority,
        sendEmail: Boolean(a.sendEmail),
        requiresAction: Boolean(a.requiresAction),
        actionType: a.requiresAction ? (a.actionType ?? null) : null,
        actionConfigJson: a.requiresAction ? (a.actionConfigJson ?? null) : null,
        publishDate: a.publishDate,
        publishTime: a.publishTime,
        expiryDate: a.expiryDate ?? undefined,
        expiryTime: a.expiryTime ?? undefined,
        status: "PUBLISHED",
      },
    });
  };

  const duplicateAnnouncement = (a: Announcement) => {
    setEditing(null);
    const actionCfg = safeJsonParse(a.actionConfigJson);
    const actionType = (a.actionType ?? null) as AnnouncementActionType | null;
    form.reset({
      entityType: (a.entityType ?? "NONE") as AnnouncementEntitySelectValue,
      entityId: a.entityId ?? null,
      title: `${a.title} (Copy)`,
      body: a.body,
      priority: a.priority,
      sendEmail: Boolean(a.sendEmail),
      requiresAction: Boolean(a.requiresAction),
      actionType,
      pollOptions:
        actionType === "POLL" && actionCfg && Array.isArray((actionCfg as any).options)
          ? ((actionCfg as any).options as Array<any>)
              .filter((o) => o && typeof o.id === "string" && typeof o.label === "string")
              .map((o) => ({ id: String(o.id), label: String(o.label) }))
          : [
              { id: "A", label: "Option A" },
              { id: "B", label: "Option B" },
            ],
      ctaLabel:
        (actionType === "CTA" || actionType === "PAYMENT") && actionCfg && typeof (actionCfg as any).label === "string"
          ? String((actionCfg as any).label)
          : "",
      ctaHref:
        (actionType === "CTA" || actionType === "PAYMENT") && actionCfg && typeof (actionCfg as any).href === "string"
          ? String((actionCfg as any).href)
          : "",
      publishDate: todayIsoDate(),
      publishTime: currentTimeHHmm(),
      expiryDate: a.expiryDate ?? "",
      expiryTime: a.expiryTime ?? "",
    });
    setModalOpen(true);
  };

  const tabs: TabKey[] = ["All", "Published", "Draft", "Expired"];
  const tabCount = (tab: TabKey) =>
    tab === "All"
      ? totalCount
      : rows.filter((r) => r.status === (tab.toUpperCase() as AnnouncementStatus)).length;

  if (permLoading) {
    return (
      <div className="space-y-6">
        <p className="text-sm text-stone-500">Checking access…</p>
      </div>
    );
  }

  if (!canListAnnouncements) {
    return (
      <div className="space-y-6">
        <nav className="flex items-center gap-1.5 text-xs text-stone-400">
          <span>Communications</span>
          <ChevronRight className="size-3" />
          <span className="text-stone-700">Announcements</span>
        </nav>
        <div className="rounded-lg border border-stone-200 bg-stone-50/80 px-4 py-12 text-center text-sm text-stone-600">
          <p className="font-medium text-stone-800">No access to announcements</p>
          <p className="mt-2 text-xs text-stone-500">
            You need View Announcements or Page Announcements to use this tab.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <nav className="flex items-center gap-1.5 text-xs text-stone-400">
          <span>Communications</span>
          <ChevronRight className="size-3" />
          <span className="text-stone-700">Announcements</span>
        </nav>
        <div className="mt-2 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-stone-900">Announcements</h1>
            <p className="mt-0.5 text-sm text-stone-500">Broadcast messages to tenants, owners, and staff</p>
          </div>
          {canCreateAnnouncement ? (
          <Button onClick={openCreateModal} className="bg-[#E7AE59] text-white hover:bg-[#D49A42]">
            <Plus className="mr-1.5 size-3.5" />
            New announcement
          </Button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <SummaryCard label="Total" value={totalCount} />
        <SummaryCard label="Published" value={publishedCount} className="border-teal-200 bg-teal-50/40" />
        <SummaryCard label="Draft" value={draftCount} className="border-stone-300 bg-stone-50" />
        <SummaryCard label="Urgent active" value={urgentActiveCount} className="border-red-200 bg-red-50/40" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveStatusTab(tab)}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all",
              activeStatusTab === tab ? "bg-stone-900 text-white" : "bg-stone-100 text-stone-500 hover:bg-stone-200",
            )}
          >
            {tab}
            {tabCount(tab) > 0 && activeStatusTab !== tab ? (
              <span className="ml-1.5 text-[10px] text-stone-400">{tabCount(tab)}</span>
            ) : null}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-stone-200 bg-stone-50/50 p-2">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-stone-400" />
          <Input placeholder="Search by title..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="All priorities" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All priorities</SelectItem>
            <SelectItem value="NORMAL">Normal</SelectItem>
            <SelectItem value="IMPORTANT">Important</SelectItem>
            <SelectItem value="URGENT">Urgent</SelectItem>
          </SelectContent>
        </Select>
        <Select value={entityTypeFilter} onValueChange={setEntityTypeFilter}>
          <SelectTrigger className="w-[170px]"><SelectValue placeholder="All entities" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All entities</SelectItem>
            {ANNOUNCEMENT_ENTITY_TYPES.map((type) => (
              <SelectItem key={type} value={type}>{ENTITY_LABEL[type]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {entityTypeFilterValue ? (
          <div className="w-[220px]">
            <AnnouncementEntityCombobox
              entityKind={entityTypeFilterValue}
              value={entityFilterId}
              onChange={setEntityFilterId}
            />
          </div>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-stone-300 py-16 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-stone-100">
            <Megaphone className="size-6 text-stone-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-stone-700">No announcements yet</p>
            <p className="mt-1 text-xs text-stone-400">Create your first announcement to broadcast messages to your audience.</p>
          </div>
          {canCreateAnnouncement ? (
          <Button onClick={openCreateModal} className="mt-2 bg-[#E7AE59] text-white hover:bg-[#D49A42]">
            <Plus className="mr-1.5 size-3.5" />
            Create announcement
          </Button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((announcement) => (
            <AnnouncementCard
              key={announcement.id}
              announcement={announcement}
              canRead={canReadAnnouncement}
              canUpdate={canUpdateAnnouncement}
              canCreate={canCreateAnnouncement}
              canDelete={canDeleteAnnouncement}
              onOpen={() => setViewing(announcement)}
              onEdit={() => openEditModal(announcement)}
              onDelete={() => setPendingDelete(announcement)}
              onPublishNow={() => publishNow(announcement)}
              onDuplicate={() => duplicateAnnouncement(announcement)}
            />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between rounded-lg border border-stone-200 bg-white p-3">
        <div className="text-xs text-stone-500">Page {page} of {totalPages} • {totalCount} total</div>
        <div className="flex items-center gap-2">
          <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setPage(1); }}>
            <SelectTrigger className="w-[90px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            <ChevronLeft className="mr-1 size-3.5" /> Prev
          </Button>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
            Next <ChevronRight className="ml-1 size-3.5" />
          </Button>
        </div>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="flex max-h-[92vh] w-[min(96vw,860px)] max-w-[860px] flex-col overflow-hidden p-0">
          <DialogTitle className="sr-only">{editing ? "Edit announcement" : "New announcement"}</DialogTitle>
          <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5">
            <div>
              <h2 className="text-base font-semibold text-stone-900">{editing ? "Edit announcement" : "New announcement"}</h2>
              <p className="text-xs text-stone-500">{editing ? "Update your announcement details" : "Create a new broadcast message"}</p>
            </div>
            <button onClick={() => setModalOpen(false)} className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100"><X className="size-4" /></button>
          </div>
          <form
            className="grid min-h-0 flex-1 grid-cols-1 gap-0 overflow-y-auto lg:grid-cols-3"
            onSubmit={(e) => e.preventDefault()}
          >
            <div className="space-y-4 p-4 lg:col-span-2 lg:p-5">
              <div className="space-y-1.5">
                <Label className="text-xs">Title <span className="text-red-500">*</span></Label>
                <Input maxLength={120} {...form.register("title")} />
                <p className="text-right text-[10px] text-stone-400">{form.watch("title").length}/120</p>
                <InlineError msg={form.formState.errors.title?.message} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Message body <span className="text-red-500">*</span></Label>
                <textarea rows={7} {...form.register("body")} className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder-stone-400 focus:border-[#E7AE59] focus:outline-none focus:ring-2 focus:ring-[#E7AE59]/20" />
                <p className="text-[10px] text-stone-400">Supports plain text. Line breaks will be preserved.</p>
                <InlineError msg={form.formState.errors.body?.message} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Entity type (optional)</Label>
                  <Select
                    value={form.watch("entityType")}
                    onValueChange={(v) => {
                      const nextValue: AnnouncementEntitySelectValue = isAnnouncementEntityType(v) ? v : "NONE";
                      form.setValue("entityType", nextValue, { shouldValidate: true, shouldDirty: true });
                      form.setValue("entityId", null, { shouldValidate: true, shouldDirty: true });
                    }}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">General (no entity)</SelectItem>
                      {ANNOUNCEMENT_ENTITY_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>{ENTITY_LABEL[type]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <InlineError msg={form.formState.errors.entityType?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {form.watch("entityType") === "NONE"
                      ? "Entity"
                      : ENTITY_LABEL[form.watch("entityType") as AnnouncementEntityType]}
                    {" "} (optional)
                  </Label>
                  {form.watch("entityType") === "NONE" ? (
                    <Input value="" disabled placeholder="No specific entity selected" />
                  ) : (
                    <AnnouncementEntityCombobox
                      entityKind={form.watch("entityType") as AnnouncementEntityType}
                      value={form.watch("entityId")}
                      onChange={(id) => form.setValue("entityId", id, { shouldValidate: true, shouldDirty: true })}
                      invalid={Boolean(form.formState.errors.entityId)}
                    />
                  )}
                  <InlineError msg={form.formState.errors.entityId?.message} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Send email</Label>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2">
                  <input
                    type="checkbox"
                    checked={Boolean(form.watch("sendEmail"))}
                    onChange={(e) => form.setValue("sendEmail", e.target.checked)}
                    className="accent-[#E7AE59]"
                  />
                  <span className="text-xs font-medium text-stone-800">
                    Send email to recipients
                  </span>
                </label>
                <p className="text-[10px] text-stone-400">
                  If enabled, recipients will receive both in-app notifications and email.
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Interactive action</Label>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2">
                  <input
                    type="checkbox"
                    checked={Boolean(form.watch("requiresAction"))}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      form.setValue("requiresAction", checked, { shouldDirty: true, shouldValidate: true });
                      if (!checked) {
                        form.setValue("actionType", null, { shouldDirty: true, shouldValidate: true });
                      }
                    }}
                    className="accent-[#E7AE59]"
                  />
                  <span className="text-xs font-medium text-stone-800">
                    Requires customer action (urgent banner hides only after completion)
                  </span>
                </label>

                {form.watch("requiresAction") ? (
                  <div className="space-y-2 rounded-lg border border-stone-200 bg-white p-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Action type</Label>
                      <Select
                        value={form.watch("actionType") ?? ""}
                        onValueChange={(v) => {
                          const next = (v || null) as AnnouncementActionType | null;
                          form.setValue("actionType", next, { shouldDirty: true, shouldValidate: true });
                        }}
                      >
                        <SelectTrigger><SelectValue placeholder="Select action type" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ACK">Acknowledgement</SelectItem>
                          <SelectItem value="POLL">Voting (Poll)</SelectItem>
                          <SelectItem value="PAYMENT">Payment (redirect)</SelectItem>
                          <SelectItem value="CTA">CTA / Redirect</SelectItem>
                        </SelectContent>
                      </Select>
                      <InlineError msg={form.formState.errors.actionType?.message} />
                    </div>

                    {form.watch("actionType") === "ACK" ? (
                      <p className="text-[10px] text-stone-500">
                        Customer must tap “I have read this” to clear the urgent banner.
                      </p>
                    ) : null}

                    {form.watch("actionType") === "POLL" ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-medium text-stone-800">Poll options</p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const next = [...(form.getValues().pollOptions ?? [])];
                              next.push({ id: `OPT_${next.length + 1}`, label: "" });
                              form.setValue("pollOptions", next, { shouldDirty: true, shouldValidate: true });
                            }}
                          >
                            <Plus className="mr-1 size-3.5" />
                            Add
                          </Button>
                        </div>
                        <div className="space-y-2">
                          {(form.watch("pollOptions") ?? []).map((opt, idx) => (
                            <div key={`${opt.id}-${idx}`} className="grid grid-cols-12 gap-2">
                              <div className="col-span-4">
                                <Input
                                  value={opt.id}
                                  onChange={(e) => {
                                    const next = [...(form.getValues().pollOptions ?? [])];
                                    next[idx] = { ...next[idx], id: e.target.value };
                                    form.setValue("pollOptions", next, { shouldDirty: true, shouldValidate: true });
                                  }}
                                  placeholder="id"
                                />
                              </div>
                              <div className="col-span-7">
                                <Input
                                  value={opt.label}
                                  onChange={(e) => {
                                    const next = [...(form.getValues().pollOptions ?? [])];
                                    next[idx] = { ...next[idx], label: e.target.value };
                                    form.setValue("pollOptions", next, { shouldDirty: true, shouldValidate: true });
                                  }}
                                  placeholder="Option label"
                                />
                              </div>
                              <div className="col-span-1 flex justify-end">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    const next = [...(form.getValues().pollOptions ?? [])];
                                    next.splice(idx, 1);
                                    form.setValue("pollOptions", next, { shouldDirty: true, shouldValidate: true });
                                  }}
                                  aria-label="Remove option"
                                >
                                  <Trash2 className="size-4 text-stone-500" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                        <InlineError msg={form.formState.errors.pollOptions?.message as any} />
                      </div>
                    ) : null}

                    {form.watch("actionType") === "CTA" || form.watch("actionType") === "PAYMENT" ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Button label</Label>
                          <Input placeholder="e.g. Pay now" {...form.register("ctaLabel")} />
                          <InlineError msg={form.formState.errors.ctaLabel?.message} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Target link</Label>
                          <Input placeholder="e.g. /invoices/123" {...form.register("ctaHref")} />
                          <InlineError msg={form.formState.errors.ctaHref?.message} />
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
            <div className="space-y-4 border-t border-stone-200 bg-stone-50/50 p-4 lg:border-l lg:border-t-0 lg:p-5">
              <div className="space-y-1.5">
                <Label className="text-xs">Priority <span className="text-red-500">*</span></Label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["NORMAL", "IMPORTANT", "URGENT"] as const).map((pri) => (
                    <button key={pri} type="button" onClick={() => form.setValue("priority", pri)} className={cn("rounded-lg border px-2 py-2 text-[10px] font-medium", form.watch("priority") === pri ? "border-stone-400 bg-stone-100" : "border-stone-200 bg-white")}>
                      {PRIORITY_STYLES[pri].label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Publish date <span className="text-red-500">*</span></Label>
                <Input type="date" min={todayIsoDate()} {...form.register("publishDate")} />
                <InlineError msg={form.formState.errors.publishDate?.message} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Publish time <span className="text-red-500">*</span></Label>
                <Input type="time" {...form.register("publishTime")} />
                <InlineError msg={form.formState.errors.publishTime?.message} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Expiry date</Label>
                <Input type="date" min={form.watch("publishDate") || todayIsoDate()} {...form.register("expiryDate")} />
                <p className="text-[10px] text-stone-400">Leave empty for no expiry</p>
                <InlineError msg={form.formState.errors.expiryDate?.message} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Expiry time</Label>
                <Input type="time" {...form.register("expiryTime")} />
                <p className="text-[10px] text-stone-400">Optional. Used with expiry date.</p>
                <InlineError msg={form.formState.errors.expiryTime?.message} />
              </div>
            </div>
          </form>
          <div className="flex items-center justify-between border-t border-stone-200 bg-white px-5 py-3">
            {editing ? (
              canUpdateAnnouncement ? (
                <button onClick={() => void saveAnnouncement("DRAFT")} type="button" className="text-xs font-medium text-stone-600 hover:text-stone-900">Save as draft</button>
              ) : (
                <span />
              )
            ) : canCreateAnnouncement ? (
              <button onClick={() => void saveAnnouncement("DRAFT")} type="button" className="text-xs font-medium text-stone-600 hover:text-stone-900">Save as draft</button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              {(editing ? canUpdateAnnouncement : canCreateAnnouncement) ? (
                <Button onClick={() => void saveAnnouncement("PUBLISHED")} className="bg-[#E7AE59] text-white hover:bg-[#D49A42]" disabled={createMutation.isPending || updateMutation.isPending}>
                  <Send className="mr-1.5 size-3.5" />
                  {editing ? "Update & publish" : "Publish announcement"}
                </Button>
              ) : null}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Drawer open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DrawerContent className="w-[560px] max-w-[560px]">
          {viewing ? (
            <>
              <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-medium text-stone-900">Announcement</h2>
                  <Badge status={viewing.status} />
                </div>
                <div className="flex items-center gap-1">
                  {canUpdateAnnouncement ? (
                    <button type="button" onClick={() => openEditModal(viewing)} className="rounded-md p-1.5 hover:bg-stone-100"><Pencil className="size-3.5 text-stone-500" /></button>
                  ) : null}
                  <button type="button" onClick={() => setViewing(null)} className="rounded-md p-1.5 hover:bg-stone-100"><X className="size-3.5 text-stone-500" /></button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto">
                {viewing.priority !== "NORMAL" ? (
                  <div className={cn("flex items-center gap-2 border-b px-5 py-3", viewing.priority === "URGENT" ? "border-red-200 bg-red-50" : "border-orange-200 bg-orange-50")}>
                    <AlertTriangle className={cn("size-4", viewing.priority === "URGENT" ? "text-red-600" : "text-orange-600")} />
                    <span className={cn("text-xs font-medium", viewing.priority === "URGENT" ? "text-red-700" : "text-orange-700")}>
                      {viewing.priority === "URGENT" ? "Urgent announcement" : "Important announcement"}
                    </span>
                  </div>
                ) : null}
                <div className="space-y-4 p-5">
                  {viewing.sendEmail ? (
                    <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-700">
                      Email enabled
                    </span>
                  ) : null}
                  <h1 className="text-lg font-semibold text-stone-900">{viewing.title}</h1>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-stone-700">{viewing.body}</div>
                  <div className="mt-6 space-y-3 rounded-lg border border-stone-200 bg-stone-50/50 p-4 text-xs">
                    <MetaRow k="Entity type" v={viewing.entityType ? ENTITY_LABEL[viewing.entityType] : "General"} />
                    <MetaRow
                      k="Entity"
                      v={
                        viewing.entityType && viewing.entityId ? (
                          <Link
                            to={entityDetailPath(viewing.entityType, viewing.entityId)}
                            className="inline-flex items-center gap-1 text-[#8B6520] hover:underline"
                          >
                            {ENTITY_LABEL[viewing.entityType]} #{viewing.entityId}
                            <ExternalLink className="size-3" />
                          </Link>
                        ) : (
                          "No specific entity"
                        )
                      }
                    />
                    <MetaRow k="Publish date" v={formatDate(viewing.publishDate)} />
                    <MetaRow k="Publish time" v={formatTime(viewing.publishTime)} />
                    {viewing.expiryDate ? <MetaRow k="Expires" v={formatDate(viewing.expiryDate)} /> : null}
                    {viewing.expiryDate ? <MetaRow k="Expiry time" v={formatTime(viewing.expiryTime)} /> : null}
                    <MetaRow
                      k="Created by"
                      v={
                        <Link
                          to={`/tenants/${viewing.createdBy}`}
                          className="inline-flex items-center gap-1 text-[#8B6520] hover:underline"
                        >
                          User #{viewing.createdBy}
                          <ExternalLink className="size-3" />
                        </Link>
                      }
                    />
                    <MetaRow k="Created at" v={formatDateTime(viewing.createdAt)} />
                    {viewing.updatedAt !== viewing.createdAt ? <MetaRow k="Last updated" v={formatDateTime(viewing.updatedAt)} /> : null}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-stone-200 bg-white px-5 py-3">
                {canDeleteAnnouncement ? (
                  <button type="button" onClick={() => setPendingDelete(viewing)} className="flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700">
                    <Trash2 className="size-3.5" /> Delete
                  </button>
                ) : (
                  <span />
                )}
                {canUpdateAnnouncement ? (
                  <Button onClick={() => openEditModal(viewing)} className="bg-[#E7AE59] text-white hover:bg-[#D49A42]">
                    <Pencil className="mr-1.5 size-3.5" /> Edit
                  </Button>
                ) : null}
              </div>
            </>
          ) : null}
        </DrawerContent>
      </Drawer>

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete announcement?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{pendingDelete?.title}". This action cannot be undone.
              {pendingDelete?.status === "PUBLISHED" ? (
                <span className="mt-2 block font-medium text-red-600">
                  Warning: This announcement is currently published and visible to recipients.
                </span>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!pendingDelete) return;
                void deleteMutation.mutateAsync(pendingDelete.id);
                setPendingDelete(null);
                setViewing(null);
              }}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SummaryCard({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <div className={cn("rounded-lg border border-stone-200 bg-white p-4", className)}>
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-stone-900">{value}</p>
    </div>
  );
}

function MetaRow({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-stone-500">{k}</span>
      <span className="font-medium text-stone-800">{v}</span>
    </div>
  );
}

function InlineError({ msg }: { msg?: string }) {
  return msg ? <p className="text-[10px] text-red-600">{msg}</p> : null;
}

function Badge({ status }: { status: AnnouncementStatus }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium", STATUS_STYLES[status].bg, STATUS_STYLES[status].text)}>
      <span className={cn("size-1.5 rounded-full", STATUS_STYLES[status].dot)} />
      {STATUS_STYLES[status].label}
    </span>
  );
}

function AnnouncementCard({
  announcement,
  canRead,
  canUpdate,
  canCreate,
  canDelete,
  onOpen,
  onEdit,
  onDelete,
  onPublishNow,
  onDuplicate,
}: {
  announcement: Announcement;
  canRead: boolean;
  canUpdate: boolean;
  canCreate: boolean;
  canDelete: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onPublishNow: () => void;
  onDuplicate: () => void;
}) {
  const showPublishDraft = announcement.status === "DRAFT" && canUpdate;
  const showDuplicate = announcement.status === "PUBLISHED" && canCreate;
  const showKebab =
    canUpdate || showPublishDraft || showDuplicate || canDelete;

  return (
    <div
      onClick={() => {
        if (canRead) onOpen();
      }}
      role={canRead ? "button" : undefined}
      tabIndex={canRead ? 0 : undefined}
      onKeyDown={
        canRead
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen();
              }
            }
          : undefined
      }
      className={cn(
        "group relative overflow-hidden rounded-xl border bg-white transition-all hover:border-stone-300 hover:shadow-sm",
        canRead ? "cursor-pointer" : "cursor-default",
        announcement.priority === "URGENT" && "border-red-200",
        announcement.priority === "IMPORTANT" && "border-orange-200",
        announcement.priority === "NORMAL" && "border-stone-200",
      )}
    >
      <div className={cn("absolute left-0 top-0 h-full w-1", announcement.priority === "URGENT" && "bg-red-500", announcement.priority === "IMPORTANT" && "bg-orange-500", announcement.priority === "NORMAL" && "bg-stone-200")} />
      <div className="p-4 pl-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge status={announcement.status} />
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium", PRIORITY_STYLES[announcement.priority].bg, PRIORITY_STYLES[announcement.priority].text)}>
              <span className={cn("size-1.5 rounded-full", PRIORITY_STYLES[announcement.priority].dot)} />
              {PRIORITY_STYLES[announcement.priority].label}
            </span>
            {announcement.sendEmail ? (
              <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-700">
                Email enabled
              </span>
            ) : null}
          </div>
          {showKebab ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" onClick={(e) => e.stopPropagation()} className="rounded-md p-1.5 text-stone-400 opacity-0 transition-all hover:bg-stone-100 hover:text-stone-600 group-hover:opacity-100">
                <MoreVertical className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {canUpdate ? <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(); }}><Pencil className="mr-2 size-3.5" /> Edit</DropdownMenuItem> : null}
              {showPublishDraft ? <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onPublishNow(); }}><Send className="mr-2 size-3.5" /> Publish now</DropdownMenuItem> : null}
              {showDuplicate ? <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDuplicate(); }}><Copy className="mr-2 size-3.5" /> Duplicate</DropdownMenuItem> : null}
              {canDelete ? (
                <>
                  {(canUpdate || showPublishDraft || showDuplicate) ? <DropdownMenuSeparator /> : null}
                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-red-600"><Trash2 className="mr-2 size-3.5" /> Delete</DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
          ) : (
            <span className="w-px shrink-0" aria-hidden />
          )}
        </div>
        <h3 className="mt-2 line-clamp-1 text-sm font-semibold text-stone-900">{announcement.title}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-stone-500">{announcement.body}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-400">
          <div className="flex items-center gap-1">
            {announcement.entityType && announcement.entityId ? (
              <Link
                to={entityDetailPath(announcement.entityType, announcement.entityId)}
                className="inline-flex items-center gap-1 text-[#8B6520] hover:underline"
                onClick={(e: ReactMouseEvent) => e.stopPropagation()}
              >
                {ENTITY_LABEL[announcement.entityType]} #{announcement.entityId}
                <ExternalLink className="size-3" />
              </Link>
            ) : (
              <span className="text-stone-400">General announcement</span>
            )}
          </div>
          <div className="flex items-center gap-1"><CalendarCheck className="size-3" /> Published: {formatDate(announcement.publishDate)} {formatTime(announcement.publishTime)}</div>
          {announcement.expiryDate ? <div className="flex items-center gap-1"><CalendarX className="size-3" /> Expires: {formatDate(announcement.expiryDate)} {formatTime(announcement.expiryTime)}</div> : null}
          <div className="flex items-center gap-1">
            <User className="size-3" />
            <Link
              to={`/tenants/${announcement.createdBy}`}
              className="inline-flex items-center gap-1 text-[#8B6520] hover:underline"
              onClick={(e: ReactMouseEvent) => e.stopPropagation()}
            >
              User #{announcement.createdBy}
              <ExternalLink className="size-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
