const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

// متغير جلوبال بنحفظ فيه كل الطلبات عشان لما تدوس طباعة، يجيب بيانات الطلب من هنا بدل ما يعمل Load تاني
let globalOrders = [];

document.addEventListener('DOMContentLoaded', fetchInvoices);

async function fetchInvoices() {
    const tbody = document.getElementById('invoices-table-body');
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px;">جاري تحميل السجلات...</td></tr>';
    
    let { data: orders } = await supabaseClient.from('orders').select('*, customers(*)').order('created_at', { ascending: false });
    tbody.innerHTML = ''; 
    
    if(orders) {
        globalOrders = orders; // حفظنا الطلبات في المتغير الجلوبال
        
        orders.forEach(order => {
            const date = new Date(order.created_at).toLocaleDateString('ar-EG');
            const shortId = `GLW-${order.id.substring(0,6).toUpperCase()}`;
            
            tbody.innerHTML += `
            <tr>
                <td style="font-family: monospace; color: var(--accent-gold);">#${shortId}</td>
                <td style="font-weight: bold;">${order.customers ? order.customers.full_name : 'غير معروف'}</td>
                <td style="color: var(--text-muted);">${date}</td>
                <td style="color: var(--success); font-weight: bold;">${order.total_amount} EGP</td>
                <td style="display: flex; gap: 8px; justify-content: flex-end;">
                    <button class="btn-glow" style="padding:8px 12px; font-size:12px;" onclick="generatePDF('${order.id}')"><i class="fas fa-file-invoice"></i> فاتورة</button>
                    <button class="btn-glow" style="padding:8px 12px; font-size:12px; background:var(--accent-gold); color:black;" onclick="generateShippingLabel('${order.id}')"><i class="fas fa-truck"></i> بوليصة</button>
                </td>
            </tr>`;
        });
    } else {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">لا توجد سجلات حالياً.</td></tr>';
    }
}

// 📄 دالة طباعة الفاتورة (Invoice) للعميل (بتتحط جوه الأوردر)
window.generatePDF = function(orderId) {
    const order = globalOrders.find(o => o.id === orderId);
    if(!order) return alert('الطلب غير موجود!');

    const date = new Date(order.created_at).toLocaleString('ar-EG');
    const shortId = `GLW-${order.id.substring(0,6).toUpperCase()}`;
    
    // تجميع المنتجات في الفاتورة
    let itemsHTML = '';
    if(order.order_items && order.order_items.length > 0) {
        order.order_items.forEach(item => {
            itemsHTML += `
                <tr style="border-bottom: 1px solid #eee;">
                    <td style="padding: 10px; text-align: right;">${item.name}</td>
                    <td style="padding: 10px; text-align: center;">1</td>
                    <td style="padding: 10px; text-align: left;">${item.price} EGP</td>
                </tr>
            `;
        });
    } else {
        itemsHTML = '<tr><td colspan="3" style="text-align:center;">لا توجد تفاصيل للمنتجات</td></tr>';
    }

    const invoiceContent = `
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
            <meta charset="UTF-8">
            <title>فاتورة رقم ${shortId}</title>
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap');
                body { font-family: 'Cairo', sans-serif; padding: 40px; color: #333; }
                .invoice-box { max-width: 800px; margin: auto; padding: 30px; border: 1px solid #eee; box-shadow: 0 0 10px rgba(0, 0, 0, 0.15); font-size: 16px; line-height: 24px; }
                .header { display: flex; justify-content: space-between; border-bottom: 2px solid #D4AF37; padding-bottom: 20px; margin-bottom: 20px; }
                .logo { font-size: 28px; font-weight: 900; color: #6E40C9; }
                .invoice-details { text-align: left; }
                .customer-info { margin-bottom: 30px; background: #f9f9f9; padding: 15px; border-radius: 8px; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                th { background: #6E40C9; color: white; padding: 10px; text-align: right; }
                .total-row { font-size: 20px; font-weight: bold; color: #D4AF37; text-align: left; margin-top: 20px; border-top: 2px solid #eee; padding-top: 20px; }
                .footer { text-align: center; margin-top: 50px; font-size: 14px; color: #777; border-top: 1px solid #eee; padding-top: 20px; }
            </style>
        </head>
        <body>
            <div class="invoice-box">
                <div class="header">
                    <div>
                        <div class="logo">Pinky Promise</div>
                        <div>Enterprise System</div>
                    </div>
                    <div class="invoice-details">
                        <strong>رقم الفاتورة:</strong> #${shortId}<br>
                        <strong>التاريخ:</strong> ${date}
                    </div>
                </div>

                <div class="customer-info">
                    <strong>بيانات العميل:</strong><br>
                    الاسم: ${order.customers.full_name}<br>
                    رقم الهاتف: ${order.customers.phone_number}<br>
                    العنوان: ${order.customers.address}
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>المنتج</th>
                            <th style="text-align: center;">الكمية</th>
                            <th style="text-align: left;">السعر</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHTML}
                    </tbody>
                </table>

                <div class="total-row">
                    إجمالي المطلوب: ${order.total_amount} EGP
                </div>

                <div class="footer">
                    شكراً لتسوقكم مع Pinky Promise!<br>
                    تم إصدار هذه الفاتورة إلكترونياً ولا تحتاج إلى توقيع.
                </div>
            </div>
            <script>
                // أمر الطباعة التلقائي أول ما الصفحة تفتح
                window.onload = function() { window.print(); }
            </script>
        </body>
        </html>
    `;

    const printWin = window.open('', '_blank');
    printWin.document.write(invoiceContent);
    printWin.document.close();
}

