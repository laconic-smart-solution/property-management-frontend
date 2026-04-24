import { readFileAsPersisted, newSvoFileId } from "@service-offer/shared/lib/svo-file-encode";
import {
  readServiceOffers,
  writeServiceOffers,
} from "@service-offer/shared/lib/svo-service-offer-storage";
import type { SvoPersistedFile, SvoServiceOffer } from "@service-offer/shared/types/svo-api.types";

export const svoServiceOfferService = {
  list: async (): Promise<SvoServiceOffer[]> => {
    return [...readServiceOffers()].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  },

  getById: async (id: string): Promise<SvoServiceOffer | null> => {
    return readServiceOffers().find((s) => s.id === id) ?? null;
  },

  create: async (input: Omit<SvoServiceOffer, "id" | "createdAt" | "updatedAt">): Promise<SvoServiceOffer> => {
    const now = new Date().toISOString();
    const id = `svo-${Date.now()}`;
    const row: SvoServiceOffer = {
      ...input,
      id,
      createdAt: now,
      updatedAt: now,
    };
    const next = [row, ...readServiceOffers()];
    writeServiceOffers(next);
    return row;
  },

  update: async (id: string, patch: Partial<SvoServiceOffer>): Promise<SvoServiceOffer> => {
    const now = new Date().toISOString();
    const existing = readServiceOffers();
    const idx = existing.findIndex((s) => s.id === id);
    if (idx < 0) throw new Error("Service not found");
    const merged: SvoServiceOffer = { ...existing[idx]!, ...patch, id, updatedAt: now };
    const next = [...existing];
    next[idx] = merged;
    writeServiceOffers(next);
    return merged;
  },

  remove: async (id: string): Promise<void> => {
    const next = readServiceOffers().filter((s) => s.id !== id);
    writeServiceOffers(next);
  },
};

export type AgreementAndLinkedInput = {
  agreement: File;
  linked: File[];
};

/**
 * Build persisted file payloads for create/update flows.
 */
export async function svoBuildPersistedFiles(
  input: AgreementAndLinkedInput,
): Promise<{ agreementTemplate: SvoPersistedFile; linkedDocuments: SvoPersistedFile[] }> {
  const agId = newSvoFileId();
  const agreementTemplate = await readFileAsPersisted(input.agreement, agId);
  const linkedDocuments: SvoPersistedFile[] = [];
  for (const f of input.linked) {
    linkedDocuments.push(await readFileAsPersisted(f, newSvoFileId()));
  }
  return { agreementTemplate, linkedDocuments };
}
