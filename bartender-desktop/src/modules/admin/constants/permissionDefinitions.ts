/* =========================================================
   Espejo exacto de backend/src/identity/types/IdentityPermissions.js
   Clave real en formato "modulo:accion"
========================================================= */

export type SystemRole = "admin" | "bartender" | "waiter" | "kitchen" | "cashier";

export interface PermissionDefinition {
  key: string;
  label: string;
  description: string;
  isDanger?: boolean;
}

export interface PermissionGroupDefinition {
  id: string;
  title: string;
  permissions: PermissionDefinition[];
}

export const PERMISSION_GROUPS: PermissionGroupDefinition[] = [
  {
    id: "orders",
    title: "Comandas y salón",
    permissions: [
      { key: "orders:read", label: "Ver comandas", description: "Visualizar el tablero KDS y comandas activas" },
      { key: "orders:create", label: "Crear pedidos", description: "Tomar pedidos y enviarlos a barra o cocina" },
      { key: "orders:update", label: "Modificar comandas", description: "Añadir o ajustar ítems de comandas abiertas" },
      { key: "orders:delete", label: "Anular comandas", description: "Cancelar o eliminar comandas registradas", isDanger: true },
      { key: "orders:approve", label: "Aprobar comandas", description: "Autorizar comandas especiales o cambios" },
      { key: "orders:reject", label: "Rechazar comandas", description: "Rechazar solicitudes de comanda" },
    ],
  },
  {
    id: "tables",
    title: "Mesas y plano",
    permissions: [
      { key: "tables:read", label: "Ver mesas", description: "Consultar estado y ocupación del salón" },
      { key: "tables:create", label: "Crear mesas", description: "Dar de alta mesas nuevas en el plano" },
      { key: "tables:update", label: "Editar mesas", description: "Reubicar o ajustar capacidad de mesas" },
      { key: "tables:delete", label: "Eliminar mesas", description: "Quitar mesas del salón", isDanger: true },
      { key: "tables:manage", label: "Gestión completa de mesas", description: "Unir, dividir, abrir y cerrar sesiones de mesa", isDanger: true },
    ],
  },
  {
    id: "bar",
    title: "Estación barra",
    permissions: [
      { key: "bar:read", label: "Ver barra", description: "Visualizar cola de bebidas y coctelería" },
      { key: "bar:update", label: "Actualizar estado barra", description: "Marcar bebidas en preparación o listas" },
      { key: "bar:manage", label: "Gestionar barra", description: "Control operativo completo de estación barra" },
    ],
  },
  {
    id: "kitchen",
    title: "Estación cocina",
    permissions: [
      { key: "kitchen:read", label: "Ver cocina", description: "Visualizar cola de platos y guarniciones" },
      { key: "kitchen:update", label: "Actualizar estado cocina", description: "Marcar platos en curso o listos" },
      { key: "kitchen:manage", label: "Gestionar cocina", description: "Control operativo completo de cocina" },
    ],
  },
  {
    id: "inventory",
    title: "Inventario e insumos",
    permissions: [
      { key: "inventory:read", label: "Ver stock", description: "Consultar existencias y alertas de reposición" },
      { key: "inventory:update", label: "Ajustar stock / mermas", description: "Registrar entradas, salidas, mermas y conteo físico" },
      { key: "inventory:manage", label: "Gestión de insumos", description: "Crear, editar y eliminar ítems de inventario", isDanger: true },
      { key: "inventory:export", label: "Exportar inventario", description: "Descargar listados y pedidos CSV" },
    ],
  },
  {
    id: "menus",
    title: "Cartas y menús digitales",
    permissions: [
      { key: "menus:read", label: "Ver cartas", description: "Consultar cartas publicadas y borradores" },
      { key: "menus:create", label: "Crear cartas", description: "Crear nuevas cartas desde plantilla o cero" },
      { key: "menus:update", label: "Editar cartas", description: "Modificar grupos, productos y horarios" },
      { key: "menus:delete", label: "Eliminar cartas", description: "Borrar cartas del sistema", isDanger: true },
      { key: "menus:manage", label: "Publicar y gestionar cartas", description: "Activar o pausar cartas en QR público" },
    ],
  },
  {
    id: "reservations",
    title: "Reservas",
    permissions: [
      { key: "reservations:read", label: "Ver reservas", description: "Consultar agenda y disponibilidad" },
      { key: "reservations:create", label: "Crear reservas", description: "Registrar nuevas reservas" },
      { key: "reservations:update", label: "Editar reservas", description: "Modificar horario, mesa o comensales" },
      { key: "reservations:delete", label: "Eliminar reservas", description: "Borrar reservas", isDanger: true },
      { key: "reservations:approve", label: "Confirmar reservas", description: "Aprobar reservas pendientes" },
      { key: "reservations:reject", label: "Rechazar reservas", description: "Cancelar o rechazar reservas" },
    ],
  },
  {
    id: "payments",
    title: "Caja y cobros",
    permissions: [
      { key: "payments:read", label: "Ver cobros", description: "Consultar movimientos y cuentas cerradas" },
      { key: "payments:process", label: "Procesar cobros", description: "Cobrar en efectivo, tarjeta o transferencia" },
      { key: "payments:refund", label: "Reembolsos", description: "Emitir devoluciones o reversiones", isDanger: true },
      { key: "payments:export", label: "Exportar caja", description: "Exportar cierres y reportes de cobro" },
    ],
  },
  {
    id: "discounts",
    title: "Descuentos y promociones",
    permissions: [
      { key: "discounts:read", label: "Ver descuentos", description: "Consultar descuentos y promociones" },
      { key: "discounts:create", label: "Crear descuentos", description: "Aplicar descuentos o proponer promociones" },
      { key: "discounts:update", label: "Editar descuentos", description: "Modificar reglas y vigencias" },
      { key: "discounts:delete", label: "Eliminar descuentos", description: "Borrar descuentos o promociones", isDanger: true },
      { key: "discounts:approve", label: "Aprobar descuentos", description: "Autorizar descuentos manuales excepcionales", isDanger: true },
    ],
  },
  {
    id: "employees",
    title: "Personal y turnos",
    permissions: [
      { key: "employees:read", label: "Ver personal", description: "Consultar directorio y turnos" },
      { key: "employees:create", label: "Alta de colaboradores", description: "Incorporar nuevo personal al sistema", isDanger: true },
      { key: "employees:update", label: "Editar fichas", description: "Actualizar datos, estación, horario y tarifa" },
      { key: "employees:delete", label: "Baja de colaboradores", description: "Desactivar cuentas de personal", isDanger: true },
      { key: "employees:manage", label: "Administración total", description: "Gestionar roles, permisos y agendas", isDanger: true },
    ],
  },
  {
    id: "reports",
    title: "Reportes y analítica",
    permissions: [
      { key: "reports:read", label: "Ver reportes", description: "Acceder al dashboard y analítica" },
      { key: "reports:export", label: "Exportar reportes", description: "Descargar datos en CSV o PDF" },
      { key: "reports:manage", label: "Gestionar reportes", description: "Configurar métricas y cortes" },
    ],
  },
  {
    id: "settings",
    title: "Configuración del sistema",
    permissions: [
      { key: "settings:read", label: "Ver configuración", description: "Consultar parámetros generales" },
      { key: "settings:update", label: "Editar configuración", description: "Modificar ajustes del local", isDanger: true },
      { key: "settings:manage", label: "Control total de sistema", description: "Acceso privilegiado de configuración", isDanger: true },
    ],
  },
];

