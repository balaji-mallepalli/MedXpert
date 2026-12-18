document.addEventListener("DOMContentLoaded", () => {
    console.log("DOM Content Loaded");
    
    // Load doctors list for booking form
    loadDoctors();
    
    // Load appointments
    loadAppointments();
    
    // Initialize modal
    const modal = document.getElementById("bookingModal");
    console.log("Modal element:", modal);
    if (modal) {
        modal.style.display = "none";
    } else {
        console.error("Modal element not found in DOM");
    }
    
    // Close modal when clicking outside
    window.addEventListener("click", (e) => {
        console.log("Window click event:", e.target);
        if (e.target === modal) {
            closeBookingModal();
        }
    });

    // Add click event listener to the book button
    const bookButton = document.querySelector('.primary-btn');
    console.log("Book button element:", bookButton);
    if (bookButton) {
        bookButton.addEventListener('click', (e) => {
            console.log("Book button clicked");
            e.preventDefault();
            openBookingModal();
        });
    } else {
        console.error("Book button not found in DOM");
    }
});

// Load appointments with loading and error states
function loadAppointments() {
    const upcoming = document.getElementById("upcomingAppointmentsList");
    const past = document.getElementById("pastAppointmentsList");
    
    if (!upcoming || !past) {
        console.error("Appointments list elements not found");
        return;
    }
    
    // Show loading state
    upcoming.innerHTML = "<div class='loading'><i class='fas fa-spinner fa-spin'></i> Loading upcoming appointments...</div>";
    past.innerHTML = "<div class='loading'><i class='fas fa-spinner fa-spin'></i> Loading past appointments...</div>";
    
    fetch("process/getAppointments.php")
        .then(res => res.json())
        .then(data => {
            if (!data.success) {
                throw new Error(data.error || "Failed to load appointments");
            }
            
            // Clear loading states
            upcoming.innerHTML = "";
            past.innerHTML = "";
            
            if (data.data.length === 0) {
                upcoming.innerHTML = "<div class='no-appointments'>No upcoming appointments</div>";
                past.innerHTML = "<div class='no-appointments'>No past appointments</div>";
                return;
            }
            
            let hasUpcoming = false;
            let hasPast = false;
            
            data.data.forEach(appointment => {
                const card = createAppointmentCard(appointment);
                
                // Move to past appointments if completed or cancelled
                if (appointment.status === 'completed' || appointment.status === 'cancelled') {
                    past.appendChild(card);
                    hasPast = true;
                } else {
                    upcoming.appendChild(card);
                    hasUpcoming = true;
                }
            });
            
            // Show messages if no appointments in either section
            if (!hasUpcoming) {
                upcoming.innerHTML = "<div class='no-appointments'>No upcoming appointments</div>";
            }
            if (!hasPast) {
                past.innerHTML = "<div class='no-appointments'>No past appointments</div>";
            }
        })
        .catch(error => {
            console.error('Error:', error);
            upcoming.innerHTML = "<div class='error'>Error loading appointments: " + error.message + "</div>";
            past.innerHTML = "<div class='error'>Error loading appointments: " + error.message + "</div>";
        });
}

// Create appointment card
function createAppointmentCard(appointment) {
    const card = document.createElement('div');
    card.className = 'appointment-card';
    
    const statusClass = appointment.status.toLowerCase().replace(' ', '-');
    const statusText = appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1);
    
    // Determine status color
    let statusColor = '';
    switch(appointment.status.toLowerCase()) {
        case 'scheduled':
            statusColor = 'var(--primary-color)';
            break;
        case 'in_progress':
            statusColor = 'var(--warning-color)';
            break;
        case 'completed':
            statusColor = 'var(--success-color)';
            break;
        case 'cancelled':
            statusColor = 'var(--error-color)';
            break;
    }
    
    card.innerHTML = `
        <div class="appointment-header">
            <div class="appointment-type">Appointment</div>
            <div class="appointment-status ${statusClass}" style="color: ${statusColor}">${statusText}</div>
        </div>
        <div class="appointment-details">
            <div class="doctor-info">
                <h3>${appointment.doctor_name}</h3>
                <span>${appointment.specialization}</span>
            </div>
            <div class="appointment-time">
                <div class="date">${appointment.appointment_date}</div>
                <div class="time">${appointment.appointment_time}</div>
            </div>
        </div>
        <div class="appointment-actions">
            ${appointment.status === 'scheduled' ? `
                <button class="cancel-btn" onclick="cancelAppointment(${appointment.id})">Cancel</button>` : ''}
        </div>
    `;
    
    return card;
}

// Load doctors list for booking form
function loadDoctors() {
    const select = document.getElementById("doctorSelect");
    if (!select) {
        console.error("Doctor select element not found");
        return;
    }

    select.innerHTML = '<option value="">Loading doctors...</option>';
    
    fetch("process/getDoctors.php")
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.json();
        })
        .then(data => {
            if (!data.success) {
                throw new Error(data.error || "Failed to load doctors");
            }
            
            select.innerHTML = '<option value="">Select a doctor</option>';
            
            if (data.data && data.data.length > 0) {
                data.data.forEach(doctor => {
                    const option = document.createElement("option");
                    option.value = doctor.id;
                    option.textContent = `Dr. ${doctor.full_name} - ${doctor.specialization} (${doctor.experience_years} years experience)`;
                    select.appendChild(option);
                });
            } else {
                select.innerHTML = '<option value="">No doctors found</option>';
            }
        })
        .catch(error => {
            console.error('Error loading doctors:', error);
            select.innerHTML = '<option value="">Error loading doctors</option>';
            showError("Unable to load doctors list. Please try again later.");
        });
}

