import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { readSessionFromCookies } from "@repo/auth-shared";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorState,
  Input,
  Label,
  Skeleton,
  Textarea,
  showToast,
} from "@repo/ui";
import { Loader2, Pencil, Trash2, Upload, UserRound } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { LilyAuthenticatedFileImage } from "@/pages/billing/LilyAuthenticatedFileImage";
import {
  USER_PROFILE_E_SIGN_FOLDER,
  uploadLilyImageFile,
} from "@/shared/api/lily-image-client";
import {
  getLilyUserByAuthServerUserId,
  getLilyUserById,
  getLilyUserProfileByUserId,
  putLilyUser,
  putLilyUserProfileByUserId,
} from "@/shared/api/lily-users-api";
import { getSessionUserNumericId } from "@/shared/auth/session-user-id";
import {
  lilyProfileESignUrl,
  type LilyUserDto,
  type LilyUserProfileDto,
} from "@/shared/types/lily-user.types";

function parseUserId(raw: string | undefined): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) return null;
  return n;
}

async function resolveLilyUser(targetId: number | null): Promise<LilyUserDto> {
  if (targetId != null) {
    return getLilyUserById(targetId);
  }
  const numeric = getSessionUserNumericId();
  if (numeric != null) {
    try {
      return await getLilyUserById(numeric);
    } catch {
      /* session id may be the auth-server subject */
    }
  }
  const authId = readSessionFromCookies()?.user?.id?.trim();
  if (!authId) {
    throw new Error("Not signed in");
  }
  return getLilyUserByAuthServerUserId(authId);
}

type ProfileFormState = {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  address: string;
  passportNo: string;
  nationality: string;
  tenantCompanyName: string;
  tenantTaxId: string;
  tenantBillingAddress: string;
  eSignImageUrl: string;
};

function formFrom(user: LilyUserDto, profile: LilyUserProfileDto | null): ProfileFormState {
  return {
    firstName: user.firstName?.trim() ?? "",
    lastName: user.lastName?.trim() ?? "",
    phoneNumber: profile?.phoneNumber?.trim() ?? "",
    address: profile?.address?.trim() ?? "",
    passportNo: profile?.passportNo?.trim() ?? "",
    nationality: profile?.nationality?.trim() ?? "",
    tenantCompanyName: profile?.tenantCompanyName?.trim() ?? "",
    tenantTaxId: profile?.tenantTaxId?.trim() ?? "",
    tenantBillingAddress: profile?.tenantBillingAddress?.trim() ?? "",
    eSignImageUrl: lilyProfileESignUrl(profile),
  };
}

function displayOrDash(value: string | null | undefined): string {
  const t = value?.trim() ?? "";
  return t || "—";
}

function MetaRow({
  label,
  value,
  wide,
}: {
  label: string;
  value: string;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm font-medium text-foreground">
        {value}
      </dd>
    </div>
  );
}

