const dict: Record<string, Record<string, string>> = {
  en: {
    dashboard: 'Dashboard',
    orders: 'Orders',
    kds: 'Kitchen (KDS)',
    menu: 'Menu',
    tables: 'Tables',
    reservations: 'Reservations',
    inventory: 'Inventory',
    billing: 'Billing',
    staff: 'Staff',
    crm: 'Customers',
    reports: 'Reports',
    audit: 'Audit Log',
    profile: 'Profile',
    login: 'Login',
    logout: 'Logout',
  },
  es: {
    dashboard: 'Panel',
    orders: 'Pedidos',
    kds: 'Cocina (KDS)',
    menu: 'Menú',
    tables: 'Mesas',
    reservations: 'Reservas',
    inventory: 'Inventario',
    billing: 'Facturación',
    staff: 'Personal',
    crm: 'Clientes',
    reports: 'Reportes',
    audit: 'Auditoría',
    profile: 'Perfil',
    login: 'Entrar',
    logout: 'Salir',
  },
};

import { store } from '../store';
import { setLang as setLangAction } from '../store/langSlice';

export const useLang = () => store.getState().lang.lang;
export const setLang = (l: string) => store.dispatch(setLangAction(l));

export function t(key: string): string {
  const lang = store.getState().lang.lang;
  return dict[lang]?.[key] || dict.en[key] || key;
}
