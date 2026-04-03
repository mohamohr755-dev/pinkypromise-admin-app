const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

document.addEventListener('DOMContentLoaded', fetchSubscribers);

async function fetchSubscribers() {
    const tbody = document.getElementById('subscribers-table-body');
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 20px;">جاري تحميل القائمة...</td></tr>';

    const { data: subscribers, error } = await supabaseClient
        .from('newsletter_subscribers')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 20px; color:red;">خطأ في جلب البيانات</td></tr>';
        return;
    }

    tbody.innerHTML = subscribers.map(s => `
        <tr>
            <td style="color:white; font-weight:bold;">${s.email}</td>
            <td style="color:var(--text-muted);">${new Date(s.created_at).toLocaleDateString('ar-EG')}</td>
            <td><span style="background:rgba(46, 160, 67, 0.2); color:#2EA043; padding:5px 10px; border-radius:5px;">نشط ✅</span></td>
            <td>
                <button class="btn-danger" style="padding: 5px 10px; font-size: 12px; background: transparent; border: 1px solid #d33; color: #d33; border-radius:6px; cursor:pointer;" onclick="deleteSubscriber('${s.id}')">
                    <i class="fas fa-trash"></i> حذف
                </button>
            </td>
        </tr>
    `).join('');
}

window.deleteSubscriber = async function(id) {
    const result = await Swal.fire({
        title: 'حذف المشترك؟',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'نعم، احذف',
        cancelButtonText: 'إلغاء',
        background: '#1e1e2f', color: '#fff'
    });

    if (result.isConfirmed) {
        await supabaseClient.from('newsletter_subscribers').delete().eq('id', id);
        fetchSubscribers();
    }
}

// دالة بسيطة لتصدير الإيميلات لملف CSV لاستخدامها في منصات التسجيل
window.exportSubscribers = async function() {
    const { data } = await supabaseClient.from('newsletter_subscribers').select('email');
    const csvContent = "data:text/csv;charset=utf-8," + data.map(e => e.email).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "pinky_subscribers.csv");
    document.body.appendChild(link);
    link.click();
}