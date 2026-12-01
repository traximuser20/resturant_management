import { create } from 'zustand';

const dict: Record<string, Record<string, string>> = {
  en: {
    dashboard: 'Dashboard', orders: 'Orders', kds: 'Kitchen (KDS)', menu: 'Menu',
    tables: 'Tables', reservations: 'Reservations', inventory: 'Inventory',
    billing: 'Billing', staff: 'Staff', crm: 'Customers', reports: 'Reports',
    login: 'Login', logout: 'Logout',
  },
  es: {
    dashboard: 'Panel', orders: 'Pedidos', kds: 'Cocina (KDS)', menu: 'Menú',
    tables: 'Mesas', reservations: 'Reservas', inventory: 'Inventario',
    billing: 'Facturación', staff: 'Personal', crm: 'Clientes', reports: 'Reportes',
    login: 'Entrar', logout: 'Salir',
  },
};

export const useLangStore = create<{ lang: string; setLang: (l: string) => void }>((set) => ({
  lang: localStorage.getItem('lang') || 'es',
  setLang: (l) => { localStorage.setItem('lang', l); set({ lang: l }); },
}));

export function t(key: string): string {
  const lang = useLangStore.getState().lang;
  return dict[lang]?.[key] || dict.en[key] || key;
}
