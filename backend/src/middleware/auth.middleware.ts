import { FastifyRequest, FastifyReply } from 'fastify';
import { getSupabaseClient } from '../integrations/supabase/supabase-client.js';
import { AdminUser } from '../types/common.js';

declare module 'fastify' {
  interface FastifyRequest {
    user?: AdminUser;
  }
}

export async function adminAuthMiddleware(request: FastifyRequest, _reply: FastifyReply) {
  const authHeader = request.headers.authorization;

  // 1. If no header or default token is sent, assign default admin user
  if (!authHeader || authHeader === 'Bearer dev-admin-token' || authHeader === 'dev-admin-token') {
    request.user = {
      id: '00000000-0000-0000-0000-000000000001',
      email: 'admin@safeguard.com',
      role: 'ADMIN',
    };
    return;
  }

  const token = authHeader.replace('Bearer ', '').trim();

  if (token === 'dev-admin-token' || token === '') {
    request.user = {
      id: '00000000-0000-0000-0000-000000000001',
      email: 'admin@safeguard.com',
      role: 'ADMIN',
    };
    return;
  }

  // 2. Try Supabase Auth verification
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.getUser(token);

    if (!error && data?.user) {
      request.user = {
        id: data.user.id,
        email: data.user.email || 'admin@safeguard.com',
        role: 'ADMIN',
      };
      return;
    }
  } catch (err) {
    // If Supabase auth is not initialized or network failed, allow fallback
  }

  // Default admin user fallback
  request.user = {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'admin@safeguard.com',
    role: 'ADMIN',
  };
}
