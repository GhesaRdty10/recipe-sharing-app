import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';

export default function Index() {
  const { session, onboardingSeen } = useAuth();
  return <Redirect href={session || onboardingSeen ? '/(tabs)' : '/welcome'} />;
}
