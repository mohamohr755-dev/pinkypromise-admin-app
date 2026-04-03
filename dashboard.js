const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

// متغيرات عشان نحتفظ بالداتا للـ Excel
let exportData = []; 
let financeChartInstance = null;
let sourceChartInstance = null;

document.addEventListener('DOMContentLoaded', () => {
    const empName = localStorage.getItem('empName');
    if(empName) document.getElementById('welcome-msg').innerText = empName;
    
    fetchFinancialData(); // سحب الداتا أول ما الصفحة تفتح
});

// دالة سحب البيانات بناءً على فلتر التاريخ
window.fetchFinancialData = async function() {
    const filter = document.getElementById('date-filter').value;
    
    // تحديد تاريخ البداية للفلترة
    let startDate = null;
    const now = new Date();
    
    if (filter === 'today') {
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    } else if (filter === 'month') {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    } else if (filter === 'year') {
        startDate = new Date(now.getFullYear(), 0, 1).toISOString();
    }

    // بناء الاستعلامات (Queries)
    let ordersQuery = supabaseClient.from('orders').select('*').eq('status', 'Received');
    let expensesQuery = supabaseClient.from('expenses').select('*');

    if (startDate) {
        ordersQuery = ordersQuery.gte('created_at', startDate);
        expensesQuery = expensesQuery.gte('created_at', startDate);
    }

    // تنفيذ الاستعلامات
    const { data: orders } = await ordersQuery;
    const { data: expenses } = await expensesQuery;

    let totalRevenue = 0;
    let totalExpenses = 0;
    let webCount = 0;
    let terminalCount = 0;
    
    exportData = []; // تصفير داتا الإكسيل

    // حساب الإيرادات وتجهيز الإكسيل
    if (orders) {
        orders.forEach(o => {
            totalRevenue += Number(o.total_amount) || 0;
            if (o.order_source === 'Terminal') terminalCount++; else webCount++;
            
            exportData.push({
                'التاريخ': new Date(o.created_at).toLocaleDateString('ar-EG'),
                'النوع': 'إيراد (مبيعات)',
                'الوصف': `طلب رقم #${String(o.id).substring(0,6).toUpperCase()}`,
                'الإيراد (دخل)': o.total_amount,
                'المصروف (خرج)': 0
            });
        });
        document.getElementById('stat-orders').innerText = orders.length;
    }

    // حساب المصروفات وتجهيز الإكسيل
    if (expenses) {
        expenses.forEach(e => {
            totalExpenses += Number(e.amount) || 0;
            
            exportData.push({
                'التاريخ': new Date(e.created_at).toLocaleDateString('ar-EG'),
                'النوع': 'مصروف / فاتورة شراء',
                'الوصف': e.description,
                'الإيراد (دخل)': 0,
                'المصروف (خرج)': e.amount
            });
        });
    }

    const netProfit = totalRevenue - totalExpenses;

    // تحديث الأرقام في الواجهة
    document.getElementById('stat-revenue').innerText = totalRevenue.toLocaleString() + ' EGP';
    document.getElementById('stat-expenses').innerText = totalExpenses.toLocaleString() + ' EGP';
    document.getElementById('stat-profit').innerText = netProfit.toLocaleString() + ' EGP';

    // تغيير لون الربح لو بالسالب (خسارة)
    document.getElementById('stat-profit').style.color = netProfit >= 0 ? 'var(--accent-gold)' : 'var(--danger)';

    updateCharts(totalRevenue, totalExpenses, webCount, terminalCount);
}

// دالة تصدير شيت الـ Excel
window.exportToExcel = function() {
    if (exportData.length === 0) {
        Swal.fire('تنبيه', 'لا توجد بيانات مالية في هذه الفترة لاستخراجها.', 'info');
        return;
    }

    // إنشاء الشيت
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "التقرير المالي");
    
    // ضبط اتجاه الشيت من اليمين لليسار
    if(!worksheet['!views']) worksheet['!views'] = [];
    worksheet['!views'].push({ rightToLeft: true });

    // تحميل الملف
    XLSX.writeFile(workbook, `PinkyPromise_Financial_Report_${new Date().toLocaleDateString('ar-EG')}.xlsx`);
    
    Swal.fire('تم بنجاح!', 'تم تحميل التقرير المالي بصيغة Excel.', 'success');
}

// إضافة مصروف جديد
document.getElementById('add-expense-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('submit-exp-btn');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التسجيل...';
    btn.disabled = true;

    const desc = document.getElementById('exp-desc').value;
    const amount = document.getElementById('exp-amount').value;

    const { error } = await supabaseClient.from('expenses').insert([{ 
        description: desc, 
        amount: parseFloat(amount) 
    }]);

    if (error) {
        Swal.fire('خطأ!', 'لم يتم تسجيل المصروف.', 'error');
    } else {
        Swal.fire('تم التسجيل!', 'تم خصم المصروف من الخزنة بنجاح.', 'success');
        closeExpenseModal();
        document.getElementById('add-expense-form').reset();
        fetchFinancialData(); // تحديث الأرقام فوراً
    }
    
    btn.innerHTML = '<i class="fas fa-check"></i> خصم من الخزنة';
    btn.disabled = false;
});

// تحديث الرسوم البيانية
function updateCharts(revenue, expenses, webCount, terminalCount) {
    const ctxFin = document.getElementById('financeChart').getContext('2d');
    const ctxSrc = document.getElementById('sourceChart').getContext('2d');

    if(financeChartInstance) financeChartInstance.destroy();
    if(sourceChartInstance) sourceChartInstance.destroy();

    financeChartInstance = new Chart(ctxFin, {
        type: 'bar',
        data: {
            labels: ['الملخص المالي للفترة المحددة'],
            datasets: [
                { label: 'الإيرادات', data: [revenue], backgroundColor: '#2EA043', borderRadius: 5 },
                { label: 'المصروفات', data: [expenses], backgroundColor: '#F85149', borderRadius: 5 }
            ]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#fff', font:{family:'Cairo'} } } }, scales: { y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#8B949E' } }, x: { grid: { display: false }, ticks: { color: '#8B949E', font:{family:'Cairo'} } } } }
    });

    if(webCount === 0 && terminalCount === 0) { webCount = 1; terminalCount = 1; }
    sourceChartInstance = new Chart(ctxSrc, {
        type: 'doughnut',
        data: { labels: ['Web', 'Terminal'], datasets: [{ data: [webCount, terminalCount], backgroundColor: ['#AF8FE9', '#D4AF37'], borderWidth: 0, hoverOffset: 10 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '75%', plugins: { legend: { position: 'bottom', labels: { color: '#fff', font:{family:'Cairo'} } } } }
    });
}

window.openExpenseModal = function() { document.getElementById('expenseModal').style.display = 'flex'; }
window.closeExpenseModal = function() { document.getElementById('expenseModal').style.display = 'none'; }
window.logout = function() { localStorage.clear(); window.location.href = 'login.html'; }