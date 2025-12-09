import { Stack } from 'expo-router';

export default function StackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerBackTitle: 'Back',
      }}
    >
      <Stack.Screen
        name="book/[tripId]"
        options={{
          title: 'Book Trip',
        }}
      />
      <Stack.Screen
        name="track/[bookingId]"
        options={{
          title: 'Track Trip',
        }}
      />
      <Stack.Screen
        name="driver/dashboard"
        options={{
          title: 'Driver Dashboard',
        }}
      />
      <Stack.Screen
        name="driver/trips/index"
        options={{
          title: 'My Trips',
        }}
      />
      <Stack.Screen
        name="driver/trips/new"
        options={{
          title: 'Create Trip',
        }}
      />
      <Stack.Screen
        name="driver/trips/[id]"
        options={{
          title: 'Trip Details',
        }}
      />
      <Stack.Screen
        name="driver/register"
        options={{
          title: 'Driver Registration',
        }}
      />
      <Stack.Screen
        name="settings/notifications"
        options={{
          title: 'Notification Settings',
        }}
      />
      <Stack.Screen
        name="sos/active"
        options={{
          title: 'Emergency SOS',
          headerStyle: {
            backgroundColor: '#DC2626',
          },
          headerTintColor: '#fff',
          headerBackTitle: 'Back',
        }}
      />
      <Stack.Screen
        name="payment/[bookingId]"
        options={{
          title: 'Payment',
        }}
      />
      <Stack.Screen
        name="payments/history"
        options={{
          title: 'Payment History',
        }}
      />
      <Stack.Screen
        name="settings/emergency-contacts"
        options={{
          title: 'Emergency Contacts',
        }}
      />
      <Stack.Screen
        name="settings/demo-mode"
        options={{
          title: 'Demo Mode',
          headerShown: false,
        }}
      />
    </Stack>
  );
}
