const { createClient } = require('@supabase/supabase-js');
const supabase = createClient('https://enlcsziwdihbxtlvqxvv.supabase.co', 'sb_publishable_QaAR-8mGn76W2qxzyucSOA_kKqDFsC0');

async function check() {
    const profileIds = ['d6080745-7bc0-4125-b3d1-53ef727f6391', '3dbbb617-2f9d-4b8a-8bc3-a7334ed578a1'];
    console.log("Fetching profiles...");
    const { data, error } = await supabase.from('profiles').select('id, username, skin_url').in('id', profileIds);
    console.log("Profiles:", data, error);
}
check();
