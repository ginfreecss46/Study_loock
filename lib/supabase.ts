import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://ahsqppwyfevrbajyfohz.supabase.co";
const supabaseAnonKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFoc3FwcHd5ZmV2cmJhanlmb2h6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgxODc4NTcsImV4cCI6MjA3Mzc2Mzg1N30.mXRAU34x3TzAUUzzB5wUNMYsPC3Npgzp1GKs4fB7AgM";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
