// التهيئة
const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);
const Toast = Swal.mixin({ toast: true, position: 'top-end', showConfirmButton: false, timer: 3000, timerProgressBar: true, background: '#1e1e2f', color: '#fff' });

document.addEventListener('DOMContentLoaded', fetchCoupons);

// 1. جلب الكوبونات من الداتابيز
async function fetchCoupons() {
    const tbody = document.getElementById('coupons-table-body');
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px;">جاري تحميل الكوبونات...</td></tr>';
    
    const { data: coupons, error } = await supabaseClient.from('coupons').select('*').order('created_at', { ascending: false });
    
    if (error) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px; color:red;">حدث خطأ في التحميل</td></tr>';
        return;
    }

    if (coupons.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px; color: var(--text-muted);">لا يوجد كوبونات حالياً</td></tr>';
        return;
    }

    tbody.innerHTML = coupons.map(c => {
        const date = new Date(c.created_at).toLocaleDateString();
        const statusBadge = c.is_active 
            ? `<span style="background:rgba(46, 160, 67, 0.2); color:#2EA043; padding:5px 10px; border-radius:5px; font-weight:bold;">مفعل ✅</span>` 
            : `<span style="background:rgba(211, 51, 51, 0.2); color:#d33; padding:5px 10px; border-radius:5px; font-weight:bold;">متوقف ❌</span>`;
        
        return `
            <tr>
                <td style="font-weight: bold; font-family: monospace; font-size:16px; color:white;">${c.code}</td>
                <td style="color: var(--primary-glow); font-weight: bold; font-size:16px;">${c.discount_percent}%</td>
                <td>${statusBadge}</td>
                <td style="color: var(--text-muted);">${date}</td>
                <td>
                    <button class="btn-glow" style="padding: 5px 10px; font-size: 12px; margin-left: 5px;" onclick="toggleCouponStatus('${c.id}', ${c.is_active})">
                        <i class="fas fa-power-off"></i> ${c.is_active ? 'إيقاف' : 'تفعيل'}
                    </button>
                    <button class="btn-danger" style="padding: 5px 10px; font-size: 12px; background: transparent; border: 1px solid #d33; color: #d33; border-radius:6px; cursor:pointer;" onclick="deleteCoupon('${c.id}')"><i class="fas fa-trash"></i> مسح</button>
                </td>
            </tr>
        `;
    }).join('');
}

// 2. إضافة كوبون جديد
document.getElementById('coupon-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = document.getElementById('c-code').value.trim().toUpperCase();
    const discount = parseInt(document.getElementById('c-discount').value);

    const { error } = await supabaseClient.from('coupons').insert([{ code: code, discount_percent: discount }]);
    
    if (error && error.code === '23505') {
        Swal.fire({ icon: 'error', title: 'عذراً', text: 'هذا الكود موجود بالفعل!', background: '#1e1e2f', color: '#fff' });
    } else if (error) {
        Swal.fire({ icon: 'error', title: 'خطأ', text: error.message, background: '#1e1e2f', color: '#fff' });
    } else {
        Toast.fire({ icon: 'success', title: 'تم إصدار الكوبون بنجاح! 🎟️' });
        closeCouponModal();
        fetchCoupons();
    }
});

// 3. تفعيل/إيقاف الكوبون مؤقتاً
window.toggleCouponStatus = async function(id, currentStatus) {
    await supabaseClient.from('coupons').update({ is_active: !currentStatus }).eq('id', id);
    Toast.fire({ icon: 'success', title: 'تم تغيير حالة الكوبون' });
    fetchCoupons();
}

// 4. مسح الكوبون نهائياً
window.deleteCoupon = async function(id) {
    Swal.fire({
        title: 'متأكد من المسح؟', text: "لن يتمكن العملاء من استخدام هذا الكوبون مجدداً!", icon: 'warning',
        showCancelButton: true, confirmButtonColor: '#d33', cancelButtonColor: '#3085d6', confirmButtonText: 'نعم، امسحه', cancelButtonText: 'إلغاء', background: '#1e1e2f', color: '#fff'
    }).then(async (result) => {
        if (result.isConfirmed) {
            await supabaseClient.from('coupons').delete().eq('id', id);
            fetchCoupons();
            Toast.fire({ icon: 'success', title: 'تم مسح الكوبون' });
        }
    });
}

// نوافذ المودال
window.openCouponModal = function() { 
    document.getElementById('coupon-form').reset();
    document.getElementById('addCouponModal').style.display = 'flex'; 
}
window.closeCouponModal = function() { document.getElementById('addCouponModal').style.display = 'none'; }