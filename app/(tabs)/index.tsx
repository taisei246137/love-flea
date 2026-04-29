import { Redirect } from 'expo-router';

export default function TabsIndex() {
  // Send users to the app Home screen which handles auth and content.
  return <Redirect href="/home" />;
}
