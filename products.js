const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

let allProducts = [];

// إعداد الإشعار الجانبي (Toast) عشان ميقفلش الكيبورد
const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    background: '#1e1e2f',
    color: '#fff'
});

document.addEventListener('DOMContentLoaded', () => {
    fetchProducts();
});

async function fetchProducts() {
    const tbody = document.getElementById('products-table-body');
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 20px;">جاري تحميل بيانات المخزن...</td></tr>';
    
    let { data: products } = await supabaseClient.from('products').select('*').order('created_at', { ascending: false });
    
    if(products) {
        allProducts = products; 
        renderProducts(allProducts); 
    } else {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 20px;">حدث خطأ أو لا توجد منتجات.</td></tr>';
    }
}

function renderProducts(productsList) {
    const tbody = document.getElementById('products-table-body');
    tbody.innerHTML = ''; 

    if(productsList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 20px; color: var(--text-muted);">لا يوجد منتجات</td></tr>';
        return;
    }

    productsList.forEach(p => {
        const profit = p.price - (p.cost_price || 0);
        let stockStatus = `<span style="color: var(--success); font-weight: bold;"><i class="fas fa-check-circle"></i> ${p.stock_quantity || 0} قطعة</span>`;
        
        if (p.stock_quantity <= 0) {
            stockStatus = `<span style="color: var(--danger); font-weight: bold; animation: pulse 1.5s infinite;"><i class="fas fa-exclamation-triangle"></i> نفذت الكمية!</span>`;
        } else if (p.stock_quantity <= (p.min_stock_warning || 5)) {
            stockStatus = `<span style="color: #f39c12; font-weight: bold;"><i class="fas fa-exclamation-circle"></i> يوشك على النفاذ (${p.stock_quantity})</span>`;
        }

        const displayBrand = p.brand ? p.brand : 'بدون براند';
        const displaySection = p.section ? p.section : 'قسم عام';

        tbody.innerHTML += `
        <tr>
            <td><img src="${p.image_url}" style="width: 50px; height: 50px; border-radius: 8px;"></td>
            <td>
                <div style="font-weight: bold; color: white;">${p.name}</div>
                <div style="font-size: 0.8rem; color: var(--text-muted);">
                    <i class="fas fa-tag"></i> ${displayBrand} | <i class="fas fa-layer-group"></i> ${displaySection}
                </div>
            </td>
            <td style="color: var(--text-main); font-family: monospace;">${p.price} EGP</td>
            <td style="color: var(--text-muted); font-family: monospace;">${p.cost_price || 0} EGP</td>
            <td style="color: var(--accent-gold); font-weight: bold; font-family: monospace;">+ ${profit} EGP</td>
            <td>${stockStatus}</td>
            <td><button class="btn-glow" style="border-radius:6px; cursor:pointer; padding: 5px 10px; margin-left: 5px;" onclick="editProduct('${p.id}')"><i class="fas fa-edit"></i></button>
                <button class="btn-danger" style="border-radius:6px; cursor:pointer; padding: 5px 10px;" onclick="deleteProduct('${p.id}')"><i class="fas fa-trash"></i></button></td>
        </tr>`;
    });
}

document.getElementById('search-inventory').addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase().trim();
    const filteredProducts = allProducts.filter(p => {
        const matchName = p.name && p.name.toLowerCase().includes(searchTerm);
        const matchBrand = p.brand && p.brand.toLowerCase().includes(searchTerm);
        const matchSection = p.section && p.section.toLowerCase().includes(searchTerm);
        return matchName || matchBrand || matchSection;
    });
    renderProducts(filteredProducts);
});

// رفع منتج جديد
document.getElementById('add-product-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    Swal.fire({
        title: 'جاري الحفظ...',
        allowOutsideClick: false,
        background: '#1e1e2f', color: '#fff',
        didOpen: () => { Swal.showLoading(); }
    });

    try {
        const id = document.getElementById('p-id').value; // لو مليان يبقى تعديل
        const name = document.getElementById('p-name').value;
        const brand = document.getElementById('p-brand').value;
        const section = document.getElementById('p-section').value;
        const sectionEn = document.getElementById('p-section-en').value;
        const price = document.getElementById('p-price').value;
        const cost = document.getElementById('p-cost').value;
        const stock = document.getElementById('p-stock').value;
        const minStock = document.getElementById('p-min-stock').value;
        const desc = document.getElementById('p-desc').value;
        let category = document.getElementById('p-category').value;
        const oldPrice = document.getElementById('p-old-price').value;
        const isFeatured = document.getElementById('p-featured').checked;

        if (category === 'other') category = section;

        const imageFile = document.getElementById('p-image-file').files[0];

        // الداتا الأساسية اللي هنبعتها
       // الداتا الأساسية اللي هنبعتها (بما فيها أزرار الموقع)
let productData = { 
    name: name,
    name_ar: name, // بنحفظه في العمودين عشان ميحصلش إيرور في الموقع
    name_en: name, 
    brand: brand,
    section: section,
    section_en: sectionEn,
    price: parseFloat(price), 
    old_price: oldPrice ? parseFloat(oldPrice) : null, // السعر القديم
    is_featured: isFeatured, // هيظهر في الرئيسية ولا لأ
    cost_price: parseFloat(cost),
    stock_quantity: parseInt(stock),
    min_stock_warning: parseInt(minStock),
    category: category, 
    description: desc
};

        // لو رفع صورة جديدة، نرفعها ونجيب اللينك
        if (imageFile) {
            const fileName = `${Math.random()}.${imageFile.name.split('.').pop()}`; 
            await supabaseClient.storage.from('products_images').upload(fileName, imageFile);
            const { data: publicUrlData } = supabaseClient.storage.from('products_images').getPublicUrl(fileName);
            productData.image_url = publicUrlData.publicUrl;
        } else if (!id) {
            // لو بنضيف منتج جديد ومرفعش صورة (رغم إننا شيلنا required لازم نتأكد)
            Swal.fire('تنبيه', 'يجب إرفاق صورة للمنتج الجديد', 'warning');
            return;
        }

        // لو في ID يبقى Update، لو مفيش يبقى Insert
        if (id) {
            await supabaseClient.from('products').update(productData).eq('id', id);
            Toast.fire({ icon: 'success', title: 'تم تعديل المنتج بنجاح! ✏️' });
        } else {
            await supabaseClient.from('products').insert([productData]);
            Toast.fire({ icon: 'success', title: 'تم إضافة المنتج للمخزن بنجاح! 📦' });
        }

        closeModal(); 
        fetchProducts(); // بنجيب الداتا الجديدة ونعرضها

    } catch (error) {
        Swal.fire({ icon: 'error', title: 'حدث خطأ', text: error.message, background: '#1e1e2f', color: '#fff' });
    }
});

