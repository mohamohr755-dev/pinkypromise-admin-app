const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

document.addEventListener('DOMContentLoaded', () => {
    fetchCustomers();
});

async function fetchCustomers() {
    const tbody = document.getElementById('customers-table-body');
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 30px;"><i class="fas fa-spinner fa-spin fa-2x"></i><br>جاري سحب بيانات العملاء...</td></tr>';
    
    // سحب العملاء وترتيبهم من الأحدث للأقدم
    let { data: customers, error } = await supabaseClient
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });

    tbody.innerHTML = ''; 
    
    if(error) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color: var(--danger);">حدث خطأ في تحميل البيانات</td></tr>';
        return;
    }

    if(customers && customers.length > 0) {
        customers.forEach(customer => {
            // تظبيط شكل التاريخ
            const date = new Date(customer.created_at).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
            
            tbody.innerHTML += `
            <tr>
                <td style="font-family: monospace; color: var(--accent-gold);">#USR-${customer.id.substring(0,5).toUpperCase()}</td>
                <td style="font-weight: bold; color: var(--text-main);"><i class="fas fa-user-circle" style="color: var(--primary-glow); margin-left: 8px;"></i>${customer.full_name}</td>
                <td style="font-family: monospace; letter-spacing: 1px;">${customer.phone_number}</td>
                <td><i class="fas fa-map-marker-alt" style="color: var(--text-muted); margin-left: 5px;"></i>${customer.address}</td>
                <td style="color: var(--text-muted);">${date}</td>
            </tr>`;
        });
    } else {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color: var(--text-muted); padding: 20px;">لا يوجد عملاء مسجلين حتى الآن.</td></tr>';
    }
}

window.logout = function() { 
    localStorage.clear(); 
    window.location.href = 'login.html'; 
}