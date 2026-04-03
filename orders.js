const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

let currentManualOrder = []; 
let currentManualTotal = 0;
let currentCustomerId = null; 

document.addEventListener('DOMContentLoaded', () => {
    fetchProductsForDropdown();
    fetchRecentOrders();
});

// سحب المنتجات للسلة
async function fetchProductsForDropdown() {
    const select = document.getElementById('order-product-select');
    let { data: products } = await supabaseClient.from('products').select('*');
    select.innerHTML = '<option value="">-- اختر منتجاً لتكوين الطلب --</option>';
    if(products) {
        products.forEach(p => {
            select.innerHTML += `<option value="${p.id}" data-price="${p.price}" data-name="${p.name}">${p.name} - ${p.price} EGP</option>`;
        });
    }
}

// إضافة للسلة
window.addProductToManualOrder = function() {
    const select = document.getElementById('order-product-select');
    if(!select.value) return;
    const opt = select.options[select.selectedIndex];
    currentManualOrder.push({ id: select.value, name: opt.getAttribute('data-name'), price: parseFloat(opt.getAttribute('data-price')) });
    updateManualOrderUI();
}

// تحديث الشاشة
function updateManualOrderUI() {
    const list = document.getElementById('manual-order-items');
    list.innerHTML = ''; currentManualTotal = 0;
    if(currentManualOrder.length === 0) {
        list.innerHTML = '<li style="text-align:center; color:var(--text-muted); margin-top:50px;">السلة فارغة حالياً</li>';
    } else {
        currentManualOrder.forEach((item, index) => {
            currentManualTotal += item.price;
            list.innerHTML += `<li style="display:flex; justify-content:space-between; padding:10px; border-bottom:1px solid rgba(255,255,255,0.05);">
                <span style="color:var(--text-main); font-weight:bold;">${item.name}</span> 
                <span><span style="color:var(--accent-gold); margin-left:15px;">${item.price} EGP</span> 
                <button type="button" class="btn-glow btn-danger" onclick="removeManualItem(${index})" style="padding:5px 10px;"><i class="fas fa-times"></i></button></span>
            </li>`;
        });
    }
    document.getElementById('manual-order-total').innerText = currentManualTotal.toLocaleString();
}

window.removeManualItem = function(index) { currentManualOrder.splice(index, 1); updateManualOrderUI(); }

// بحث ذكي عن العميل
// بحث ذكي عن العميل (محدث بـ SweetAlert)
window.checkCustomerByPhone = async function() {
    const phone = document.getElementById('c-phone').value.trim();
    if(!phone) return;
    
    let { data: customer } = await supabaseClient
        .from('customers')
        .select('*')
        .eq('phone_number', phone)
        .single();
        
    if(customer) {
        // 1. ملء البيانات في الخانات
        document.getElementById('c-name').value = customer.full_name;
        document.getElementById('c-address').value = customer.address;
        currentCustomerId = customer.id;
        
        // 2. رسالة شيك سريعة بدل الـ Alert المزعج
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'عميل مسجل بالفعل ✅',
            text: 'تم سحب بياناته بنجاح',
            showConfirmButton: false,
            timer: 2500,
            background: '#1e1e2f',
            color: '#fff'
        });
    } else {
        // لو العميل مش موجود، نفضي الخانات عشان يكتبها هو
        currentCustomerId = null; 
        document.getElementById('c-name').value = '';
        document.getElementById('c-address').value = '';
    }
}