// 📦 دالة طباعة بوليصة الشحن (Waybill) لشركة الشحن (بتتلزق بره الكرتونة)
window.generateShippingLabel = function(orderId) {
    const order = globalOrders.find(o => o.id === orderId);
    if(!order) return alert('الطلب غير موجود!');

    const shortId = `GLW-${order.id.substring(0,6).toUpperCase()}`;

    const labelContent = `
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
            <meta charset="UTF-8">
            <title>بوليصة شحن ${shortId}</title>
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@700;900&display=swap');
                body { font-family: 'Cairo', sans-serif; display: flex; justify-content: center; padding: 20px; background: #fff; }
                .label-box { width: 100mm; height: 150mm; border: 4px solid #000; padding: 20px; box-sizing: border-box; position: relative; }
                .logo-section { text-align: center; border-bottom: 2px dashed #000; padding-bottom: 15px; margin-bottom: 15px; }
                .logo { font-size: 24px; font-weight: 900; letter-spacing: 1px; }
                .tracking-number { font-size: 20px; font-family: monospace; background: #000; color: #fff; display: inline-block; padding: 5px 15px; margin-top: 10px; }
                .info-section { margin-bottom: 15px; font-size: 16px; line-height: 1.6; }
                .info-label { color: #555; font-size: 12px; }
                .info-value { font-weight: bold; font-size: 18px; }
                .cod-section { text-align: center; border: 3px solid #000; padding: 15px; margin-top: 20px; }
                .cod-amount { font-size: 28px; font-weight: 900; }
                .barcode-placeholder { height: 60px; border: 1px solid #ccc; margin-top: 20px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #999; background-image: repeating-linear-gradient(90deg, #000, #000 2px, transparent 2px, transparent 4px); background-size: contain; background-repeat: no-repeat; background-position: center;}
                .footer { position: absolute; bottom: 10px; width: 100%; text-align: center; font-size: 10px; color: #666; left: 0; }
            </style>
        </head>
        <body>
            <div class="label-box">
                <div class="logo-section">
                    <div class="logo">Pinky Promise</div>
                    <div class="tracking-number">#${shortId}</div>
                </div>

                <div class="info-section">
                    <div class="info-label">إلى (المرسل إليه):</div>
                    <div class="info-value">${order.customers.full_name}</div>
                </div>

                <div class="info-section">
                    <div class="info-label">رقم الهاتف:</div>
                    <div class="info-value" style="direction: ltr; text-align: right;">${order.customers.phone_number}</div>
                </div>

                <div class="info-section">
                    <div class="info-label">عنوان التسليم التفصيلي:</div>
                    <div class="info-value" style="font-size: 14px;">${order.customers.address}</div>
                </div>

                <div class="cod-section">
                    <div class="info-label">المبلغ المطلوب تحصيله (C.O.D)</div>
                    <div class="cod-amount">${order.total_amount} ج.م</div>
                </div>

                <div class="barcode-placeholder">
                    </div>

                <div class="footer">
                    Generated by Pinky Promise System
                </div>
            </div>
            <script>
                // أمر الطباعة
                window.onload = function() { window.print(); }
            </script>
        </body>
        </html>
    `;

    const printWin = window.open('', '_blank');
    printWin.document.write(labelContent);
    printWin.document.close();
}

window.logout = function() { localStorage.clear(); window.location.href = 'login.html'; }