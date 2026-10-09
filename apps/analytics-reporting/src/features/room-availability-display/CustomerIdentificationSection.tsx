import { useEffect, useState } from "react";
import { useDebounce } from "@repo/hooks";
import {
  Button,
  Input,
  Label,
} from "@repo/ui";
import {
  AlertCircle,
  Building2,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  generateDefaultUsername,
  generateSecurePassword,
} from "./walk-in-customer.utils";

import { lilyContractClient } from "../../shared/api/lily-contract-client";

export type CustomerIdentificationMode = "SEARCH" | "EXISTING_SELECTED" | "WALK_IN";

export type WalkInCustomerData = {
  customerType: "INDIVIDUAL" | "CORPORATE";
  name: string;
  email: string;
  username: string;
  password: string;
  phone: string;
};

export type MockLilyUser = {
  id: number | string;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
};

export type CustomerIdentificationProps = {
  selectedUser: MockLilyUser | null;
  onSelectUser: (user: MockLilyUser | null) => void;
  walkInData: WalkInCustomerData;
  onChangeWalkInData: (data: WalkInCustomerData) => void;
  mode: CustomerIdentificationMode;
  onModeChange: (mode: CustomerIdentificationMode) => void;
};

export function CustomerIdentificationSection({
  selectedUser,
  onSelectUser,
  walkInData,
  onChangeWalkInData,
  mode,
  onModeChange,
}: CustomerIdentificationProps) {
  const [searchEmail, setSearchEmail] = useState("");
  const debouncedSearch = useDebounce(searchEmail, 250);
  const [searchResults, setSearchResults] = useState<MockLilyUser[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isUsernameCustomized, setIsUsernameCustomized] = useState(false);

  // Search effect: query real database via Lily users API
  useEffect(() => {
    if (mode !== "SEARCH") return;
    const q = debouncedSearch.trim();
    if (!q) {
      setSearchResults([]);
      setHasSearched(false);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    setHasSearched(true);
    let cancelled = false;

    const filter = q.includes("@") ? { email: q } : { email: q };

    lilyContractClient
      .post<{ data?: MockLilyUser[]; success?: boolean; message?: string }>("/users/pageable", {
        pageNumber: 1,
        pageSize: 20,
        sortBy: "username",
        sortOrder: "ASC",
        filter,
      })
      .then(async (res) => {
        if (cancelled) return;
        let items = res.data?.data || [];
        if (items.length === 0 && !q.includes("@")) {
          try {
            const userRes = await lilyContractClient.post<{ data?: MockLilyUser[] }>("/users/pageable", {
              pageNumber: 1,
              pageSize: 20,
              sortBy: "username",
              sortOrder: "ASC",
              filter: { username: q },
            });
            if (!cancelled && userRes.data?.data && userRes.data.data.length > 0) {
              items = userRes.data.data;
            }
          } catch {
            // ignore
          }
        }
        if (!cancelled) {
          setSearchResults(items);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSearchResults([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsSearching(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, mode]);

  const handleSelectExisting = (u: MockLilyUser) => {
    onSelectUser(u);
    onModeChange("EXISTING_SELECTED");
  };

  const handleStartWalkIn = () => {
    const defaultEmail = searchEmail.trim();
    const defaultPass = generateSecurePassword();
    onChangeWalkInData({
      ...walkInData,
      email: defaultEmail,
      password: defaultPass,
      username: generateDefaultUsername(walkInData.name || defaultEmail.split("@")[0] || "guest"),
    });
    setIsUsernameCustomized(false);
    onModeChange("WALK_IN");
  };

  const handleResetToSearch = () => {
    onSelectUser(null);
    onModeChange("SEARCH");
    setSearchEmail("");
    setSearchResults([]);
    setHasSearched(false);
  };

  const handleNameChange = (name: string) => {
    const updated = { ...walkInData, name };
    if (!isUsernameCustomized) {
      updated.username = generateDefaultUsername(name);
    }
    onChangeWalkInData(updated);
  };

  const handleRegeneratePassword = () => {
    onChangeWalkInData({
      ...walkInData,
      password: generateSecurePassword(),
    });
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-primary" />
          <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Customer Identification
          </Label>
        </div>
        {mode === "EXISTING_SELECTED" ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
            <UserCheck className="size-3" /> Existing Account
          </span>
        ) : mode === "WALK_IN" ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-[10px] font-bold text-primary">
            <UserPlus className="size-3" /> New Customer (Auto-register)
          </span>
        ) : null}
      </div>

      {/* MODE 1: SEARCH STATE */}
      {mode === "SEARCH" && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Find customer by email or username (e.g. kornkanok@example.com)…"
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              className="pl-9 pr-8 text-sm"
              autoFocus
            />
            {searchEmail && (
              <button
                type="button"
                onClick={() => setSearchEmail("")}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Loading Indicator */}
          {isSearching && (
            <p className="text-xs text-muted-foreground animate-pulse">
              Searching customer accounts…
            </p>
          )}

          {/* Search Results Dropdown List */}
          {!isSearching && searchResults.length > 0 && (
            <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden divide-y divide-border/60">
              <div className="bg-muted/40 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Matching Registered Customers ({searchResults.length})
              </div>
              <div className="max-h-48 overflow-y-auto divide-y divide-border/60">
                {searchResults.map((u) => {
                  const fullName = [u.firstName?.trim(), u.lastName?.trim()]
                    .filter(Boolean)
                    .join(" ")
                    .trim() || u.username || `User #${u.id}`;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handleSelectExisting(u)}
                      className="w-full flex items-center justify-between p-2.5 text-left text-xs transition-colors hover:bg-accent/70 group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                          {fullName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground truncate">{fullName}</p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {u.email} {u.username ? `· @${u.username}` : ""}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                        Select →
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* No existing user found banner */}
          {!isSearching && hasSearched && searchResults.length === 0 && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="size-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div>
                  <p className="font-bold text-foreground">No existing customer account found</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    No registered account matches &ldquo;{searchEmail}&rdquo;.
                  </p>
                </div>
              </div>
              <div className="pt-1 flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="default"
                  onClick={handleStartWalkIn}
                  className="h-8 text-xs font-semibold gap-1.5 shadow-xs"
                >
                  <UserPlus className="size-3.5" />
                  Create New Customer
                </Button>
              </div>
            </div>
          )}

          {/* Quick Direct Create New Customer Option when empty */}
          {!hasSearched && (
            <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
              <span>Customer does not have an account?</span>
              <button
                type="button"
                onClick={handleStartWalkIn}
                className="font-semibold text-primary hover:underline inline-flex items-center gap-1"
              >
                <Plus className="size-3" /> Create New Customer
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: EXISTING CUSTOMER SELECTED */}
      {mode === "EXISTING_SELECTED" && selectedUser && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold text-sm">
              {(selectedUser.firstName || selectedUser.username || "U").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-bold text-sm text-foreground truncate">
                  {[selectedUser.firstName, selectedUser.lastName].filter(Boolean).join(" ") ||
                    selectedUser.username}
                </p>
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.2 text-[9px] font-bold text-emerald-800 dark:text-emerald-300">
                  Registered Account
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                {selectedUser.email} {selectedUser.username ? `· @${selectedUser.username}` : ""}{" "}
                · ID #{selectedUser.id}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetToSearch}
            className="h-7 text-xs border-border shrink-0"
          >
            Change
          </Button>
        </div>
      )}

      {/* MODE 3: CREATE NEW CUSTOMER REGISTRATION FORM */}
      {mode === "WALK_IN" && (
        <div className="space-y-3.5 pt-1">
          {/* Top Switcher / Info */}
          <div className="flex items-center justify-between text-xs border-b border-border/70 pb-2">
            <div className="flex items-center gap-1.5 text-primary font-semibold">
              <Sparkles className="size-3.5" />
              <span>Create New Customer Details</span>
            </div>
            <button
              type="button"
              onClick={handleResetToSearch}
              className="text-muted-foreground hover:text-foreground text-[11px] hover:underline"
            >
              ← Search existing account
            </button>
          </div>

          {/* Customer Type Radio */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold text-muted-foreground">Customer Type</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={walkInData.customerType === "INDIVIDUAL" ? "default" : "outline"}
                className="h-7 text-xs flex-1"
                onClick={() => onChangeWalkInData({ ...walkInData, customerType: "INDIVIDUAL" })}
              >
                <User className="size-3 mr-1" /> Individual
              </Button>
              <Button
                type="button"
                size="sm"
                variant={walkInData.customerType === "CORPORATE" ? "default" : "outline"}
                className="h-7 text-xs flex-1"
                onClick={() => onChangeWalkInData({ ...walkInData, customerType: "CORPORATE" })}
              >
                <Building2 className="size-3 mr-1" /> Company / Corporate
              </Button>
            </div>
          </div>

          {/* Full Name & Email */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold text-foreground">
                {walkInData.customerType === "CORPORATE" ? "Company Name *" : "Full Name *"}
              </Label>
              <Input
                type="text"
                placeholder={walkInData.customerType === "CORPORATE" ? "Acme Co., Ltd." : "e.g. Kornkanok Somchai"}
                value={walkInData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                required
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold text-foreground">Email Address *</Label>
              <Input
                type="email"
                placeholder="customer@example.com"
                value={walkInData.email}
                onChange={(e) => onChangeWalkInData({ ...walkInData, email: e.target.value })}
                required
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* Auto-Generated Username & Password */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label className="text-[11px] font-semibold text-foreground">Username (Auto)</Label>
                <span className="text-[10px] text-muted-foreground font-mono">
                  @{walkInData.username || "username"}
                </span>
              </div>
              <Input
                type="text"
                placeholder="auto_username"
                value={walkInData.username}
                onChange={(e) => {
                  setIsUsernameCustomized(true);
                  onChangeWalkInData({ ...walkInData, username: e.target.value.toLowerCase().trim() });
                }}
                required
                className="h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label className="text-[11px] font-semibold text-foreground">Password (Auto)</Label>
                <button
                  type="button"
                  onClick={handleRegeneratePassword}
                  className="text-[10px] font-semibold text-primary hover:underline inline-flex items-center gap-1"
                  title="Generate new random password"
                >
                  <RefreshCw className="size-2.5" /> Regenerate
                </button>
              </div>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={walkInData.password}
                  onChange={(e) => onChangeWalkInData({ ...walkInData, password: e.target.value })}
                  required
                  className="h-8 pr-7 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-2 top-2 text-muted-foreground hover:text-foreground"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Phone Number */}
          <div className="space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">Phone Number (Optional)</Label>
            <Input
              type="tel"
              placeholder="+66 81 234 5678"
              value={walkInData.phone}
              onChange={(e) => onChangeWalkInData({ ...walkInData, phone: e.target.value })}
              className="h-8 text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
}
