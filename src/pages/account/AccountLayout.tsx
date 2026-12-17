import { Outlet } from 'react-router-dom';
import { KeyRound, ShieldCheck, User } from 'lucide-react';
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
    label: '两步验证与 Passkey',
    to: '/account/mfa',
    icon: <ShieldCheck className="h-4 w-4" />,
  },
];

export function AccountLayout() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          账户与安全
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          管理你的个人身份信息、登录凭据与多因素认证保护。
        </p>
      </div>

      <RouteTabs items={ACCOUNT_TABS} layoutId="account-tabs" />

      <div className="mt-6">
        <Outlet />
      </div>
    </div>
  );
}
