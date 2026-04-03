const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

document.addEventListener('DOMContentLoaded', fetchEmployees);

async function fetchEmployees() {
    const tbody = document.getElementById('employees-table-body');
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">جاري جلب قائمة الفريق...</td></tr>';
    
    let { data: employees } = await supabaseClient.from('employees').select('*').order('created_at', { ascending: false });
    
    tbody.innerHTML = '';
    if(employees) {
        employees.forEach(emp => {
            const date = new Date(emp.created_at).toLocaleDateString('ar-EG');
            const roleBadge = emp.role === 'admin' ? 
                '<span class="status-badge" style="background:rgba(212,175,55,0.1); color:var(--accent-gold);">CEO / Admin</span>' : 
                '<span class="status-badge" style="background:rgba(175,143,233,0.1); color:var(--primary-glow);">Staff Member</span>';

            tbody.innerHTML += `
            <tr>
                <td style="font-weight:bold;">${emp.full_name}</td>
                <td style="font-family:monospace;">@${emp.username}</td>
                <td>${roleBadge}</td>
                <td style="color:var(--text-muted);">${date}</td>
                <td>
                    <button class="btn-danger" style="padding:5px 10px;" onclick="deleteEmployee('${emp.id}')"><i class="fas fa-user-minus"></i></button>
                </td>
            </tr>`;
        });
    }
}

document.getElementById('add-employee-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('submit-btn');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التفعيل...';
    btn.disabled = true;

    const full_name = document.getElementById('emp-fullname').value;
    const username = document.getElementById('emp-username').value;
    const password = document.getElementById('emp-password').value;
    const role = document.getElementById('emp-role').value;

    const { error } = await supabaseClient.from('employees').insert([{ full_name, username, password, role }]);

    if(error) {
        alert('حدث خطأ: ربما اسم المستخدم موجود مسبقاً');
    } else {
        ('تم إضافة الموظف بنجاح! يمكنه الآن تسalertجيل الدخول.');
        closeModal();
        document.getElementById('add-employee-form').reset();
        fetchEmployees();
    }
    btn.innerHTML = 'تفعيل الحساب فوراً'; btn.disabled = false;
});

window.deleteEmployee = async function(id) {
    if(confirm('هل تريد حقاً سحب صلاحيات هذا الموظف وحذفه؟')) {
        await supabaseClient.from('employees').delete().eq('id', id);
        fetchEmployees();
    }
}

window.openModal = () => document.getElementById('addEmployeeModal').style.display = 'flex';
window.closeModal = () => document.getElementById('addEmployeeModal').style.display = 'none';
window.logout = () => { localStorage.clear(); window.location.href = 'login.html'; }