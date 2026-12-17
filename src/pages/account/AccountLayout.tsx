import { Outlet } from 'react-router-dom';
import {
  Activity,
  AppWindow,
  KeyRound,
  ShieldCheck,
  User,
} from 'lucide-react';
import { RouteTabs, type TabItem } from '@/components/ui/tabs';

const ACCOUNT_TABS: TabItem[] = [
  {
    id: 'profile',
    label: '个人资料',
    to: '/account/profile',
    icon: <User className="h-4 w-4" />,
  },
  {
    id: 'password',
    label: '登录密码',
    to: '/account/password',
    icon: <KeyRound className="h-4 w-4" />,
  },
  {
    id: 'mfa',
    label: '两步验证',
    to: '/account/mfa',
    icon: <ShieldCheck className="h-4 w-4" />,
  },
  {
    id: 'grants',
    label: '已授权应用',
    to: '/account/grants',
    icon: <AppWindow className="h-4 w-4" />,
  },
  {
    id: 'activity',
    label: '登录日志',
    to: '/account/activity',
    icon: <Activity className="h-4 w-4" />,
  },
];

export function AccountLayout() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          账户与安全
        </h1>
        <p className="text-sm text-muted-foreground">
          管理个人身份信息、多因素认证、应用授权与登录日志。
        </p>
      </div>

      <RouteTabs items={ACCOUNT_TABS} layoutId="account-tabs" />

      <div>
        <Outlet />
      </div>
    </div>
  );
}
