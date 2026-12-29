"use client";

import { useState } from "react";
import { Download, Loader2, Share2, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
  ReportOptionsDialog,
  type ReportOptions,
} from "./report-options-dialog";

/** Browsers decide by the kind of file, so an empty one is enough to ask */
function canShareFiles() {
  const file = new File([], "report.pdf", { type: "application/pdf" });
  return !!navigator.canShare?.({ files: [file] });
}

async function share(file: File, title: string) {
  try {
    await navigator.share({ files: [file], title });
  } catch (error) {
    // Closing the share sheet is not an error
    if ((error as Error).name !== "AbortError") {
      toast.error("Couldn't share. Try Download.");
    }
  }
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  // Safari still needs it for a moment after the click
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

interface ReportActionsProps {
  title: string;
  /** undefined while it is being made */
  file: File | undefined;
  /** Shown instead of the buttons */
  error?: { message: string; onRetry: () => void };
  options: ReportOptions;
  onOptionsChange: (options: ReportOptions) => void;
}

/** A bar above the bottom tabs on phones, and part of the page header on larger screens. */
export function ReportActions({
  title,
  file,
  error,
  options,
  onOptionsChange,
}: ReportActionsProps) {
  const [canShare] = useState(canShareFiles);
  const [isChoosing, setIsChoosing] = useState(false);

  /** The main button is the last one, nearest to the thumb */
  function renderButton(
    label: string,
    Icon: typeof Download,
    isMain: boolean,
    onClick: (file: File) => void
  ) {
    return (
      <Button
        variant={isMain ? "default" : "outline"}
        className="flex-1 md:flex-none"
        disabled={!file}
        onClick={() => file && onClick(file)}
      >
        {file ? <Icon /> : <Loader2 className="animate-spin" aria-hidden />}
        {label}
      </Button>
    );
  }

  return (
    <div
      // Makes the page leave room for the bar
      data-slot="floating-action"
      className="flex shrink-0 items-center gap-2 max-md:fixed max-md:inset-x-0 max-md:bottom-[calc(4rem+env(safe-area-inset-bottom))] max-md:z-20 max-md:border-t max-md:border-border max-md:bg-card max-md:px-4 max-md:py-2"
    >
      <Button
        variant="outline"
        size="icon"
        aria-label="PDF options"
        onClick={() => setIsChoosing(true)}
      >
        <SlidersHorizontal />
      </Button>

      {error ? (
        <>
          <p role="alert" className="min-w-0 flex-1 text-sm text-destructive">
            {error.message}
          </p>
          <Button variant="outline" onClick={error.onRetry}>
            Try again
          </Button>
        </>
      ) : (
        <>
          {renderButton("Download", Download, !canShare, download)}
          {canShare &&
            renderButton("Share", Share2, true, (ready) => share(ready, title))}
        </>
      )}

      {isChoosing && (
        <ReportOptionsDialog
          value={options}
          onChange={onOptionsChange}
          onClose={() => setIsChoosing(false)}
        />
      )}
    </div>
  );
}
