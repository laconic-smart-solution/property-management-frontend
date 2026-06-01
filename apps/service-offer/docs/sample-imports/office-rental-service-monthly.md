# Sample import: Office rental service (monthly)

Use this text in **Word** or **Google Docs**, then save as **PDF** or **DOCX** and upload on **Add service → Import from document → Extract fields**. Adjust amounts and codes to match your catalog.

Requires a configured OpenAI key on the backend for extraction. See `lily-backend` `ServiceOfferImportServiceImpl`.

---

## Service catalog — Office rental

**Service name:** Office rental service

**Service code:** OFF-RENT-MTH

**Standard price (catalog):** 25,000 THB per month

**Billing cycle:** MONTHLY

**Minimum contract period:** 12 months

**Description:**  
Provision of a fitted office workspace for business use, including exclusive use of the designated office unit, shared building access during agreed hours, use of common areas as per building rules, and standard landlord maintenance of structural elements and building systems. Tenant is responsible for utilities and services separately metered or invoiced unless otherwise stated.

**Internal notes:**  
Service offer for lump-sum monthly office rent. Adjust area size, floor, and unit reference in the signed lease. VAT handling per local rules and contract.

## Default charges — fee schedule

| Charge name            | Type         | Amount (THB) | Pricing | Due              |
|------------------------|--------------|-------------:|---------|------------------|
| Monthly office rent    | RENT         | 25,000       | Fixed   | 1st of each month |
| Security deposit       | DEPOSIT      | 50,000       | Fixed   | Upon signing      |
| Electricity (estimated)| UTILITY      | 2,500        | Fixed   | End of month      |
| Service / facility fee | SERVICE_FEE  | 1,200        | Fixed   | Start of month    |

## Payment terms

- Monthly rent is **25,000 THB**, billed **monthly** on a **calendar-month** basis, due on the **1st** of each month.
- Security deposit **50,000 THB** due **upfront** before handover.
- Utilities billed **at month end** where applicable.
