import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Cloud,
  RefreshCw,
} from 'lucide-react';
import { useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useRemoteStore } from '@/stores/remoteStore';

function ProgressBar({
  received,
  total,
}: {
  received: number;
  total: number;
}): JSX.Element {
  const pct =
    total > 0 ? Math.min(100, Math.round((received / total) * 100)) : 0;
  return (
    <div className="h-1.5 w-32 overflow-hidden rounded-full bg-muted">
      <div
        className="h-full bg-primary transition-all"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Toolbar exposing fetch, pull and push with live progress feedback. */
export function RemoteBar(): JSX.Element | null {
  const remotes = useRemoteStore((state) => state.remotes);
  const selectedRemote = useRemoteStore((state) => state.selectedRemote);
  const running = useRemoteStore((state) => state.running);
  const progress = useRemoteStore((state) => state.progress);
  const message = useRemoteStore((state) => state.message);
  const error = useRemoteStore((state) => state.error);
  const init = useRemoteStore((state) => state.init);
  const dispose = useRemoteStore((state) => state.dispose);
  const selectRemote = useRemoteStore((state) => state.selectRemote);
  const fetch = useRemoteStore((state) => state.fetch);
  const pull = useRemoteStore((state) => state.pull);
  const push = useRemoteStore((state) => state.push);

  useEffect(() => {
    void init();
    return () => dispose();
  }, [init, dispose]);

  if (remotes.length === 0) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Cloud className="h-4 w-4" /> No remotes
      </div>
    );
  }

  const busy = running !== null;

  return (
    <div className="flex items-center gap-2">
      {remotes.length > 1 ? (
        <select
          className="h-7 rounded-md border border-input bg-background px-2 text-xs"
          value={selectedRemote ?? ''}
          onChange={(event) => selectRemote(event.target.value)}
          aria-label="Remote"
        >
          {remotes.map((remote) => (
            <option key={remote} value={remote}>
              {remote}
            </option>
          ))}
        </select>
      ) : null}

      <Button
        variant="ghost"
        size="sm"
        className="h-7 gap-1 px-2 text-xs"
        disabled={busy}
        onClick={() => void fetch()}
      >
        <RefreshCw
          className={cn('h-3.5 w-3.5', running === 'fetch' && 'animate-spin')}
        />
        Fetch
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 gap-1 px-2 text-xs"
        disabled={busy}
        onClick={() => void pull()}
      >
        <ArrowDownToLine className="h-3.5 w-3.5" /> Pull
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 gap-1 px-2 text-xs"
        disabled={busy}
        onClick={() => void push()}
      >
        <ArrowUpFromLine className="h-3.5 w-3.5" /> Push
      </Button>

      {busy && progress ? (
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <ProgressBar received={progress.received} total={progress.total} />
          <span>{`${progress.phase} ${progress.received}/${progress.total}`}</span>
        </div>
      ) : null}

      {!busy && error ? (
        <span
          className="max-w-[16rem] truncate text-[11px] text-destructive"
          title={error}
        >
          {error}
        </span>
      ) : null}
      {!busy && !error && message ? (
        <span
          className="max-w-[16rem] truncate text-[11px] text-muted-foreground"
          title={message}
        >
          {message}
        </span>
      ) : null}
    </div>
  );
}