// مسح المنتج (مع SweetAlert بدل confirm العادي)
window.deleteProduct = async function(id) { 
    Swal.fire({
        title: 'متأكد من الحذف؟',
        text: "لن تتمكن من استرجاع هذا المنتج من المخزن!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'نعم، احذفه',
        cancelButtonText: 'إلغاء',
        background: '#1e1e2f', color: '#fff'
    }).then(async (result) => {
        if (result.isConfirmed) {
            await supabaseClient.from('products').delete().eq('id', id); 
            fetchProducts(); 
            Toast.fire({ icon: 'success', title: 'تم حذف المنتج.' });
        }
    });
}

// 1. دالة فتح شاشة الإضافة (بشكلها العادي)
window.openAddModal = function() { 
    document.getElementById('add-product-form').reset();
    document.getElementById('p-id').value = ''; 
    document.getElementById('p-old-price').value = '';
    document.getElementById('p-featured').checked = false;
    document.getElementById('p-section-en').value = '';
    // نرجع الشكل الأساسي للإضافة
    const modalTitle = document.querySelector('#addProductModal h2');
    modalTitle.innerHTML = '<i class="fas fa-box-open"></i> تسجيل بيانات منتج جديد';
    modalTitle.style.color = 'var(--primary-glow)'; // اللون الأساسي بتاعك
    
    const submitBtn = document.getElementById('submit-btn');
    submitBtn.innerHTML = '<i class="fas fa-cloud-upload-alt"></i> إضافة المنتج للمخزن';
    submitBtn.style.background = ''; // يرجع للون الـ CSS الأصلي
    submitBtn.style.boxShadow = '';
    
    document.getElementById('image-hint').style.display = 'none';
    document.getElementById('addProductModal').style.display = 'flex'; 
    // إخفاء صورة المعاينة في وضع الإضافة
    document.getElementById('current-image-preview').style.display = 'none';
    document.getElementById('p-current-img').src = '';
}

// 2. دالة فتح شاشة التعديل (بشكل مميز والداتا مليانة)
window.editProduct = function(id) {
    // نجيب بيانات المنتج
    const product = allProducts.find(p => p.id === id);
    if (!product) return;

    // نملا الفورم بالبيانات
    document.getElementById('p-id').value = product.id;
    document.getElementById('p-name').value = product.name;
    document.getElementById('p-category').value = product.category;
    document.getElementById('p-brand').value = product.brand;
    document.getElementById('p-section').value = product.section;
    document.getElementById('p-section-en').value = product.section_en || '';
    document.getElementById('p-price').value = product.price;
    document.getElementById('p-old-price').value = product.old_price || '';
    document.getElementById('p-featured').checked = product.is_featured || false;
    document.getElementById('p-cost').value = product.cost_price || '';
    document.getElementById('p-stock').value = product.stock_quantity;
    document.getElementById('p-min-stock').value = product.min_stock_warning || 5;
    document.getElementById('p-desc').value = product.description || '';

    // نغير الاستايل عشان يبان إنه وضع "تعديل"
    const modalTitle = document.querySelector('#addProductModal h2');
    modalTitle.innerHTML = '<i class="fas fa-edit"></i> تعديل بيانات المنتج';
    modalTitle.style.color = '#f39c12'; // لون برتقالي/دهبي مميز
    
    const submitBtn = document.getElementById('submit-btn');
    submitBtn.innerHTML = '<i class="fas fa-save"></i> حفظ التعديلات';
    submitBtn.style.background = 'linear-gradient(45deg, #d35400, #f39c12)'; // خلفية مختلفة للزرار
    submitBtn.style.boxShadow = '0 0 15px rgba(243, 156, 18, 0.4)';
    
    document.getElementById('image-hint').style.display = 'block';
    document.getElementById('current-image-preview').style.display = 'flex';
    document.getElementById('p-current-img').src = product.image_url;

    // نفتح المودال من غير ما نعمل reset
    document.getElementById('addProductModal').style.display = 'flex';
}

// 3. دالة القفل زي ما هي مفيهاش تغيير
window.closeModal = function() { 
    document.getElementById('addProductModal').style.display = 'none'; 
}
window.closeModal = function() { document.getElementById('addProductModal').style.display = 'none'; }
window.logout = function() { localStorage.clear(); window.location.href = 'login.html'; }