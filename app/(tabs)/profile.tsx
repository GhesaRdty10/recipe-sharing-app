import { TabPlaceholder } from '../../components/ui';
import { Profile as ProfileView } from '../../components/Profile';
import { useAuth } from '../../context/AuthContext';

export default function Profile() {
  const { session, requireSignIn } = useAuth();
  if (!session) {
    return (
      <TabPlaceholder title="Profile" description="Sign in to view your profile and the recipes you share."
        action={{ label: 'Sign in', onPress: () => requireSignIn('view your profile') }} />
    );
  }
  return <ProfileView key={session.user.id} id={session.user.id} ownTab />;
}
