'use client';
import { createContext, useContext } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/lib/api';

export interface User { id: string; email: string; status: string; trustLevel: number; roles: string[]; permissions: string[]; emailVerified: boolean; phoneVerified: boolean; mfaEnabled?: boolean; }
interface AuthCtx { user: User | null; isLoading: boolean; login: (e: string, p: string) => Promise<void>; logout: () => Promise<void>; refresh: () => void; }

const Ctx = createContext<AuthCtx>({ user: null, isLoading: true, login: async () => {}, logout: async () => {}, refresh: () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['me'], queryFn: () => authApi.me().catch(() => null), staleTime: 60_000, retry: false });
  const login = async (email: string, password: string) => { await authApi.login(email, password); await qc.invalidateQueries({ queryKey: ['me'] }); };
  const logout = async () => { await authApi.logout().catch(() => {}); qc.setQueryData(['me'], null); qc.clear(); };
  return <Ctx.Provider value={{ user: (data as User) ?? null, isLoading, login, logout, refresh: () => qc.invalidateQueries({ queryKey: ['me'] }) }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
