const { createClient } = require('@supabase/supabase-js');
const supabase = createClient('https://enlcsziwdihbxtlvqxvv.supabase.co', 'sb_publishable_QaAR-8mGn76W2qxzyucSOA_kKqDFsC0');

async function check() {
    const { data, error } = await supabase.from('friendships').select('*, profiles!friendships_user_id_fkey(*)');
    console.log(data, error);
}
check();
