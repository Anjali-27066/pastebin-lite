import { Suspense } from "react";
import PasteViewer from "./paste-viewer";

async function PastePageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PasteViewer id={id} />;
}

function LoadingPaste() {
  return <main className="loading-placeholder" aria-live="polite">Opening your paste…</main>;
}

export default function PastePage({ params }: PageProps<"/[id]">) {
  return (
    <Suspense fallback={<LoadingPaste />}>
      <PastePageContent params={params} />
    </Suspense>
  );
}
