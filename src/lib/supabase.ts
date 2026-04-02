import { createClient } from '@supabase/supabase-js';

// AI Studio muhitida process.env orqali o'qish ishonchliroq
const supabaseUrl = process.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase URL yoki Anon Key topilmadi. Iltimos, Secrets panelini tekshiring.');
}

export const supabase = createClient(
  supabaseUrl || 'https://kgiokzgaywnmmxepbwut.supabase.co', 
  supabaseAnonKey || ''
);