// تنفيذ العملية
// تنفيذ العملية (محدثة بـ SweetAlert ومعالجة الأخطاء)
document.getElementById('manual-order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if(currentManualOrder.length === 0) { 
        Swal.fire('تنبيه!', 'يجب إضافة منتجات للسلة أولاً!', 'warning'); 
        return; 
    }

    const phone = document.getElementById('c-phone').value;
    const name = document.getElementById('c-name').value;
    const address = document.getElementById('c-address').value;
    
    const btn = document.getElementById('submit-order-btn'); 
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري المعالجة...'; 
    btn.disabled = true;

    try {
        // 1. تسجيل العميل لو مش موجود
        if(!currentCustomerId) {
            const { data: newCustomer, error: cError } = await supabaseClient
                .from('customers')
                .insert([{ full_name: name, phone_number: phone, address: address }])
                .select()
                .single();
                
            if(cError) throw new Error("مشكلة في تسجيل بيانات العميل: " + cError.message);
            if(newCustomer) currentCustomerId = newCustomer.id;
        }

        // 2. تسجيل الأوردر (خلينا الحالة Pending زي ما اتفقنا)
        const { error: oError } = await supabaseClient.from('orders').insert([{
            customer_id: currentCustomerId, 
            total_amount: currentManualTotal, 
            order_items: currentManualOrder, 
            status: 'Pending', 
            order_source: 'Terminal'
        }]);

        if(oError) throw new Error("مشكلة في حفظ الطلب: " + oError.message);

        // 3. رسالة النجاح الشيك
        Swal.fire({
            title: 'تم بنجاح! 🎉',
            text: 'تم تسجيل الطلب في السيستم وإرساله للعمليات المعلقة.',
            icon: 'success',
            background: '#1e1e2f', color: '#fff'
        });

        // 4. تصفير الشاشة
        currentManualOrder = []; 
        updateManualOrderUI();
        document.getElementById('manual-order-form').reset(); 
        currentCustomerId = null;
        fetchRecentOrders(); 

    } catch (err) {
        // لو حصل أي إيرور هيمسكه هنا ويطلعهولك بدل رسالة System Error المبهمة
        console.error(err);
        Swal.fire('لم يتم التسجيل', err.message, 'error');
    }
    
    btn.innerHTML = '<i class="fas fa-check-circle"></i> تنفيذ العملية (Execute)'; 
    btn.disabled = false;
});

