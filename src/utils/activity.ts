import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/zh-cn';
import type { AuditLogItem } from '$api/request';

dayjs.extend(relativeTime);
dayjs.locale('zh-cn');

export function formatTimeAbsolute(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = dayjs(iso);
  return d.isValid() ? d.format('YYYY-MM-DD HH:mm') : iso;
}

export function formatTimeRelative(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = dayjs(iso);
  return d.isValid() ? d.fromNow() : iso;
}

export function parseUserAgentShort(ua: string): string {
  if (!ua) return '未知设备';
  const lower = ua.toLowerCase();
  if (lower.includes('curl/')) return 'curl';
  if (lower.includes('go-http-client')) return 'Go HTTP';

  let browser = '浏览器';
  if (lower.includes('edg/')) browser = 'Edge';
  else if (lower.includes('chrome/') && !lower.includes('chromium')) browser = 'Chrome';
  else if (lower.includes('firefox/')) browser = 'Firefox';
  else if (lower.includes('safari/') && !lower.includes('chrome')) browser = 'Safari';

  let os = '';
  if (lower.includes('iphone') || lower.includes('ipad')) os = 'iOS';
  else if (lower.includes('android')) os = 'Android';
  else if (lower.includes('mac os x') || lower.includes('macintosh')) os = 'macOS';
  else if (lower.includes('windows')) os = 'Windows';
  else if (lower.includes('linux')) os = 'Linux';

  return os ? `${browser} · ${os}` : browser;
}

const METHOD_LABELS: Record<string, string> = {
  password: '密码',
  'password+totp': '密码 + TOTP',
  'password+recovery_code': '密码 + 恢复码',
  'password+passkey': '密码 + Passkey',
  passkey: 'Passkey 无密码',
  oidc_consent: '手动授权',
  oidc_silent: '静默授权',
};

export function formatAuthMethod(method: string | null | undefined): string {
  if (!method) return '';
  return METHOD_LABELS[method] ?? method;
}

export function describeAuditEvent(item: AuditLogItem): {
  title: string;
  subtitle: string;
} {
  const methodLabel = formatAuthMethod(item.method);
  switch (item.event_type) {
    case 'login.success':
      return {
        title: '账户登录成功',
        subtitle: methodLabel ? `方式：${methodLabel}` : '会话已建立',
      };
    case 'login.failed':
      return {
        title: '账户登录失败',
        subtitle: methodLabel ? `尝试方式：${methodLabel}` : '凭据校验未通过',
      };
    case 'logout':
      return { title: '主动退出登录', subtitle: '当前会话已注销' };
    case 'oidc.authorize':
      return {
        title: item.app_name ? `授权登录 ${item.app_name}` : 'OIDC 应用授权',
        subtitle: [methodLabel, item.detail].filter(Boolean).join(' · '),
      };
    case 'password.change':
      return { title: '修改登录密码', subtitle: '账户主密码已更新' };
    case 'mfa.totp_enable':
      return { title: '开启两步验证 (TOTP)', subtitle: '已绑定动态验证码' };
    case 'mfa.totp_disable':
      return { title: '关闭两步验证 (TOTP)', subtitle: '已移除动态验证码' };
    case 'mfa.recovery_regenerate':
      return { title: '重新生成恢复码', subtitle: '旧恢复码已作废' };
    case 'mfa.passkey_add':
      return {
        title: '添加通行密钥',
        subtitle: item.detail ? `设备：${item.detail}` : '新增 Passkey',
      };
    case 'mfa.passkey_delete':
      return { title: '移除通行密钥', subtitle: '已删除 Passkey 凭据' };
    case 'grant.revoke':
      return {
        title: item.app_name ? `撤销 ${item.app_name} 授权` : '撤销应用授权',
        subtitle: '关联令牌已一并失效',
      };
    case 'api_key.create':
      return {
        title: '创建 API 密钥',
        subtitle: item.detail || '已签发新 AK/SK',
      };
    case 'api_key.revoke':
      return {
        title: '吊销 API 密钥',
        subtitle: item.detail || '密钥已停用',
      };
    default:
      return { title: item.event_type, subtitle: item.detail || '' };
  }
}

const SCOPE_LABELS: Record<string, string> = {
  openid: '基本身份',
  profile: '个人资料',
  email: '邮箱地址',
};

export function formatOidcScope(scope: string): string {
  return SCOPE_LABELS[scope] ?? scope;
}
