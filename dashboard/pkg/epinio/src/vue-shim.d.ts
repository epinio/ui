import 'vue';

declare module 'vue' {
  interface ComponentCustomProperties {
    t: (key: string, args?: Record<string, string | number | boolean | Date | null | undefined>) => string;
  }
}

export {};