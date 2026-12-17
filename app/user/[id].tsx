import { useLocalSearchParams } from 'expo-router';
import { Profile } from '../../components/Profile';
import { useAuth } from '../../context/AuthContext';

export default function AuthorProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  return <Profile key={`${id}/${session?.user.id ?? 'guest'}`} id={id} />;
}
