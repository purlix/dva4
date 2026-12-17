import type { Metadata } from 'next';
import { SettingsView } from '@/components/SettingsView';

export const metadata: Metadata = {
  title: 'Настройки',
  description: 'Настройки ленты dva4: SFW-фильтр и локальные закладки.',
};

export default function SettingsPage() {
  return <SettingsView />;
}
