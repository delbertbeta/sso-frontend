import { Outlet } from 'react-router-dom';
import { Blocks, KeyRound } from 'lucide-react';
import { RouteTabs, type TabItem } from '@/components/ui/tabs';

const DEVELOPER_TABS: TabItem[] = [
  {
    id: 'apps',
    label: '我的应用',
    to: '/developer',
    end: true,
    icon: <Blocks className="h-4 w-4" />,
  },
  {
    id: 'keys',
    label: 'API 密钥',
    to: '/developer/keys',
    icon: <KeyRound className="h-4 w-4" />,
  },
];

export function DeveloperLayout() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          开发者中心
        </h1>
        <p className="text-sm text-muted-foreground">
          管理 OIDC 客户端应用与 OpenAPI 访问密钥。
        </p>
      </div>

      <RouteTabs items={DEVELOPER_TABS} layoutId="developer-tabs" />

      <div>
        <Outlet />
      </div>
    </div>
  );
}
