// 1. الاتصال بقاعدة بيانات Glowy
const supabaseUrl = 'https://tjscjrcqgfmoknpwbpqy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRqc2NqcmNxZ2Ztb2tucHdicHF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzQ3ODQsImV4cCI6MjA5MDExMDc4NH0.a7Jz1ja0LxkSn33stddWcL30AD4Q3inFTbA7lukZBx8';
// غيرنا الاسم هنا لـ supabaseClient عشان نمنع أي تضارب
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorText = document.getElementById('error-text');
    errorText.style.display = 'none';

    // مسح أي مسافات زيادة ممكن تتكتب بالغلط
    const user = document.getElementById('username').value.trim(); 
    const pass = document.getElementById('password').value.trim();

    try {
        let { data, error } = await supabaseClient
            .from('employees')
            .select('*')
            .eq('username', user)
            .eq('password', pass)
            .single();

        if (error || !data) {
            // لو اليوزر مش موجود أو الباسوورد غلط
            errorText.style.display = 'block';
            console.log("Login Error:", error);
        } else {
            // لو كله تمام
            localStorage.setItem('empName', data.full_name);
            localStorage.setItem('empRole', data.role);
            window.location.href = 'dashboard.html'; // النقل لصفحة الإدارة
        }
    } catch (err) {
        alert('حدث خطأ في الاتصال بالإنترنت أو السيرفر: ' + err.message);
    }
});