document.addEventListener('DOMContentLoaded', () => {
    // Get the current page path
    const currentPath = window.location.pathname;
    
    // Select the appropriate form based on the current page
    const loginForm = document.querySelector('.login-form');
    
    if (loginForm) {
        // Check if this is a patient or doctor login page
        const isPatientLogin = currentPath.includes('patient-login');
        const isDoctorLogin = currentPath.includes('doctor-login');
        
        if (isPatientLogin || isDoctorLogin) {
            loginForm.onsubmit = (e) => {
                const email = document.getElementById('email').value;
                const password = document.getElementById('password').value;

                if (!email || !password) {
                    e.preventDefault();
                    alert('Please fill in all fields');
                    return false;
                }
                return true;
            };
        }
    }
});