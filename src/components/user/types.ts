
export type UserData = {
  name: string,
  email?: string,
  avatar?: string | null,
  emoji: string,
  theme: "light" | "dark" | "system" | "custom",
  proBulder?: boolean,
  useBiometrics?: boolean,
  usePin?: boolean,
  use2FA?: boolean,
  favoriteWallets?: string[],
  trustedAddresses?: string[],
  customThemeColor: string,
  enableAnimations?: boolean,
  visibility?: {
    profile: boolean,
    activity: boolean
  },
  bio?: string,
  layout?: "minimal" | "detailed",
  fontSize?: number,
  customShortcuts?: any[],
  marketAlerts?: any[],
  connectedApps?: string[],
  socialAccounts?: {
    twitter: string | null
  }
};

// Available theme colors with names
export const themeColors = [
  { name: "Lavender", color: "#9b87f5" },
  { name: "Blue", color: "#3B82F6" },
  { name: "Orange", color: "#f97316" },
  { name: "Light Green", color: "#22c55e" },
  { name: "Pink", color: "#ec4899" },
  { name: "White", color: "#ffffff" },
];

// Available emojis for profile selection
export const availableEmojis = ["🦈", "🐳", "🦊", "🐙", "🦁", "🐯", "🐼", "🐻", "🦄", "🦍", "🐺", "🦈", "🦧", "🦚"];

export const defaultUserData: UserData = {
  name: "Trader",
  emoji: "🦈",
  theme: "system",
  proBulder: false,
  useBiometrics: false,
  usePin: false,
  use2FA: false,
  favoriteWallets: [],
  trustedAddresses: [],
  customThemeColor: "#9b87f5", // Default primary purple
  enableAnimations: true,
  visibility: {
    profile: true,
    activity: false
  },
  bio: "",
  layout: "minimal",
  fontSize: 100, // Percentage of base size
  customShortcuts: [],
  marketAlerts: [],
  connectedApps: [],
  socialAccounts: {
    twitter: null
  }
};
