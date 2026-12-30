"use client";

import { useRef, useState } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";

import { FormDialog } from "@/components/forms/form-dialog";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import { getInviteUrl, getInviteWhatsAppUrl } from "../users.utils";

interface InviteLinkDialogProps {
  name: string;
  token: string;
  onClose: () => void;
}

export function InviteLinkDialog({
  name,
  token,
  onClose,
}: InviteLinkDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isCopied, setIsCopied] = useState(false);
  const url = getInviteUrl(token);

  async function copy() {
    inputRef.current?.select();
    try {
      await navigator.clipboard.writeText(url);
      setIsCopied(true);
    } catch {
      // Not allowed, or not on https. The link is selected, to copy by hand.
    }
  }

  return (
    <FormDialog
      title="Send this link"
      description={`Send it only to ${name}. Whoever opens it can choose the password. It works once, for 7 days.`}
      onClose={onClose}
    >
      <Input
        ref={inputRef}
        readOnly
        value={url}
        aria-label="Invite link"
        onFocus={(event) => event.target.select()}
      />
      <DialogFooter>
        <Button variant="outline" onClick={copy}>
          {isCopied ? <Check /> : <Copy />}
          {isCopied ? "Copied" : "Copy link"}
        </Button>
        <Button asChild>
          <a
            href={getInviteWhatsAppUrl(name, url)}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle />
            WhatsApp
          </a>
        </Button>
      </DialogFooter>
    </FormDialog>
  );
}
