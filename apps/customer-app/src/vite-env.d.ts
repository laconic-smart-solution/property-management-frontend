/// <reference types="vite/client" />

declare module "html2pdf.js" {
  function html2pdf(): {
    set: (options: Record<string, unknown>) => {
      from: (element: HTMLElement) => { save: () => Promise<void> };
    };
  };
  export default html2pdf;
}

interface ImportMetaEnv {
  readonly VITE_APP_API_BASE_URL?: string;
  /** Admin app origin (wrong-role redirect), e.g. http://localhost:5173 */
  readonly VITE_ADMIN_APP_URL?: string;
  /** Optional default WebSocket room id for the single customer ↔ admin thread. */
  readonly VITE_CUSTOMER_ADMIN_CHAT_ROOM_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
