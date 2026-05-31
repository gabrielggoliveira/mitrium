import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

/** Props for {@link BranchFormDialog}. */
export interface BranchFormDialogProps {
  open: boolean;
  title: string;
  confirmLabel: string;
  placeholder?: string;
  initialValue?: string;
  onClose: () => void;
  onSubmit: (value: string) => void | Promise<void>;
}

/** Dialog prompting for a single branch name (used for create and rename). */
export function BranchFormDialog({
  open,
  title,
  confirmLabel,
  placeholder,
  initialValue = '',
  onClose,
  onSubmit,
}: BranchFormDialogProps): JSX.Element {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    if (open) {
      setValue(initialValue);
    }
  }, [open, initialValue]);

  const trimmed = value.trim();

  return (
    <Dialog open={open} title={title} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (trimmed.length > 0) {
            void onSubmit(trimmed);
          }
        }}
      >
        <Input
          value={value}
          placeholder={placeholder}
          onChange={(event) => setValue(event.target.value)}
          autoFocus
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={trimmed.length === 0}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
