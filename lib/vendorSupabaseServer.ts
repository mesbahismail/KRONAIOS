// Ensures Next.js generates server vendor-chunks for the Supabase packages
// without instantiating any clients or performing side effects. Some
// deployments reference a vendor-chunk named "@supabase" at runtime; these
// bare imports force the chunk to be emitted so it exists.
import '@supabase/supabase-js';
import '@supabase/auth-helpers-nextjs';
