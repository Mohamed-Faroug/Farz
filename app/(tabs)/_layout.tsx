import { Stack } from "expo-router";
import React from "react";
import { HomePreviewProvider } from "@/context/HomePreviewContext";

export default function TabLayout() {
  return (
    <HomePreviewProvider>
    <Stack
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
      }}
    >
      <Stack.Screen name="home" />
      <Stack.Screen name="index" />
      <Stack.Screen name="trash" />
      <Stack.Screen name="stats" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="invite" />
      <Stack.Screen name="category" />
    </Stack>
    </HomePreviewProvider>
  );
}


