import { useEffect } from 'react';

import { WelcomeScreen } from '@/components/WelcomeScreen';
import { Workspace } from '@/components/Workspace';
import { useRepositoryStore } from '@/stores/repositoryStore';

/** Application root: shows the welcome screen until a repository is active. */
export default function App(): JSX.Element {
  const current = useRepositoryStore((state) => state.current);
  const initialize = useRepositoryStore((state) => state.initialize);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  return current ? <Workspace /> : <WelcomeScreen />;
}
