import { defineKineticMfe } from "@iitb/kinetic-shell";
import { QrPosApp } from "./QrPosApp";
import { QrPosCard } from "./components/QrPosCard";

export { QrPosApp, QrPosCard };

export const qrPosPlugin = defineKineticMfe({
  name: "mfe-qr-pos",
  version: "0.1.0",
  description: "QR & POS Receipt Portal MFE",
  cardSlots: {
    "today-end": {
      id: "qr-pos-quick-card",
      title: "QR & POS Receipt Portal",
      component: QrPosCard,
      priority: 16,
    },
  },
  manifests: [
    {
      app_id: "qr-pos",
      label: "QR & POS Receipt Portal",
      icon: "layout-grid",
      resources: [
        { name: "qr-pos.home", label: "QR & POS Receipts", icon: "layers", route: "/qr-pos/home" },
        { name: "qr-pos.upload-statement", label: "Upload POS statement", icon: "sparkles", route: "/qr-pos/upload-statement" },
        { name: "qr-pos.list-transactions", label: "List POS transactions", icon: "component", route: "/qr-pos/list-transactions" },
        { name: "qr-pos.upload-receipt", label: "Upload Non-PI receipt data", icon: "briefcase", route: "/qr-pos/upload-receipt" },
        { name: "qr-pos.masters", label: "Manage And Add Masters", icon: "sliders", route: "/qr-pos/masters" },
        { name: "qr-pos.logs", label: "Logs", icon: "file-text", route: "/qr-pos/logs" },
      ],
    },
  ],
  routes: [
    {
      path: "/qr-pos",
      element: () => Promise.resolve({ default: QrPosApp }),
    },
  ],
});

export default qrPosPlugin;