function openBookingModal() {
    console.log("Opening booking modal");
    const modal = document.getElementById("bookingModal");
    console.log("Modal element in openBookingModal:", modal);
    
    if (modal) {
        console.log("Setting modal display to block");
        modal.style.display = "block";
        modal.style.visibility = "visible";
        modal.style.opacity = "1";
        modal.classList.add("show");
        
        // Reset form
        const form = document.getElementById("bookForm");
        console.log("Form element:", form);
        if (form) {
            form.reset();
        }
        
        // Set minimum date to today
        const dateInput = document.getElementById("appointmentDate");
        console.log("Date input element:", dateInput);
        if (dateInput) {
            const today = new Date();
            const year = today.getFullYear();
            const month = String(today.getMonth() + 1).padStart(2, '0');
            const day = String(today.getDate()).padStart(2, '0');
            dateInput.min = `${year}-${month}-${day}`;
        }
        
        // Load doctors if not already loaded
        loadDoctors();
    } else {
        console.error("Booking modal not found");
    }
}

function closeBookingModal() {
    const modal = document.getElementById("bookingModal");
    if (modal) {
        modal.style.display = "none";
        modal.style.visibility = "hidden";
        modal.style.opacity = "0";
        modal.classList.remove("show");
    }
}

// Show error toast
function showError(message) {
    const toast = document.getElementById("errorToast");
    const errorMessage = document.getElementById("errorMessage");
    
    if (toast && errorMessage) {
        errorMessage.textContent = message;
        toast.classList.add("show");
        
        setTimeout(() => {
            toast.classList.remove("show");
        }, 5000);
    }
}

// Handle appointment booking
document.getElementById("bookForm").addEventListener("submit", function(e) {
    e.preventDefault();
    console.log("Form submission started");
    
    const bookButton = document.getElementById("bookButton");
    const buttonText = bookButton.querySelector(".button-text");
    const loadingSpinner = bookButton.querySelector(".loading-spinner");
    
    // Show loading state
    buttonText.style.display = "none";
    loadingSpinner.style.display = "inline-block";
    bookButton.disabled = true;
    
    const formData = new FormData(this);
    console.log("Form data:", Object.fromEntries(formData));
    
    fetch("process/bookAppointment.php", {
        method: "POST",
        body: formData
    })
    .then(response => {
        console.log("Response status:", response.status);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        console.log("Response data:", data);
        if (data.success) {
            // Close the modal
            closeBookingModal();
            
            // Show success message
            showSuccess("Appointment booked successfully!");
            
            // Wait a short moment before reloading appointments
            setTimeout(() => {
                // Clear existing appointments
                const upcoming = document.getElementById("upcomingAppointmentsList");
                const past = document.getElementById("pastAppointmentsList");
                upcoming.innerHTML = "<div class='loading'><i class='fas fa-spinner fa-spin'></i> Loading appointments...</div>";
                past.innerHTML = "<div class='loading'><i class='fas fa-spinner fa-spin'></i> Loading appointments...</div>";
                
                // Reload appointments
                loadAppointments();
            }, 500);
        } else {
            throw new Error(data.error || "Failed to book appointment");
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showError(error.message);
    })
    .finally(() => {
        // Reset button state
        buttonText.style.display = "inline-block";
        loadingSpinner.style.display = "none";
        bookButton.disabled = false;
    });
});

// Show success toast
function showSuccess(message) {
    const toast = document.createElement("div");
    toast.className = "toast success";
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas fa-check-circle"></i>
            <span>${message}</span>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // Add show class after a small delay to trigger animation
    setTimeout(() => {
        toast.classList.add("show");
    }, 100);
    
    // Remove toast after 5 seconds
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => {
            document.body.removeChild(toast);
        }, 300);
    }, 5000);
}

// Handle appointment cancellation
function cancelAppointment(appointmentId) {
    if (confirm("Are you sure you want to cancel this appointment?")) {
        const formData = new FormData();
        formData.append('appointment_id', appointmentId);
        formData.append('status', 'cancelled');
        formData.append('reason', 'Cancelled by patient');

        fetch("process/updateAppointmentStatus.php", {
            method: "POST",
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                loadAppointments(); // Reload appointments list
                showSuccess("Appointment cancelled successfully");
            } else {
                throw new Error(data.error || "Failed to cancel appointment");
            }
        })
        .catch(error => {
            console.error('Error:', error);
            showError(error.message);
        });
    }
}

// Handle viewing appointment summary
function viewAppointmentSummary(appointmentId) {
    // Implementation for viewing summary
    console.log("Viewing summary for appointment:", appointmentId);
}

// Update appointment status in database
function updateAppointmentStatus(appointmentId, status) {
    const formData = new FormData();
    formData.append('appointment_id', appointmentId);
    formData.append('status', status);
    
    fetch("process/updateAppointmentStatus.php", {
        method: "POST",
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (!data.success) {
            throw new Error(data.error || "Failed to update appointment status");
        }
        loadAppointments(); // Reload appointments after status update
    })
    .catch(error => {
        console.error('Error:', error);
        showError(error.message);
    });
}

// Check and update appointment statuses periodically
setInterval(() => {
    loadAppointments();
}, 60000); // Check every minute
