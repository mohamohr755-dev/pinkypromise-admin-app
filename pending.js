const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

let allPendingOrders = [];

document.addEventListener('DOMContentLoaded', () => {
    fetchPendingOrders();
    setupRealtimeNotifications();
});

function setupRealtimeNotifications() {
    supabaseClient
        .channel('custom-insert-channel')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, payload => {
            Swal.fire({
                toast: true, position: 'top-end', icon: 'info',
                title: '🔔 أوردر جديد وصل!',
                text: `العميل: ${payload.new.customer_name} | القيمة: ${payload.new.total_amount} EGP`,
                showConfirmButton: false, timer: 8000,
                background: '#1e1e2f', color: '#fff', timerProgressBar: true
            });
            fetchPendingOrders();
        })
        .subscribe();
}

async function fetchPendingOrders() {
    const tbody = document.getElementById('pending-table-body');
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 20px;">جاري تحميل العمليات المعلقة...</td></tr>';

    let { data: orders } = await supabaseClient
        .from('orders')
        .select('*')
        .neq('status', 'Delivered')
        .neq('status', 'Returned')
        .order('created_at', { ascending: false });

    if (orders) {
        allPendingOrders = orders;
        renderPendingOrders(allPendingOrders);
    } else {
        renderPendingOrders([]);
    }
}

function renderPendingOrders(ordersList) {
    const tbody = document.getElementById('pending-table-body');
    tbody.innerHTML = '';

    if (ordersList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 30px; color: var(--text-muted);"><i class="fas fa-check-circle" style="font-size: 2rem; display:block; margin-bottom:10px; color: var(--success);"></i>لا توجد عمليات معلقة.</td></tr>';
        return;
    }

    ordersList.forEach(o => {
        let actionButtons = '';
        let statusBadge = '';

        // FIX: أضفنا 'New' — ده الـ status اللي بيتحفظ من الموقع
        if (o.status === 'New' || o.status === 'Pending' || o.status === 'Ordered' || o.status === 'تحت المراجعة') {
            statusBadge = '<span style="background:#e74c3c; color:white; padding:5px 10px; border-radius:5px; font-size:12px;"><i class="fas fa-clock"></i> جديد — قيد المراجعة</span>';
            actionButtons = `<button class="btn-glow btn-success" onclick="updateOrderStatus('${o.id}', 'Confirmed')" style="padding:8px; font-size:13px;"><i class="fas fa-phone"></i> تأكيد الطلب</button>`;
        }
        else if (o.status === 'Confirmed') {
            statusBadge = '<span style="background:#f39c12; color:white; padding:5px 10px; border-radius:5px; font-size:12px;"><i class="fas fa-box-open"></i> تم التأكيد</span>';
            actionButtons = `<button class="btn-glow" onclick="updateOrderStatus('${o.id}', 'Shipped')" style="padding:8px; font-size:13px; background:#3498db;"><i class="fas fa-truck"></i> تسليم للمندوب</button>`;
        }
        else if (o.status === 'Shipped' || o.status === 'Shipping') {
            statusBadge = '<span style="background:#3498db; color:white; padding:5px 10px; border-radius:5px; font-size:12px;"><i class="fas fa-shipping-fast"></i> جاري التوصيل</span>';
            actionButtons = `
                <div style="display:flex; gap:5px;">
                    <button class="btn-glow btn-success" onclick="updateOrderStatus('${o.id}', 'Delivered')" style="padding:8px; font-size:12px;"><i class="fas fa-check-double"></i> استلم 💸</button>
                    <button class="btn-glow btn-danger" onclick="returnOrderToStock('${o.id}')" style="padding:8px; font-size:12px;"><i class="fas fa-undo"></i> رفض</button>
                </div>`;
        }

        // بيانات العميل — من order columns مباشرة (مش join)
        const customerName    = o.customer_name    || '—';
        const customerPhone   = o.customer_phone   || '—';
        const customerAddress = o.customer_address || '—';

        const shortId = `#GLW-${o.id.substring(0, 6).toUpperCase()}`;
        const date    = new Date(o.created_at).toLocaleDateString('ar-EG');

        // عرض الأصناف لو موجودة
        let itemsPreview = '';
        if (o.order_items && Array.isArray(o.order_items) && o.order_items.length > 0) {
            itemsPreview = `<div style="margin-top:6px; font-size:11px; color:var(--text-muted);">
                ${o.order_items.map(i => `<span style="background:rgba(255,255,255,0.05); padding:2px 6px; border-radius:4px; margin:2px; display:inline-block;">${i.name} ×${i.qty}</span>`).join('')}
            </div>`;
        }

        tbody.innerHTML += `
        <tr>
            <td style="font-family:monospace; color:var(--text-muted);">
                ${shortId}<br>
                <span style="font-size:11px;">${date}</span>
            </td>
            <td>
                <div style="font-weight:bold; color:white;">${customerName}</div>
                <div style="font-size:0.85rem; color:var(--text-muted);"><i class="fas fa-phone"></i> ${customerPhone}</div>
                <div style="font-size:0.85rem; color:var(--text-muted);"><i class="fas fa-map-marker-alt"></i> ${customerAddress}</div>
            </td>
            <td style="color:var(--accent-gold); font-family:monospace; font-weight:bold; font-size:1.1rem;">
                ${Number(o.total_amount).toLocaleString()} EGP
                ${itemsPreview}
            </td>
            <td>${statusBadge}</td>
            <td>${o.notes || '<span style="color:var(--text-muted);">—</span>'}</td>
            <td>${actionButtons}</td>
        </tr>`;
    });
}

