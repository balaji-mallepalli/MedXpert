document.addEventListener('DOMContentLoaded', () => {
    const patientSignupForm = document.querySelector('.signup-form');
    const doctorSignupForm = document.querySelector('.signup-form');

    if (patientSignupForm) {
        patientSignupForm.onsubmit = (e) => {
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirm_password').value;

            if (password !== confirmPassword) {
                e.preventDefault();
                alert('Passwords do not match');
                return false;
            }
            return true;
        };
    }

    if (doctorSignupForm) {
        doctorSignupForm.onsubmit = (e) => {
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirm_password').value;

            if (password !== confirmPassword) {
                e.preventDefault();
                alert('Passwords do not match');
                return false;
            }
            return true;
        };
    }
});