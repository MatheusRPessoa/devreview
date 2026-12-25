import { fileURLToPath } from 'node:url';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Carrega variáveis do arquivo .env se não estiverem definidas no ambiente
try {
  process.loadEnvFile();
} catch {
  try {
    const envPath = fileURLToPath(new URL('../../.env', import.meta.url));
    process.loadEnvFile(envPath);
  } catch {
    // Ignora caso as variáveis já venham do ambiente do processo pai
  }
}

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const rawKey =
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY;

// Considera chave ausente se vazia ou se contiver placeholder de template (ex: "<anon_key>")
const supabaseKey = rawKey && !rawKey.trim().startsWith('<') && rawKey.trim().length > 0 ? rawKey.trim() : undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

let _supabase: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      'Configuração do Supabase ausente: preencha SUPABASE_URL e SUPABASE_SERVICE_KEY (ou SUPABASE_ANON_KEY) no arquivo apps/mcp-server/.env para executar consultas.'
    );
  }
  _supabase ??= createClient(supabaseUrl, supabaseKey);
  return _supabase;
}

// Proxy transparente para manter a exportação direta `export const supabase` compatível e lazy
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop, receiver) {
    const client = getSupabase();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === 'function' ? value.bind(client) : value;
  },
});