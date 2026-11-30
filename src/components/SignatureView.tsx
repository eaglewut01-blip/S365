import { SIGNATURE_HEIGHT, SIGNATURE_WIDTH, isSignature } from "@/lib/signature";

// Shows a stored signature in light strokes on the theme's dark panel. (It was
// dark ink on a white slip, which a browser's forced dark mode turned into a
// black box with nothing visible.)
// Sessions carried over from the previous system have a small picture instead
// (`image`, dark ink on a clear background), shown in the same frame.
export function SignatureView({ signature, image, className }: { signature: string | null | undefined; image?: string | null; className?: string }) {
  const frame = `border border-border-strong bg-panel-raised text-text-hi ${(className ?? "h-14 w-32 rounded-md").replace(/\bbg-white\b/g, "")}`;
  if (image && image.startsWith("data:image/png;base64,")) {
    // Stored as dark ink (so it prints in Excel); inverted here to sit light on the dark panel.
    // A data URL a few hundred bytes long: next/image would add nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="ลายเซ็นลูกค้า" className={`${frame} object-contain`} style={{ filter: "invert(1)", backgroundColor: "#dbdbdc" }} />;
  }
  if (!isSignature(signature)) return null;
  return (
    <svg viewBox={`0 0 ${SIGNATURE_WIDTH} ${SIGNATURE_HEIGHT}`} role="img" aria-label="ลายเซ็นลูกค้า" className={frame}>
      <path d={signature} fill="none" stroke="currentColor" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
