// Cliente compartido de Supabase (singleton). Se usa desde cualquier slice que
// necesite hablar con el servidor; las claves vienen de las variables PUBLIC_* del .env.
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY } from '$app/env/public';

export const supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY);
