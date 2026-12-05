import type { FlashMessage, SharedProps } from "@/types";

/**
 * Types Inertia's usePage(), router events and page.flash with this app's shapes.
 * See InertiaConfig in @inertiajs/core.
 */
declare module "@inertiajs/core" {
  export interface InertiaConfig {
    errorValueType: string;
    flashDataType: FlashMessage;
    sharedPageProps: SharedProps;
  }
}

declare global {
  interface ImportMetaEnv {
    readonly VITE_APP_NAME?: string;
  }
}

export {};
