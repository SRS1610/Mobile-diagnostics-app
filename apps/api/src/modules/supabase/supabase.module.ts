import { Global, Module } from '@nestjs/common';

import { SupabaseService } from './supabase.service';

/**
 * Global because both AuthModule (auth.admin/signIn) and StorageModule
 * (signed URLs) need the same pair of clients, and there's nothing
 * request-scoped about them.
 */
@Global()
@Module({
  providers: [SupabaseService],
  exports: [SupabaseService],
})
export class SupabaseModule {}
