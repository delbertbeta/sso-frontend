import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getSelfInfo, logout as logoutRequest } from '$api/request';
import type { LastPath } from '$typings/path';
import type { User } from '$typings/user';
import { safeSetStorage } from '$utils/local-storage';
import { getLoginRedirectQuery } from '$utils/url';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  initialized: boolean;
  refreshUser: (opts?: { silent?: boolean }) => Promise<User | null>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const locationRef = useRef(location);
  locationRef.current = location;

  const refreshUser = useCallback(
    async (opts?: { silent?: boolean }): Promise<User | null> => {
      const silent = opts?.silent ?? false;
      setLoading(true);
      try {
        const res = await getSelfInfo();
        if (!res.isErr) {
          const nextUser = res.response.data;
          setUser(nextUser);
          return nextUser;
        }

        setUser(null);
        if (res.response.code === 106 && !silent) {
          const { pathname, search } = locationRef.current;
          if (!pathname.startsWith('/auth')) {
            safeSetStorage<LastPath>('last_path', {
              path: `${pathname}${search}`,
            });
          }
          const redirectQuery = getLoginRedirectQuery(
            new URLSearchParams(search)
          );
          const nextSearch = new URLSearchParams(redirectQuery).toString();
          navigate(
            {
              pathname: '/auth/login',
              search: nextSearch ? `?${nextSearch}` : '',
            },
            { replace: true }
          );
        }
        return null;
      } catch {
        setUser(null);
        return null;
      } finally {
        setLoading(false);
        setInitialized(true);
      }
    },
    [navigate]
  );

  const logout = useCallback(async () => {
    try {
      const res = await logoutRequest();
      if (res.isErr && res.response.code !== 106) {
        toast.error(`退出失败：${res.response.msg}`);
        return;
      }
      setUser(null);
      toast.success('已退出登录');
      navigate('/auth/login', { replace: true });
    } catch {
      toast.error('网络异常，退出登录失败');
    }
  }, [navigate]);

  const value = useMemo(
    () => ({
      user,
      loading,
      initialized,
      refreshUser,
      setUser,
      logout,
    }),
    [user, loading, initialized, refreshUser, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
