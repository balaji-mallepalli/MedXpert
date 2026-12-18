// Navigation menu toggle for mobile
document.addEventListener('DOMContentLoaded', () => {
    // Add smooth scrolling to all links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            document.querySelector(this.getAttribute('href')).scrollIntoView({
                behavior: 'smooth'
            });
        });
    });

    // Handle button clicks
    const symptomButton = document.querySelector('.primary-btn');
    const chatButton = document.querySelector('.secondary-btn');
    const signInButton = document.querySelector('.sign-in-btn');

    symptomButton.addEventListener('click', () => {
        window.location.href = 'symptom-checker.html';
    });

    chatButton.addEventListener('click', () => {
        window.location.href = 'ai-chat.html';
    });

    signInButton.addEventListener('click', () => {
        window.location.href = 'patient-login.html';
    });

    // Add scroll animation for features
    const observerOptions = {
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    document.querySelectorAll('.feature-card').forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        card.style.transition = 'all 0.5s ease-out';
        observer.observe(card);
    });
});