const { createClient } = require('@supabase/supabase-js');
const supabase = createClient('https://enlcsziwdihbxtlvqxvv.supabase.co', 'sb_publishable_QaAR-8mGn76W2qxzyucSOA_kKqDFsC0');

async function check() {
    console.log("Fetching friendships...");
    const { data: fData, error: fErr } = await supabase.from('friendships').select('*');
    console.log("Friendships:", fData, fErr);

    console.log("\nFetching private_messages...");
    const { data: mData, error: mErr } = await supabase.from('private_messages').select('*');
    console.log("Messages:", mData, mErr);
}
check();
