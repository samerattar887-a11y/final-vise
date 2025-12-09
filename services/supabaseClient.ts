
import { createClient } from '@supabase/supabase-js';

// Hardcoded configuration to ensure stability, removing dependency on potentially misconfigured environment variables.
const SUPABASE_URL = 'https://ewthczbzjxhfoasnrryg.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV3dGhjemJ6anhoZm9hc25ycnlnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM1NDUxNjEsImV4cCI6MjA3OTEyMTE2MX0.J3BLXOz7uSw5CbVU-EW7PjbqMEo8_LGPU-z7GSfMSPA';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
