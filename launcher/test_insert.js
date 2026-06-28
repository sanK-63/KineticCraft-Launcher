const { createClient } = require('@supabase/supabase-js');
const supabase = createClient('https://enlcsziwdihbxtlvqxvv.supabase.co', 'sb_publishable_QaAR-8mGn76W2qxzyucSOA_kKqDFsC0');

async function check() {
    console.log("Attempting insert...");
    const { data, error } = await supabase.from('private_messages').insert([{
        sender_id: 'd6080745-7bc0-4125-b3d1-53ef727f6391',
        receiver_id: '3dbbb617-2f9d-4b8a-8bc3-a7334ed578a1',
        message: 'Test message from script'
    }]);
    console.log("Result:", data, error);
}
check();
