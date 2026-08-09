/**
 * Public marketing home at `/home` — the Fire-safe / Water-wise hero and ZIP quick look.
 */

import { useRouter } from 'expo-router';

import { WelcomeScreen } from '@/components/WelcomeScreen';
import { newUserId, useSession } from '@/session';

export default function HomeRoute() {
  const { signIn, accountsEnabled } = useSession();
  const router = useRouter();

  return (
    <WelcomeScreen
      onStart={() => (accountsEnabled ? router.push('/signin') : signIn(newUserId()))}
    />
  );
}
