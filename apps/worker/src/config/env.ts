import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

export const TXLINE_BASE_URL = "https://txline.txodds.com";
export const API_TOKEN = process.env.TXLINE_API_TOKEN!;
export const SUPABASE_URL = process.env.SUPABASE_URL!;
export const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
export const GROQ_API_KEY = process.env.GROQ_API_KEY!;

export function validateEnv() {
  if (!API_TOKEN) throw new Error("Missing TXLINE_API_TOKEN");
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error("Missing Supabase credentials");
}