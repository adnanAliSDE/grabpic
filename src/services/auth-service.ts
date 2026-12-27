import { supabase } from "../lib/supabase-client";
import { getSupabaseAppUrl } from "../lib/supabase-config";

function getAuthRedirectUrl() {
  const appUrl = getSupabaseAppUrl(
    import.meta.env.VITE_APP_URL,
    window.location.origin,
  );
  return `${appUrl.replace(/\/$/, "")}/auth`;
}

export const authService = {
  async signInWithEmail(email: string) {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: getAuthRedirectUrl(),
      },
    });
    if (error) {
      throw error;
    }
  },

  async signInWithPassword(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      throw error;
    }
  },

  async signUpWithPassword(email: string, password: string) {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: getAuthRedirectUrl(),
      },
    });
    if (error) {
      throw error;
    }
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw error;
    }
  },
};
