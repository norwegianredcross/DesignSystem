
import {
  Tabs as DigDirTabs,
  type TabsProps as DigDirTabsProps,
} from '@digdir/designsystemet-react';
import {
  TabsList as DigDirTabsList,
  type TabsListProps as DigDirTabsListProps,
  TabsPanel as DigDirTabsPanel,
  type TabsPanelProps as DigDirTabsPanelProps,
  TabsTab as DigDirTabsTab,
  type TabsTabProps as DigDirTabsTabProps,
} from '@digdir/designsystemet-react';

/**
 * Tabs-komponent for faneark-navigasjon.
 * Underkomponenter er tilgjengelige via Tabs.*
 */
export type TabsProps = DigDirTabsProps;
export const Tabs: typeof DigDirTabs = DigDirTabs;

// Server components cannot access `Tabs.*` across the client boundary.
export type TabsListProps = DigDirTabsListProps;
export const TabsList: typeof DigDirTabsList = DigDirTabsList;
export type TabsPanelProps = DigDirTabsPanelProps;
export const TabsPanel: typeof DigDirTabsPanel = DigDirTabsPanel;
export type TabsTabProps = DigDirTabsTabProps;
export const TabsTab: typeof DigDirTabsTab = DigDirTabsTab;