export const ALL_PERMISSION_KEYS: string[] = PERMISSION_GROUPS.flatMap((g) =>
  g.permissions.map((p) => p.key)
);

function buildMap(keys: string[]): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const k of ALL_PERMISSION_KEYS) {
    out[k] = keys.includes(k);
  }
  return out;
}

const keysOf = (groupId: string): string[] =>
  PERMISSION_GROUPS.find((g) => g.id === groupId)?.permissions.map((p) => p.key) ?? [];

export const DEFAULT_ROLE_PERMISSIONS: Record<SystemRole, Record<string, boolean>> = {
  admin: buildMap(ALL_PERMISSION_KEYS),
  bartender: buildMap([
    ...keysOf("orders"),
    ...keysOf("bar"),
    ...keysOf("inventory"),
    "menus:read",
    "tables:read",
  ]),
  waiter: buildMap([
    ...keysOf("orders"),
    ...keysOf("reservations"),
    ...keysOf("tables"),
    "menus:read",
  ]),
  cashier: buildMap([
    ...keysOf("payments"),
    ...keysOf("orders"),
    ...keysOf("reports"),
    "tables:read",
  ]),
  kitchen: buildMap([
    ...keysOf("orders"),
    ...keysOf("kitchen"),
    ...keysOf("inventory"),
  ]),
};
