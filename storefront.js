const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

// FIX: DOMContentLoaded واحدة بس تشغل كل الدوال
document.addEventListener('DOMContentLoaded', () => {
    fetchBanners();
    fetchConcerns();
    fetchSections();
    fetchSkinProblems();
    fetchPromos();
    loadAdminSettings();

    const blocksList = document.getElementById('blocks-list');
    if (blocksList) {
        new Sortable(blocksList, {
            animation: 150,
            handle: '.drag-handle',
            ghostClass: 'sortable-ghost',
        });
        loadCurrentLayout();
    }
});

// ==========================================
// البنرات (Banners)
// ==========================================
async function fetchBanners() {
    const tbody = document.getElementById('banners-table-body');
    if (!tbody) return;
    let { data: banners } = await supabaseClient.from('banners').select('*').order('created_at', { ascending: false });
    tbody.innerHTML = '';
    if (banners && banners.length > 0) {
        banners.forEach(b => {
            tbody.innerHTML += `
            <tr>
                <td><img src="${b.image_url}" style="width:120px; height:50px; object-fit:cover; border-radius:6px;"></td>
                <td style="direction:ltr;">${b.link_url || 'لا يوجد رابط'}</td>
                <td><button class="btn-danger" onclick="deleteItem('banners', '${b.id}')"><i class="fas fa-trash"></i></button></td>
            </tr>`;
        });
    } else {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">لا توجد بنرات مرفوعة</td></tr>';
    }
}

document.getElementById('add-banner-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-banner');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الرفع...'; btn.disabled = true;
    try {
        const linkUrl = document.getElementById('b-link').value;
        const file = document.getElementById('b-image').files[0];
        const fileName = `banner_${Date.now()}.${file.name.split('.').pop()}`;
        await supabaseClient.storage.from('storefront_images').upload(fileName, file);
        const { data: publicUrlData } = supabaseClient.storage.from('storefront_images').getPublicUrl(fileName);
        await supabaseClient.from('banners').insert([{ image_url: publicUrlData.publicUrl, link_url: linkUrl }]);
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'تم رفع البانر!', showConfirmButton: false, timer: 2000 });
        closeBannerModal(); document.getElementById('add-banner-form').reset(); fetchBanners();
    } catch (err) { Swal.fire('خطأ', 'فشل رفع البانر', 'error'); }
    btn.innerHTML = 'حفظ البانر'; btn.disabled = false;
});

// ==========================================
// مشاكل البشرة (Skin Concerns)
// ==========================================
async function fetchConcerns() {
    const tbody = document.getElementById('concerns-table-body');
    if (!tbody) return;
    let { data: concerns } = await supabaseClient.from('skin_concerns').select('*').order('created_at', { ascending: false });
    tbody.innerHTML = '';
    if (concerns && concerns.length > 0) {
        concerns.forEach(c => {
            tbody.innerHTML += `
            <tr>
                <td><img src="${c.image_url}" style="width:50px; height:50px; object-fit:cover; border-radius:6px;"></td>
                <td>${c.title_ar}</td>
                <td>${c.title_en}</td>
                <td style="color:var(--accent-gold);">${c.filter_key}</td>
                <td><button class="btn-danger" onclick="deleteItem('skin_concerns', '${c.id}')"><i class="fas fa-trash"></i></button></td>
            </tr>`;
        });
    } else {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">لا توجد أقسام مضافة</td></tr>';
    }
}

