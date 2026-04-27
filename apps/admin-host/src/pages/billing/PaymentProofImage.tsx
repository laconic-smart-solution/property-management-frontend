import { LilyAuthenticatedFileImage } from "@/pages/billing/LilyAuthenticatedFileImage";

type PaymentProofImageProps = {
  /** Raw value from tax-invoice image-note API ({@link TaxInvoiceImageNote.imageUrl}). */
  imageUrl: string;
  className?: string;
  imgClassName?: string;
};

/** Payment proof row — same authenticated load as unit images. */
export function PaymentProofImage({
  imageUrl,
  className,
  imgClassName,
}: PaymentProofImageProps) {
  return (
    <LilyAuthenticatedFileImage
      source={imageUrl}
      alt="Payment proof"
      className={className}
      imgClassName={imgClassName ?? "max-h-56 w-full object-contain bg-stone-50"}
    />
  );
}
