/**
 * Fixed backdrop: pure black with a very faint, thin grid that fades out toward the edges.
 * Sits behind everything (-z-10) and never receives pointer events.
 */
export default function AmbientBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-black">
      <div className="fx-grid-lines absolute inset-0 [mask-image:radial-gradient(ellipse_90%_75%_at_50%_25%,#000_20%,transparent_85%)]" />
    </div>
  );
}