document.getElementById('add-concern-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-concern');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الرفع...'; btn.disabled = true;
    try {
        const titleAr  = document.getElementById('c-title-ar').value;
        const titleEn  = document.getElementById('c-title-en').value;
        const filterKey = document.getElementById('c-filter').value;
        const file = document.getElementById('c-image').files[0];
        const fileName = `concern_${Date.now()}.${file.name.split('.').pop()}`;
        await supabaseClient.storage.from('storefront_images').upload(fileName, file);
        const { data: publicUrlData } = supabaseClient.storage.from('storefront_images').getPublicUrl(fileName);
        await supabaseClient.from('skin_concerns').insert([{ title_ar: titleAr, title_en: titleEn, filter_key: filterKey, image_url: publicUrlData.publicUrl }]);
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'تم رفع القسم!', showConfirmButton: false, timer: 2000 });
        closeConcernModal(); document.getElementById('add-concern-form').reset(); fetchConcerns();
    } catch (err) { Swal.fire('خطأ', 'فشل رفع القسم', 'error'); }
    btn.innerHTML = 'حفظ القسم'; btn.disabled = false;
});

// ==========================================
// الأقسام (Sections Manager)
// ==========================================
async function fetchSections() {
    const tbody = document.getElementById('sections-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">جاري التحميل...</td></tr>';
    let { data: sections, error } = await supabaseClient.from('sections').select('*').order('sort_order', { ascending: true });
    tbody.innerHTML = '';
    if (error) { tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:red;">خطأ في تحميل الأقسام</td></tr>'; return; }
    if (sections && sections.length > 0) {
        sections.forEach(s => {
            const statusBadge = s.is_active
                ? '<span style="color:var(--success);"><i class="fas fa-eye"></i> مفعل</span>'
                : '<span style="color:var(--text-muted);"><i class="fas fa-eye-slash"></i> مخفي</span>';
            tbody.innerHTML += `
            <tr>
                <td style="font-weight:bold;">${s.name_ar}</td>
                <td style="font-family:monospace;">${s.name_en}</td>
                <td>${statusBadge}</td>
                <td>
                    <button class="btn-glow" style="padding:5px 10px; margin-left:5px; border-radius:6px;" onclick="editSection(${s.id}, '${s.name_ar}', '${s.name_en}', ${s.is_active})"><i class="fas fa-edit"></i></button>
                    <button class="btn-danger" style="padding:5px 10px; border-radius:6px;" onclick="deleteItem('sections', ${s.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>`;
        });
    } else {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">لا توجد أقسام حالياً</td></tr>';
    }
}

window.editSection = function(id, nameAr, nameEn, isActive) {
    document.getElementById('s-id').value = id;
    document.getElementById('s-name-ar').value = nameAr;
    document.getElementById('s-name-en').value = nameEn;
    document.getElementById('s-active').checked = isActive;
    document.querySelector('#addSectionModal h2').innerHTML = '<i class="fas fa-edit"></i> تعديل القسم';
    openSectionModal();
}

document.getElementById('add-section-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-section');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...'; btn.disabled = true;
    try {
        const id = document.getElementById('s-id').value;
        const sectionData = {
            name_ar: document.getElementById('s-name-ar').value,
            name_en: document.getElementById('s-name-en').value,
            is_active: document.getElementById('s-active').checked
        };
        if (id) {
            await supabaseClient.from('sections').update(sectionData).eq('id', id);
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'تم التعديل', showConfirmButton: false, timer: 2000 });
        } else {
            await supabaseClient.from('sections').insert([sectionData]);
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'تمت الإضافة', showConfirmButton: false, timer: 2000 });
        }
        closeSectionModal(); fetchSections();
    } catch (err) { Swal.fire('خطأ', 'فشل حفظ القسم', 'error'); }
    btn.innerHTML = '<i class="fas fa-save"></i> حفظ القسم'; btn.disabled = false;
});

// ==========================================
// الحذف العام (SweetAlert)
// ==========================================
window.deleteItem = async function(table, id) {
    Swal.fire({
        title: 'متأكد من الحذف؟', text: 'لن تتمكن من التراجع!', icon: 'warning',
        showCancelButton: true, confirmButtonColor: '#d33', cancelButtonColor: '#3085d6',
        confirmButtonText: 'نعم، احذفه', cancelButtonText: 'إلغاء',
        background: '#1e1e2f', color: '#fff'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const { error } = await supabaseClient.from(table).delete().eq('id', id);
                if (error) throw error;
                if (table === 'banners')       fetchBanners();
                else if (table === 'skin_concerns') fetchConcerns();
                else if (table === 'sections') fetchSections();
                Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'تم الحذف', showConfirmButton: false, timer: 2000, background: '#1e1e2f', color: '#fff' });
            } catch (error) {
                Swal.fire('لم يتم الحذف!', 'راجع الصلاحيات في Supabase.', 'error');
            }
        }
    });
}

