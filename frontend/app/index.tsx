import { Redirect } from 'expo-router';

// Entry point: send everyone to login for now. Later, check the stored session here.
export default function Index() {
  return <Redirect href="/login" />;
}
