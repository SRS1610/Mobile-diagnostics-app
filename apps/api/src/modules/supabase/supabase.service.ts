import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Two Supabase clients, deliberately kept separate rather than one shared
 * instance:
 *
 * - `admin` uses the service-role key. It bypasses RLS and can call
 *   `auth.admin.*` (creating users, etc), and is what StorageService signs
 *   upload/download URLs with. Server-only — this key must never reach a
 *   client app.
 * - `anon` uses the public anon key, the same one apps/mobile and
 *   apps/admin would use directly. AuthService signs in/refreshes through
 *   it rather than the admin client, so the sessions it mints are ordinary
 *   user sessions (not service-role-elevated).
 */
@Injectable()
export class SupabaseService {
  readonly admin: SupabaseClient;
  readonly anon: SupabaseClient;

  constructor(private readonly configService: ConfigService) {
    const url = this.configService.get<string>('supabase.url')!;

    this.admin = createClient(url, this.configService.get<string>('supabase.serviceRoleKey')!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    this.anon = createClient(url, this.configService.get<string>('supabase.anonKey')!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
}