// ==========================================
// Block Builder (SortableJS)
// ==========================================
async function loadCurrentLayout() {
    const { data } = await supabaseClient.from('site_layout').select('blocks_order').eq('id', 1).single();
    if (data && data.blocks_order) {
        const list = document.getElementById('blocks-list');
        const items = Array.from(list.children);
        data.blocks_order.forEach(blockId => {
            const item = items.find(el => el.getAttribute('data-id') === blockId);
            if (item) list.appendChild(item);
        });
    }
}

// FIX: saveLayout كانت فيها { مفتوحة من غير إغلاق — اتصلحت
window.saveLayout = async function() {
    const btn = document.querySelector('button[onclick="saveLayout()"]');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ والنشر...'; btn.disabled = true;
    try {
        const list = document.getElementById('blocks-list');
        const newOrder = Array.from(list.children).map(li => li.getAttribute('data-id'));
        const { error } = await supabaseClient.from('site_layout').update({ blocks_order: newOrder }).eq('id', 1);
        if (error) throw error;
        Swal.fire('عاش! 🚀', 'تم تحديث ترتيب الموقع بنجاح', 'success');
        const iframe = document.getElementById('preview-frame');
        if (iframe) iframe.src = iframe.src;
    } catch (error) {
        Swal.fire('خطأ', 'حصلت مشكلة في الحفظ', 'error');
    }
    btn.innerHTML = '<i class="fas fa-save"></i> حفظ الترتيب ونشر'; btn.disabled = false;
}

// ==========================================
// Promo Bar
// ==========================================
document.getElementById('btn-update-promo').addEventListener('click', async () => {
    const btn = document.getElementById('btn-update-promo');
    const newText = document.getElementById('admin-promo-input').value;
    if (!newText) return Swal.fire('تنبيه', 'اكتب نص الإعلان أولاً', 'warning');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التحديث...'; btn.disabled = true;
    const { error } = await supabaseClient.from('site_settings').update({ value: newText }).eq('key', 'promo_text');
    if (error) { Swal.fire('خطأ', 'حصلت مشكلة في التحديث', 'error'); }
    else { Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'تم تحديث الإعلان!', showConfirmButton: false, timer: 3000 }); }
    btn.innerHTML = '<i class="fas fa-save"></i> تحديث الموقع الآن'; btn.disabled = false;
});

async function fetchPromos() {
    const list = document.getElementById('promo-list');
    if (!list) return;
    const { data } = await supabaseClient.from('site_promos').select('*');
    if (!data) return;
    list.innerHTML = data.map(p => `
        <li style="display:flex; justify-content:space-between; padding:10px; border-bottom:1px solid #333;">
            <span>${p.text_en}</span>
            <button onclick="deletePromo(${p.id})" style="color:red; background:none; border:none; cursor:pointer;"><i class="fas fa-trash"></i></button>
        </li>`).join('');
}

window.addPromo = async function() {
    const text = document.getElementById('new-promo-en').value.trim();
    if (!text) return;
    await supabaseClient.from('site_promos').insert([{ text_en: text }]);
    document.getElementById('new-promo-en').value = '';
    fetchPromos();
}

window.deletePromo = async function(id) {
    await supabaseClient.from('site_promos').delete().eq('id', id);
    fetchPromos();
}

