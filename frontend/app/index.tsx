import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { isSignedIn } from '../src/api/auth';

// Entry point: signed-in users go to the app, everyone else to login.
export default function Index() {
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    isSignedIn().then((ok) => setTarget(ok ? '/(tabs)' : '/login'));
  }, []);

  if (!target) return null;
  return <Redirect href={target as '/login'} />;
}
