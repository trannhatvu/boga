import type { UserConfig } from 'vite';

export function gameBase(env?: string): string;
export function gameServer(clientPort: number, serverPort: number, base?: string): NonNullable<UserConfig['server']>;

export const SHARED_PUBLIC: string;
export function sharedPublic(base?: string): import('vite').Plugin;