// سحب العمليات الحديثة مع زراير التحكم في الحالة
async function fetchRecentOrders() {
    const tbody = document.getElementById('orders-table-body');
    let { data: orders } = await supabaseClient.from('orders').select('*, customers(full_name)').order('created_at', { ascending: false }).limit(20);
    tbody.innerHTML = '';
    
    if(orders) {
        orders.forEach(o => {
            const sourceIcon = o.order_source === 'Terminal' ? '<i class="fas fa-terminal" style="color:var(--primary-glow);"></i> Terminal' : '<i class="fas fa-globe" style="color:var(--success);"></i> Web';
            
            // تحديد حالة الطلب والزراير المناسبة
            let actionButtons = '';
            let statusClass = 'status-new'; 
            let displayStatus = o.status;

            // لو الطلب لسه جديد
            if (o.status === 'Pending' || o.status === 'Ordered') {
                actionButtons = `<button class="btn-glow" onclick="updateOrderStatus('${o.id}', 'Shipping')" style="padding: 5px 10px; font-size: 12px;">شحن <i class="fas fa-truck"></i></button>`;
                displayStatus = 'طلب جديد';
            } 
            // لو الطلب اتشحن
            else if (o.status === 'Shipping') {
                actionButtons = `<button class="btn-glow" onclick="updateOrderStatus('${o.id}', 'Delivered')" style="padding: 5px 10px; font-size: 12px; background: var(--accent-gold); color: black;">وصل للعميل <i class="fas fa-box"></i></button>`;
                displayStatus = 'جاري الشحن';
                statusClass = 'status-pending'; // ممكن تعمل كلاس لونه أصفر في الـ CSS
            } 
            // لو المندوب وصل للعميل (هنا الاختيار: استلم ولا رفض؟)
            else if (o.status === 'Delivered') {
                actionButtons = `
                    <div style="display: flex; gap: 5px; justify-content: center;">
                        <button class="btn-glow btn-success" onclick="updateOrderStatus('${o.id}', 'Received')" style="padding: 5px; font-size: 12px;"><i class="fas fa-check"></i> استلم</button>
                        <button class="btn-glow btn-danger" onclick="returnOrderToStock('${o.id}')" style="padding: 5px; font-size: 12px;"><i class="fas fa-times"></i> رفض</button>
                    </div>
                `;
                displayStatus = 'قيد التسليم';
            } 
            // لو استلم (الفلوس بتسمع)
            else if (o.status === 'Received') {
                actionButtons = `<span style="color: #4CAF50; font-size: 14px;"><i class="fas fa-check-double"></i> مكتمل</span>`;
                displayStatus = 'تم الاستلام';
                statusClass = 'status-success'; // اعمل كلاس لونه أخضر
            } 
            // لو رفض (رجع المخزن)
            else if (o.status === 'Returned') {
                actionButtons = `<span style="color: #f44336; font-size: 14px;"><i class="fas fa-undo"></i> مرتجع للمخزن</span>`;
                displayStatus = 'مرتجع';
                statusClass = 'status-danger'; // اعمل كلاس لونه أحمر
            }

            tbody.innerHTML += `<tr>
                <td style="font-family:monospace; color:var(--text-muted);">#GLW-${o.id.substring(0,6).toUpperCase()}</td>
                <td style="font-weight:bold;">${o.customers ? o.customers.full_name : 'غير معروف'}</td>
                <td style="color:var(--accent-gold); font-family:monospace; font-weight:bold;">${o.total_amount} EGP</td>
                <td><span class="status-badge ${statusClass}">${displayStatus}</span></td>
                <td>${sourceIcon}</td>
                <td>${actionButtons}</td>
            </tr>`;
        });
    }
}
// دالة لتحديث حالة الطلب العادية (شحن، توصيل، استلام)
window.updateOrderStatus = async function(orderId, newStatus) {
    // تحديث الحالة في قاعدة البيانات
    const { error } = await supabaseClient
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId);

    if (error) {
        alert('حدث خطأ أثناء تحديث حالة الطلب.');
        console.error(error);
    } else {
        // لو الحالة بقت Received، دي اللحظة اللي الإيرادات هتزيد فيها (هتتظبط في فايل الداشبورد)
        fetchRecentOrders(); // تحديث الجدول
    }
}

// دالة لرفض الطلب وإرجاع المنتجات للمخزن
window.returnOrderToStock = async function(orderId) {
    if(!confirm('هل أنت متأكد من رفض الطلب وإرجاع المنتجات للمخزن؟')) return;

    // 1. نجيب تفاصيل الطلب عشان نعرف إيه المنتجات اللي جواه
    const { data: order, error: fetchError } = await supabaseClient
        .from('orders')
        .select('order_items')
        .eq('id', orderId)
        .single();

    if (order && order.order_items) {
        // 2. نلف على المنتجات ونزود الكمية (stock) في جدول المنتجات
        // ملاحظة: لازم يكون عندك عمود اسمه stock في جدول products في Supabase
        for (let item of order.order_items) {
            // نجيب الكمية الحالية للمنتج
            const { data: product } = await supabaseClient
                .from('products')
                .select('stock')
                .eq('id', item.id)
                .single();

            if (product) {
                // نزود الكمية بمقدار 1 (باعتبار إن كل عنصر في المصفوفة يمثل قطعة واحدة)
                await supabaseClient
                    .from('products')
                    .update({ stock: (product.stock || 0) + 1 })
                    .eq('id', item.id);
            }
        }
    }

    // 3. نحدث حالة الطلب لـ "مرتجع"
    await updateOrderStatus(orderId, 'Returned');
    alert('تم إلغاء الطلب وإرجاع المنتجات بنجاح للمخزن!');
}
window.logout = function() { localStorage.clear(); window.location.href = 'login.html'; }