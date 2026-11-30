// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — AppNavigator (v4: Nocturne Obsidian & Liquid Amber)
// Bottom Tab Navigator con NebulaBubbleTabBar (animación burbuja + Ruleta).
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import { Modal } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { Colors } from '../theme/colors';

import HomeScreen       from '../screens/HomeScreen';
import CartaScreen      from '../screens/CartaScreen';
import PedidoScreen     from '../screens/PedidoScreen';
import ReservasScreen   from '../screens/ReservasScreen';
import CuentaNavigator  from './CuentaNavigator';
import { RouletteScreen } from '../screens/RouletteScreen';
import { NebulaBubbleTabBar } from './NebulaBubbleTabBar';

import type { RootTabParamList } from './types';

const Tab = createBottomTabNavigator<RootTabParamList>();

// ── Configuración de cada tab ─────────────────────────────────────────────────
const TAB_CONFIG = [
  { name: 'Inicio'   as const, component: HomeScreen,      label: 'Inicio'   },
  { name: 'Carta'    as const, component: CartaScreen,     label: 'Carta'    },
  { name: 'Pedidos'  as const, component: PedidoScreen,    label: 'Pedidos'  },
  { name: 'Reservas' as const, component: ReservasScreen,  label: 'Reservas' },
  { name: 'Cuenta'   as const, component: CuentaNavigator, label: 'Cuenta'   },
] as const;

// ── Componente ────────────────────────────────────────────────────────────────
export default function AppNavigator() {
  const [showRoulette, setShowRoulette] = useState(false);

  return (
    <>
      <Tab.Navigator
        initialRouteName="Inicio"
        tabBar={(props) => (
          <NebulaBubbleTabBar
            {...props}
            onOpenRoulette={() => setShowRoulette(true)}
          />
        )}
        screenOptions={{
          headerShown: false,
          sceneStyle:  { backgroundColor: Colors.background },
        }}
      >
        {TAB_CONFIG.map(({ name, component, label }) => (
          <Tab.Screen
            key={name}
            name={name}
            component={component}
            options={{
              tabBarLabel: label,
              tabBarAccessibilityLabel: `Abrir ${label}`,
            }}
          />
        ))}
      </Tab.Navigator>

      {/* Modal global de Ruleta accesible desde el Navbar en toda la app */}
      <Modal
        visible={showRoulette}
        animationType="slide"
        onRequestClose={() => setShowRoulette(false)}
      >
        <RouletteScreen onClose={() => setShowRoulette(false)} />
      </Modal>
    </>
  );
}
