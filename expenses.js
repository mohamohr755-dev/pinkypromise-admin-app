const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

let allProducts = [];

document.addEventListener('DOMContentLoaded', () => {
    fetchProductsForSelect();
    fetchExpensesHistory();
});

// سحب المنتجات من المخزن
async function fetchProductsForSelect() {
    const select = document.getElementById('purchase-product');
    let { data: products } = await supabaseClient.from('products').select('*').order('name');
    
    select.innerHTML = '<option value="">-- اختر المنتج لتزويد كميته --</option>';
    if (products) {
        allProducts = products;
        products.forEach(p => {
            select.innerHTML += `<option value="${p.id}">📦 ${p.name} (الحالي: ${p.stock_quantity || 0})</option>`;
        });
    }
}

// عرض سجل المصروفات
async function fetchExpensesHistory() {
    const tbody = document.getElementById('expenses-table-body');
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">جاري تحميل السجل...</td></tr>';
    
    let { data: expenses } = await supabaseClient.from('expenses').select('*').order('created_at', { ascending: false });
    tbody.innerHTML = '';
    
    if (expenses && expenses.length > 0) {
        expenses.forEach(e => {
            // تنسيق التاريخ بشكل جميل
            const date = new Date(e.created_at).toLocaleDateString('ar-EG', {
                day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
            });
            
            tbody.innerHTML += `
            <tr>
                <td style="font-family: monospace; color: var(--text-muted);">#EXP-${e.id}</td>
                <td style="color: white; font-weight: 500;">${e.description}</td>
                <td style="color: var(--text-muted); font-size: 0.9rem;">${date}</td>
                <td style="color: #ff4d4d; font-weight: bold; font-family: monospace;">- ${e.amount.toLocaleString()} EGP</td>
            </tr>`;
        });
    } else {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color: var(--text-muted); padding: 20px;">لا توجد مصروفات مسجلة.</td></tr>';
    }
}

// 📦 تزويد المخزن (إضافة كمية فقط)
document.getElementById('purchase-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-purchase');
    const productId = document.getElementById('purchase-product').value;
    const qty = parseInt(document.getElementById('purchase-qty').value);
    
    if (!productId) return;
    const product = allProducts.find(p => p.id === productId);

    Swal.fire({
        title: 'تأكيد تزويد المخزن',
        html: `سيتم إضافة <b>${qty} قطعة</b> إلى <b>${product.name}</b>.<br><small style="color:gray;">هذه العملية لا تظهر في سجل المصروفات.</small>`,
        icon: 'info',
        showCancelButton: true,
        confirmButtonColor: '#D4AF37',
        confirmButtonText: 'إضافة للمخزن',
        cancelButtonText: 'إلغاء',
        background: '#1e1e2f', color: '#fff'
    }).then(async (result) => {
        if (result.isConfirmed) {
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';
            btn.disabled = true;

            const newStock = (product.stock_quantity || 0) + qty;
            await supabaseClient.from('products').update({ stock_quantity: newStock }).eq('id', productId);

            Swal.fire({ icon: 'success', title: 'تم التحديث! 📦', background: '#1e1e2f', color: '#fff' });
            document.getElementById('purchase-form').reset();
            fetchProductsForSelect(); 
            btn.innerHTML = '<i class="fas fa-plus-circle"></i> تزويد المخزن (بدون خصم)';
            btn.disabled = false;
        }
    });
});

// 💸 خصم مصروف فعلي من الخزنة
document.getElementById('general-expense-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-general');
    const desc = document.getElementById('gen-desc').value;
    const amount = parseFloat(document.getElementById('gen-amount').value);

    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الخصم...';
    btn.disabled = true;

    try {
        const { error } = await supabaseClient.from('expenses').insert([{ description: desc, amount: amount }]);
        if (error) throw error;

        Swal.fire({
            toast: true, position: 'top-end', icon: 'success', title: 'تم خصم المبلغ من الخزنة',
            showConfirmButton: false, timer: 3000, background: '#1e1e2f', color: '#fff'
        });

        document.getElementById('general-expense-form').reset();
        fetchExpensesHistory();
    } catch (err) {
        Swal.fire('خطأ', 'تعذر تسجيل المصروف', 'error');
    }

    btn.innerHTML = '<i class="fas fa-minus-circle"></i> خصم من الخزنة';
    btn.disabled = false;
});

window.logout = function() { localStorage.clear(); window.location.href = 'login.html'; }