import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { FolderOpen } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { useRepositoryStore } from '@/stores/repositoryStore';

/** Props for the {@link CloneDialog} component. */
export interface CloneDialogProps {
  open: boolean;
  onClose: () => void;
}

function deriveFolderName(url: string): string {
  const trimmed = url
    .trim()
    .replace(/\.git$/, '')
    .replace(/\/$/, '');
  const segment = trimmed.split(/[/:]/).pop();
  return segment && segment.length > 0 ? segment : 'repository';
}

/** Dialog collecting a remote URL, destination and optional credentials. */
export function CloneDialog({ open, onClose }: CloneDialogProps): JSX.Element {
  const clone = useRepositoryStore((state) => state.clone);
  const loading = useRepositoryStore((state) => state.loading);
  const [url, setUrl] = useState('');
  const [parentDir, setParentDir] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const canSubmit = url.trim().length > 0 && parentDir.trim().length > 0;

  const pickDirectory = async (): Promise<void> => {
    const selected = await openDialog({ directory: true, multiple: false });
    if (typeof selected === 'string') {
      setParentDir(selected);
    }
  };

  const submit = async (): Promise<void> => {
    if (!canSubmit) {
      return;
    }
    const destination = `${parentDir.replace(/\/$/, '')}/${deriveFolderName(url)}`;
    await clone({
      url: url.trim(),
      destination,
      username: username.trim() || undefined,
      password: password.trim() || undefined,
    });
    if (!useRepositoryStore.getState().error) {
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      title="Clone repository"
      description="Clone a remote repository over HTTPS or SSH."
      onClose={onClose}
    >
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">
            Remote URL
          </label>
          <Input
            placeholder="https://github.com/user/repo.git"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            autoFocus
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">
            Destination folder
          </label>
          <div className="flex gap-2">
            <Input
              placeholder="/home/user/projects"
              value={parentDir}
              onChange={(event) => setParentDir(event.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void pickDirectory()}
              aria-label="Choose destination folder"
            >
              <FolderOpen className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <details className="rounded-md border border-border p-2">
          <summary className="cursor-pointer text-xs text-muted-foreground">
            Credentials (optional, for private HTTPS remotes)
          </summary>
          <div className="mt-2 space-y-2">
            <Input
              placeholder="Username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
            <Input
              type="password"
              placeholder="Password or token"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
        </details>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!canSubmit || loading}>
            {loading ? <Spinner label="Cloning…" /> : 'Clone'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
