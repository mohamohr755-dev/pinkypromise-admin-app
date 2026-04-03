const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);
const Toast = Swal.mixin({ toast: true, position: 'top-end', showConfirmButton: false, timer: 3000, timerProgressBar: true, background: '#1e1e2f', color: '#fff' });

// FIX: غيرنا 'reviews' → 'product_reviews' عشان يتطابق مع الموقع
const REVIEWS_TABLE = 'product_reviews';

document.addEventListener('DOMContentLoaded', fetchReviews);

async function fetchReviews() {
    const tbody = document.getElementById('reviews-table-body');
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 20px;">جاري تحميل التقييمات...</td></tr>';

    const { data: reviews, error } = await supabaseClient
        .from(REVIEWS_TABLE)
        .select('*, products(name)')
        .order('created_at', { ascending: false });

    if (error) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 20px; color:red;">حدث خطأ في التحميل</td></tr>';
        console.error(error);
        return;
    }

    if (!reviews || reviews.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 20px; color: var(--text-muted);">لا توجد تقييمات حالياً</td></tr>';
        return;
    }

    tbody.innerHTML = reviews.map(r => {
        const stars = '⭐'.repeat(r.rating || 0);
        const productName = r.products?.name || '—';
        const date = new Date(r.created_at).toLocaleDateString('ar-EG');

        const approvedBadge = r.is_approved
            ? `<span style="background:rgba(46,160,67,0.2); color:#2EA043; padding:4px 10px; border-radius:5px; font-size:12px; font-weight:bold;">منشور ✅</span>`
            : `<span style="background:rgba(211,51,51,0.2); color:#d33; padding:4px 10px; border-radius:5px; font-size:12px; font-weight:bold;">مخفي ⏳</span>`;

        const pinnedBadge = r.is_pinned
            ? `<span style="background:rgba(212,175,55,0.2); color:var(--accent-gold); padding:4px 8px; border-radius:5px; font-size:11px; margin-right:4px;"><i class="fas fa-thumbtack"></i> مثبت</span>`
            : '';

        return `
        <tr>
            <td>
                <div style="font-weight:bold; color:white;">${r.customer_name || 'زائر'}</div>
                <div style="font-size:12px; color:var(--text-muted);">${date}</div>
            </td>
            <td style="color:var(--accent-gold); font-size:12px;">${productName}</td>
            <td style="font-size:16px; letter-spacing:2px;">${stars}</td>
            <td style="max-width:250px; font-size:13px; color:var(--text-main);">${r.comment_text || '—'}</td>
            <td>${pinnedBadge}${approvedBadge}</td>
            <td>
                <div style="display:flex; gap:5px; flex-wrap:wrap;">
                    <button class="btn-glow" onclick="toggleApprove('${r.id}', ${r.is_approved})" style="padding:5px 10px; font-size:12px; border-radius:6px;" title="${r.is_approved ? 'إخفاء' : 'نشر'}">
                        <i class="fas ${r.is_approved ? 'fa-eye-slash' : 'fa-check'}"></i> ${r.is_approved ? 'إخفاء' : 'نشر'}
                    </button>
                    <button class="btn-glow" onclick="togglePin('${r.id}', ${r.is_pinned})" style="padding:5px 10px; font-size:12px; border-radius:6px; background:${r.is_pinned ? '#555' : 'var(--accent-gold)'}; color:#000;" title="${r.is_pinned ? 'فك التثبيت' : 'تثبيت'}">
                        <i class="fas fa-thumbtack"></i>
                    </button>
                    <button class="btn-danger" onclick="deleteReview('${r.id}')" style="padding:5px 10px; font-size:12px; border-radius:6px;">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>`;
    }).join('');
}

window.toggleApprove = async function(id, isCurrentlyApproved) {
    const { error } = await supabaseClient
        .from(REVIEWS_TABLE)
        .update({ is_approved: !isCurrentlyApproved })
        .eq('id', id);
    if (!error) {
        Toast.fire({ icon: 'success', title: isCurrentlyApproved ? 'تم إخفاء التقييم' : 'تم نشر التقييم ✅' });
        fetchReviews();
    }
}

window.togglePin = async function(id, isCurrentlyPinned) {
    const { error } = await supabaseClient
        .from(REVIEWS_TABLE)
        .update({ is_pinned: !isCurrentlyPinned })
        .eq('id', id);
    if (!error) {
        Toast.fire({ icon: 'success', title: isCurrentlyPinned ? 'تم فك التثبيت' : 'تم التثبيت 📌' });
        fetchReviews();
    }
}

window.deleteReview = async function(id) {
    Swal.fire({
        title: 'حذف التقييم؟', text: 'لن تتمكن من استرجاعه.', icon: 'warning',
        showCancelButton: true, confirmButtonColor: '#d33', cancelButtonColor: '#3085d6',
        confirmButtonText: 'نعم، احذفه', cancelButtonText: 'إلغاء',
        background: '#1e1e2f', color: '#fff'
    }).then(async result => {
        if (result.isConfirmed) {
            const { error } = await supabaseClient.from(REVIEWS_TABLE).delete().eq('id', id);
            if (!error) {
                Toast.fire({ icon: 'success', title: 'تم حذف التقييم' });
                fetchReviews();
            }
        }
    });
}

window.logout = function() { localStorage.clear(); window.location.href = 'login.html'; }
