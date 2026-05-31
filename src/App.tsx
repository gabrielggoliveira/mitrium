import { useEffect } from 'react';

import { WelcomeScreen } from '@/components/WelcomeScreen';
import { useRepositoryStore } from '@/stores/repositoryStore';

/** Application root: shows the welcome screen until a repository is active. */
export default function App(): JSX.Element {
  const current = useRepositoryStore((state) => state.current);
  const initialize = useRepositoryStore((state) => state.initialize);
  const close = useRepositoryStore((state) => state.close);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  if (!current) {
    return <WelcomeScreen />;
  }

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">{current.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{current.path}</p>
        <button
          type="button"
          className="mt-4 text-sm text-primary underline"
          onClick={close}
        >
          Close repository
        </button>
      </div>
    </div>
  );
}
