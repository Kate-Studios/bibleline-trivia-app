import { useRef, type ReactElement } from "react";
import { Button } from "./button";
import {
  Dialog, DialogClose, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "./dialog";

export function ConfirmAction({ action, description, onConfirm, children }: {
  action: string;
  description: string;
  onConfirm: () => void;
  children: ReactElement;
}) {
  const cancel = useRef<HTMLButtonElement>(null);

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent onOpenAutoFocus={(event) => {
        if (cancel.current) {
          event.preventDefault();
          cancel.current.focus();
        }
      }}>
        <DialogHeader>
          <DialogTitle>{action}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button ref={cancel} type="button" variant="outline" className="bibleline-dialog-cancel">Cancel</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button type="button" variant="destructive" className="bibleline-dialog-confirm" onClick={onConfirm}>{action}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
