import { Check, GitBranch, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { BranchFormDialog } from '@/components/branches/BranchFormDialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useBranchStore } from '@/stores/branchStore';
import type { BranchInfo } from '@/types/git';

type DialogMode =
  | { type: 'none' }
  | { type: 'create' }
  | { type: 'rename'; branch: BranchInfo }
  | { type: 'delete'; branch: BranchInfo };

function AheadBehind({ branch }: { branch: BranchInfo }): JSX.Element | null {
  if (branch.ahead === 0 && branch.behind === 0) {
    return null;
  }
  return (
    <span className="ml-1 flex items-center gap-1 text-[10px] text-muted-foreground">
      {branch.ahead > 0 ? <span>↑{branch.ahead}</span> : null}
      {branch.behind > 0 ? <span>↓{branch.behind}</span> : null}
    </span>
  );
}

interface BranchRowProps {
  branch: BranchInfo;
  onCheckout: (name: string) => void;
  onRename: (branch: BranchInfo) => void;
  onDelete: (branch: BranchInfo) => void;
}

function BranchRow({
  branch,
  onCheckout,
  onRename,
  onDelete,
}: BranchRowProps): JSX.Element {
  return (
    <li
      className={cn(
        'group flex items-center gap-1 rounded px-2 py-1 text-sm hover:bg-accent',
        branch.isHead && 'bg-accent/60',
      )}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
        onDoubleClick={() => onCheckout(branch.name)}
        title={`Double-click to check out ${branch.name}`}
      >
        {branch.isHead ? (
          <Check className="h-3.5 w-3.5 shrink-0 text-success" />
        ) : (
          <GitBranch className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        )}
        <span className={cn('truncate', branch.isHead && 'font-semibold')}>
          {branch.name}
        </span>
        <AheadBehind branch={branch} />
      </button>
      {!branch.isRemote ? (
        <span className="flex shrink-0 gap-0.5 opacity-0 group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => onRename(branch)}
            aria-label={`Rename ${branch.name}`}
          >
            <Pencil className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => onDelete(branch)}
            disabled={branch.isHead}
            aria-label={`Delete ${branch.name}`}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </span>
      ) : null}
    </li>
  );
}

/** Sidebar listing local and remote branches with management actions. */
export function BranchSidebar(): JSX.Element {
  const branches = useBranchStore((state) => state.branches);
  const error = useBranchStore((state) => state.error);
  const checkout = useBranchStore((state) => state.checkout);
  const create = useBranchStore((state) => state.create);
  const rename = useBranchStore((state) => state.rename);
  const remove = useBranchStore((state) => state.remove);
  const [dialog, setDialog] = useState<DialogMode>({ type: 'none' });

  const local = branches.filter((b) => !b.isRemote);
  const remote = branches.filter((b) => b.isRemote);

  const close = (): void => setDialog({ type: 'none' });

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-3 py-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Branches
        </h2>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={() => setDialog({ type: 'create' })}
          aria-label="Create branch"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {error ? (
        <p className="mx-2 mb-2 rounded border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs text-destructive">
          {error}
        </p>
      ) : null}

      <div className="min-h-0 flex-1 overflow-auto px-1 pb-2">
        <p className="px-2 pb-1 pt-2 text-[10px] font-medium uppercase text-muted-foreground/70">
          Local
        </p>
        <ul className="space-y-0.5">
          {local.map((branch) => (
            <BranchRow
              key={branch.fullName}
              branch={branch}
              onCheckout={(name) => void checkout(name)}
              onRename={(b) => setDialog({ type: 'rename', branch: b })}
              onDelete={(b) => setDialog({ type: 'delete', branch: b })}
            />
          ))}
        </ul>

        {remote.length > 0 ? (
          <>
            <p className="px-2 pb-1 pt-3 text-[10px] font-medium uppercase text-muted-foreground/70">
              Remote
            </p>
            <ul className="space-y-0.5">
              {remote.map((branch) => (
                <BranchRow
                  key={branch.fullName}
                  branch={branch}
                  onCheckout={(name) => void checkout(name)}
                  onRename={(b) => setDialog({ type: 'rename', branch: b })}
                  onDelete={(b) => setDialog({ type: 'delete', branch: b })}
                />
              ))}
            </ul>
          </>
        ) : null}
      </div>

      <BranchFormDialog
        open={dialog.type === 'create'}
        title="Create branch"
        confirmLabel="Create"
        placeholder="new-branch-name"
        onClose={close}
        onSubmit={async (name) => {
          const ok = await create(name);
          if (ok) {
            close();
          }
        }}
      />

      <BranchFormDialog
        open={dialog.type === 'rename'}
        title="Rename branch"
        confirmLabel="Rename"
        initialValue={dialog.type === 'rename' ? dialog.branch.name : ''}
        onClose={close}
        onSubmit={async (name) => {
          if (dialog.type !== 'rename') {
            return;
          }
          const ok = await rename(dialog.branch.name, name);
          if (ok) {
            close();
          }
        }}
      />

      <ConfirmDialog
        open={dialog.type === 'delete'}
        title="Delete branch"
        description={
          dialog.type === 'delete'
            ? `Delete branch "${dialog.branch.name}"? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onCancel={close}
        onConfirm={async () => {
          if (dialog.type !== 'delete') {
            return;
          }
          const ok = await remove(dialog.branch.name);
          if (ok) {
            close();
          }
        }}
      />
    </div>
  );
}