export function AdminUserProfilePage() {
  const { userId: userIdParam } = useParams();
  const routeUserId = parseUserId(userIdParam);
  const isSelf = routeUserId == null;
  const qc = useQueryClient();
  const eSignInputRef = useRef<HTMLInputElement>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState<ProfileFormState | null>(null);
  const [uploadingESign, setUploadingESign] = useState(false);

  const userQuery = useQuery({
    queryKey: ["admin-lily-user", routeUserId ?? "me"],
    queryFn: () => resolveLilyUser(routeUserId),
  });

  const lilyUserId = userQuery.data?.id ?? null;

  const profileQuery = useQuery({
    queryKey: ["admin-lily-user-profile", lilyUserId],
    queryFn: () => getLilyUserProfileByUserId(lilyUserId!),
    enabled: lilyUserId != null && lilyUserId > 0,
  });

  const snapshot = useMemo(() => {
    if (!userQuery.data) return null;
    if (lilyUserId != null && profileQuery.isLoading) return null;
    return formFrom(userQuery.data, profileQuery.data ?? null);
  }, [userQuery.data, profileQuery.data, profileQuery.isLoading, lilyUserId]);

  function openEdit() {
    if (!snapshot) return;
    setForm(snapshot);
    setEditOpen(true);
  }

  const displayName = useMemo(() => {
    const u = userQuery.data;
    if (!u) return isSelf ? "My profile" : "User profile";
    const name = [u.firstName, u.lastName].filter(Boolean).join(" ").trim();
    return name || u.username?.trim() || u.email?.trim() || "User profile";
  }, [userQuery.data, isSelf]);

  const saveMutation = useMutation({
    mutationFn: async (values: ProfileFormState) => {
      const user = userQuery.data;
      if (!user?.id) throw new Error("User is not loaded");
      await putLilyUserProfileByUserId(user.id, {
        phoneNumber: values.phoneNumber,
        address: values.address,
        passportNo: values.passportNo,
        nationality: values.nationality,
        tenantCompanyName: values.tenantCompanyName,
        tenantTaxId: values.tenantTaxId,
        tenantBillingAddress: values.tenantBillingAddress,
        eSignImageUrl: values.eSignImageUrl,
      });
      const email = user.email?.trim();
      if (user.roleId != null && user.roleId > 0 && email) {
        await putLilyUser(user.id, {
          roleId: user.roleId,
          organizationId: user.organizationId,
          email,
          username: user.username,
          firstName: values.firstName.trim() || undefined,
          lastName: values.lastName.trim() || undefined,
          authServerUserId: user.authServerUserId,
          profilePhotoUrl: user.profilePhotoUrl,
        });
      }
    },
    onSuccess: async () => {
      showToast.success({
        title: "Profile saved",
        description: isSelf
          ? "Your profile was updated."
          : "The user profile was updated.",
      });
      setEditOpen(false);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin-lily-user", routeUserId ?? "me"] }),
        lilyUserId != null
          ? qc.invalidateQueries({ queryKey: ["admin-lily-user-profile", lilyUserId] })
          : Promise.resolve(),
      ]);
    },
    onError: (e: unknown) => {
      showToast.error({
        title: "Could not save profile",
        description: e instanceof Error ? e.message : "Please try again.",
      });
    },
  });

  function patch<K extends keyof ProfileFormState>(key: K, value: ProfileFormState[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function onPickESign(file: File) {
    const user = userQuery.data;
    if (!user?.id) {
      showToast.error({ title: "Could not upload e-sign", description: "User is not loaded." });
      return;
    }
    setUploadingESign(true);
    try {
      const stored = await uploadLilyImageFile(file, USER_PROFILE_E_SIGN_FOLDER);
      const saved = await putLilyUserProfileByUserId(user.id, {
        eSignImageUrl: stored,
      });
      const url = lilyProfileESignUrl(saved) || stored;
      patch("eSignImageUrl", url);
      qc.setQueryData(["admin-lily-user-profile", user.id], {
        ...saved,
        eSignImageUrl: url,
      });
      showToast.success({
        title: "E-sign uploaded",
        description: "The signature image is saved on this profile.",
      });
    } catch (e) {
      showToast.error({
        title: "Could not upload e-sign",
        description: e instanceof Error ? e.message : "Please try again.",
      });
    } finally {
      setUploadingESign(false);
      if (eSignInputRef.current) eSignInputRef.current.value = "";
    }
  }

  if (userQuery.isPending) {
    return (
      <div className="w-full space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (userQuery.isError || !userQuery.data) {
    return (
      <ErrorState
        title="Could not load profile"
        description={
          userQuery.error instanceof Error
            ? userQuery.error.message
            : "The user record was not found."
        }
      />
    );
  }

  const user = userQuery.data;
  const view = snapshot;

  return (
    <div className="flex w-full min-h-full flex-col space-y-6">
      <PageHeader
        title={isSelf ? "My profile" : displayName}
        description={
          isSelf
            ? "Your Lily account details, contact information, and e-sign image used on invoices."
            : "Read-only user profile. Use Edit to change details and e-sign."
        }
        actions={
          <Button
            type="button"
            className="gap-1.5"
            disabled={!view}
            onClick={openEdit}
          >
            <Pencil className="size-3.5" />
            Edit
          </Button>
        }
      />

      {!view ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : (
        <div className="grid w-full flex-1 gap-6 lg:grid-cols-[minmax(280px,360px)_1fr]">
          <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <UserRound className="size-6" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold">{displayName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {user.roleName?.trim() || "—"}
                  </p>
                </div>
              </div>
              <dl className="space-y-3">
                <MetaRow label="Email" value={displayOrDash(user.email)} />
                <MetaRow label="Username" value={displayOrDash(user.username)} />
                <MetaRow label="Role" value={displayOrDash(user.roleName)} />
                <MetaRow label="User id" value={String(user.id)} />
              </dl>
              {!isSelf ? (
                <p className="pt-4 text-xs text-muted-foreground">
                  <Link className="underline-offset-2 hover:underline" to={`/tenants/${user.id}`}>
                    Open tenant record
                  </Link>
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-semibold">E-sign</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Authorized signature used on invoices.
              </p>
              <div className="mt-4 flex min-h-[96px] items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 p-4">
                {view.eSignImageUrl ? (
                  <LilyAuthenticatedFileImage
                    source={view.eSignImageUrl}
                    alt="E-sign"
                    imgClassName="max-h-24 max-w-full object-contain"
                    minHeightClass="min-h-16"
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">No e-sign uploaded</p>
                )}
              </div>
            </div>
          </aside>

          <div className="min-w-0 space-y-6">
            <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-semibold">Name</h2>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <MetaRow label="First name" value={displayOrDash(view.firstName)} />
                <MetaRow label="Last name" value={displayOrDash(view.lastName)} />
              </dl>
            </section>

            <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-semibold">Contact</h2>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <MetaRow label="Phone" value={displayOrDash(view.phoneNumber)} />
                <MetaRow label="Passport no." value={displayOrDash(view.passportNo)} />
                <MetaRow label="Nationality" value={displayOrDash(view.nationality)} />
                <MetaRow label="Address" value={displayOrDash(view.address)} wide />
              </dl>
            </section>

            <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-semibold">Company / billing</h2>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <MetaRow label="Company name" value={displayOrDash(view.tenantCompanyName)} />
                <MetaRow label="Tax ID" value={displayOrDash(view.tenantTaxId)} />
                <MetaRow
                  label="Billing address"
                  value={displayOrDash(view.tenantBillingAddress)}
                  wide
                />
              </dl>
            </section>
          </div>
        </div>
      )}

      <Dialog
        open={editOpen}
        onOpenChange={(open) => {
          if (saveMutation.isPending) return;
          if (open) openEdit();
          else setEditOpen(false);
        }}
      >
        <DialogContent className="flex max-h-[min(92vh,880px)] w-full max-w-[min(720px,calc(100vw-1.5rem))] flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="border-b border-border px-6 py-4">
            <DialogTitle>Edit profile</DialogTitle>
            <DialogDescription>
              Update name, contact, billing, and e-sign. Email and username stay as they are.
            </DialogDescription>
          </DialogHeader>
          {form ? (
            <form
              id="admin-profile-edit-form"
              className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5"
              onSubmit={(e) => {
                e.preventDefault();
                saveMutation.mutate(form);
              }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="profile-first-name">First name</Label>
                  <Input
                    id="profile-first-name"
                    value={form.firstName}
                    onChange={(e) => patch("firstName", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-last-name">Last name</Label>
                  <Input
                    id="profile-last-name"
                    value={form.lastName}
                    onChange={(e) => patch("lastName", e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-phone">Phone</Label>
                <Input
                  id="profile-phone"
                  type="tel"
                  value={form.phoneNumber}
                  onChange={(e) => patch("phoneNumber", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-address">Address</Label>
                <Textarea
                  id="profile-address"
                  rows={3}
                  value={form.address}
                  onChange={(e) => patch("address", e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="profile-passport">Passport no.</Label>
                  <Input
                    id="profile-passport"
                    value={form.passportNo}
                    onChange={(e) => patch("passportNo", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-nationality">Nationality</Label>
                  <Input
                    id="profile-nationality"
                    value={form.nationality}
                    onChange={(e) => patch("nationality", e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-company">Company name</Label>
                <Input
                  id="profile-company"
                  value={form.tenantCompanyName}
                  onChange={(e) => patch("tenantCompanyName", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-tax">Tax ID</Label>
                <Input
                  id="profile-tax"
                  value={form.tenantTaxId}
                  onChange={(e) => patch("tenantTaxId", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-billing">Billing address</Label>
                <Textarea
                  id="profile-billing"
                  rows={3}
                  value={form.tenantBillingAddress}
                  onChange={(e) => patch("tenantBillingAddress", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>E-sign</Label>
                <input
                  ref={eSignInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploadingESign}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void onPickESign(file);
                  }}
                />
                {form.eSignImageUrl ? (
                  <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
                    <LilyAuthenticatedFileImage
                      source={form.eSignImageUrl}
                      alt="E-sign"
                      imgClassName="max-h-16 max-w-[180px] object-contain"
                      minHeightClass="min-h-10"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={uploadingESign}
                        onClick={() => eSignInputRef.current?.click()}
                      >
                        {uploadingESign ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Upload className="size-3.5" />
                        )}
                        Change
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10"
                        disabled={uploadingESign}
                        onClick={() => patch("eSignImageUrl", "")}
                      >
                        <Trash2 className="size-3.5" />
                        Remove
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={uploadingESign}
                    onClick={() => eSignInputRef.current?.click()}
                  >
                    {uploadingESign ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Upload className="size-4" />
                    )}
                    {uploadingESign ? "Uploading…" : "Upload e-sign image"}
                  </Button>
                )}
              </div>
            </form>
          ) : null}
          <DialogFooter className="border-t border-border px-6 py-4">
            <Button
              type="button"
              variant="outline"
              disabled={saveMutation.isPending}
              onClick={() => setEditOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={saveMutation.isPending || !form}
              onClick={() => {
                if (form) saveMutation.mutate(form);
              }}
            >
              {saveMutation.isPending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
