import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lyolngwuthewmbqtviqi.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx5b2xuZ3d1dGhld21icXR2aXFpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEyOTk2NTMsImV4cCI6MjA3Njg3NTY1M30.quJgzqXsWwiJp-O42j9yTnYZ32y9b3eMSRn9Cf2kmNA';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
