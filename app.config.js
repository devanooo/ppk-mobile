
export default ({ config }) => ({
  ...config,

  android: {
    ...config.android,
    googleServicesFile:
      process.env.GOOGLE_SERVICES_JSON ||
      "./google-services.json",
  },

  plugins: [
    ...(config.plugins ?? []),

    [
      "expo-build-properties",
      {
        android: {
          extraProguardRules:
            "-keep class * extends androidx.room.RoomDatabase { <init>(); }\n-keep class * extends androidx.work.InputMerger { <init>(); }",
        },
      },
    ],

    [
      "react-native-maps",
      {
        androidGoogleMapsApiKey:
          process.env.GOOGLE_MAPS_API_KEY,
      },
    ],

    "expo-image",
    "expo-status-bar",
    "expo-web-browser",
  ],
});