// ==========================================
// Site Settings (Logo, Phone, Social, Footer)
// FIX: دالة واحدة بس بدل نسختين
// ==========================================
async function loadAdminSettings() {
    const { data } = await supabaseClient.from('site_settings').select('*');
    if (data) {
        data.forEach(setting => {
            const input = document.getElementById(`set-${setting.key}`);
            if (input) input.value = setting.value;
        });
    }
}

window.saveMultipleSettings = async function() {
    const keysToSave = ['logo_url', 'contact_phone', 'contact_email', 'whatsapp_number', 'facebook_link', 'instagram_link', 'tiktok_link', 'footer_text'];
    const updates = keysToSave
        .map(key => ({ key, value: document.getElementById(`set-${key}`)?.value || '' }))
        .filter(u => u.value !== '');

    const { error } = await supabaseClient.from('site_settings').upsert(updates);
    if (!error) {
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'تم تحديث الموقع بنجاح! ✨', showConfirmButton: false, timer: 2000 });
    } else {
        Swal.fire('خطأ', 'حصلت مشكلة أثناء الحفظ', 'error');
    }
}

// ==========================================
// Skin Problems Section
// ==========================================
async function fetchSkinProblems() {
    const container = document.getElementById('sections-container');
    if (!container) return;
    const { data } = await supabaseClient.from('site_sections').select('*').eq('section_name', 'skin_problems');
    if (!data) return;
    container.innerHTML = data.map(item => `
        <div style="background:#1e1e2f; padding:10px; border-radius:8px; border:1px solid #333; position:relative;">
            <img src="${item.image_url}" style="width:100%; height:120px; object-fit:cover; border-radius:6px;">
            <p style="margin:10px 0 5px;"><strong>${item.label_en}</strong></p>
            <p style="font-size:11px; color:#aaa; word-break:break-all; margin-bottom:10px;">🔗 ${item.target_link}</p>
            <button onclick="deleteSectionItem(${item.id})" class="btn-glow" style="background:#ff4444; width:100%; padding:5px;">
                <i class="fas fa-trash"></i> Delete
            </button>
        </div>`).join('');
}

window.addNewSectionItem = async function() {
    const imgUrl      = document.getElementById('img-url').value;
    const targetLink  = document.getElementById('img-target').value;
    const label       = document.getElementById('img-label').value;
    if (!imgUrl || !targetLink || !label) return Swal.fire('تنبيه', 'Please fill all fields first!', 'warning');
    const { error } = await supabaseClient.from('site_sections').insert([{ section_name: 'skin_problems', image_url: imgUrl, target_link: targetLink, label_en: label }]);
    if (!error) {
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Added to website!', showConfirmButton: false, timer: 2000 });
        document.getElementById('img-url').value = '';
        document.getElementById('img-target').value = '';
        document.getElementById('img-label').value = '';
        fetchSkinProblems();
    }
}

window.deleteSectionItem = async function(id) {
    await supabaseClient.from('site_sections').delete().eq('id', id);
    fetchSkinProblems();
}

// ==========================================
// Modal Controls
// ==========================================
window.openBannerModal   = () => document.getElementById('addBannerModal').style.display  = 'flex';
window.closeBannerModal  = () => document.getElementById('addBannerModal').style.display  = 'none';
window.openConcernModal  = () => document.getElementById('addConcernModal').style.display = 'flex';
window.closeConcernModal = () => document.getElementById('addConcernModal').style.display = 'none';

window.openSectionModal = () => {
    if (!document.getElementById('s-id').value) {
        document.getElementById('add-section-form').reset();
        document.getElementById('s-active').checked = true;
        document.querySelector('#addSectionModal h2').innerHTML = '<i class="fas fa-folder-plus"></i> إضافة قسم جديد للموقع';
    }
    document.getElementById('addSectionModal').style.display = 'flex';
}
window.closeSectionModal = () => {
    document.getElementById('addSectionModal').style.display = 'none';
    document.getElementById('s-id').value = '';
}

window.logout = () => { localStorage.clear(); window.location.href = 'login.html'; }