document.getElementById('search-pending').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase().trim();
    const filtered = allPendingOrders.filter(o =>
        (o.id && o.id.toLowerCase().includes(q)) ||
        (o.customer_name  && o.customer_name.toLowerCase().includes(q)) ||
        (o.customer_phone && o.customer_phone.includes(q))
    );
    renderPendingOrders(filtered);
});

window.updateOrderStatus = async function(orderId, newStatus) {
    const btn = event.currentTarget;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>...';
    btn.disabled = true;

    const { error } = await supabaseClient.from('orders').update({ status: newStatus }).eq('id', orderId);

    if (error) {
        Swal.fire({ title: 'حصلت مشكلة!', text: 'مقدرناش نحدث الطلب.', icon: 'error', background: '#1e1e2f', color: '#fff' });
        btn.disabled = false;
    } else {
        if (newStatus === 'Delivered') {
            Swal.fire({ title: 'أشطر كتكوت! 🐥', text: 'الطلب اتسلم والفلوس دخلت الخزنة 💸', icon: 'success', confirmButtonColor: '#D4AF37', background: '#1e1e2f', color: '#fff' });
        }
        fetchPendingOrders();
    }
}

window.returnOrderToStock = async function(orderId) {
    Swal.fire({
        title: 'متأكد إنك عايز ترجع الطلب؟',
        text: 'المنتجات هترجع تزيد في المخزن تاني.',
        icon: 'warning', showCancelButton: true,
        confirmButtonColor: '#d33', cancelButtonColor: '#3085d6',
        confirmButtonText: 'أيوة، رجع المخزن', cancelButtonText: 'إلغاء',
        background: '#1e1e2f', color: '#fff'
    }).then(async (result) => {
        if (result.isConfirmed) {
            const { data: order } = await supabaseClient.from('orders').select('order_items').eq('id', orderId).single();
            if (order && order.order_items) {
                for (let item of order.order_items) {
                    const { data: product } = await supabaseClient.from('products').select('stock_quantity').eq('id', item.id).single();
                    if (product) {
                        await supabaseClient.from('products').update({
                            stock_quantity: (product.stock_quantity || 0) + (item.qty || 1)
                        }).eq('id', item.id);
                    }
                }
            }
            await supabaseClient.from('orders').update({ status: 'Returned' }).eq('id', orderId);
            Swal.fire({ title: 'تم الإرجاع', text: 'المنتجات رجعت المخزن بأمان 📦', icon: 'info', confirmButtonColor: '#D4AF37', background: '#1e1e2f', color: '#fff' });
            fetchPendingOrders();
        }
    });
}

window.logout = function() { localStorage.clear(); window.location.href = 'login.html'; }
