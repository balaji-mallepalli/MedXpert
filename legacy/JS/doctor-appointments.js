document.addEventListener("DOMContentLoaded", () => {
    console.log("DOM Content Loaded");
    
    // Load both upcoming and past appointments
    loadAppointments();
});

// Load appointments with loading and error states
function loadAppointments() {
    const upcomingList = document.querySelector(".upcoming-appointments .appointments-list");
    const pastList = document.querySelector(".past-appointments .appointments-list");
    
    if (!upcomingList || !pastList) {
        console.error("Appointments list elements not found");
        return;
    }
    
    // Show loading state
    upcomingList.innerHTML = "<div class='loading'><i class='fas fa-spinner fa-spin'></i> Loading upcoming appointments...</div>";
    pastList.innerHTML = "<div class='loading'><i class='fas fa-spinner fa-spin'></i> Loading past appointments...</div>";
    
    fetch("process/getDoctorAppointments.php")
        .then(res => res.json())
        .then(data => {
            if (!data.success) {
                throw new Error(data.error || "Failed to load appointments");
            }
            
            // Clear loading states
            upcomingList.innerHTML = "";
            pastList.innerHTML = "";
            
            if (data.data.length === 0) {
                upcomingList.innerHTML = "<div class='no-appointments'>No upcoming appointments</div>";
                pastList.innerHTML = "<div class='no-appointments'>No past appointments</div>";
                return;
            }
            
            let hasUpcoming = false;
            let hasPast = false;
            
            data.data.forEach(appointment => {
                const card = createAppointmentCard(appointment);
                
                // Move to past appointments if completed or cancelled
                if (appointment.status === 'completed' || appointment.status === 'cancelled') {
                    pastList.appendChild(card);
                    hasPast = true;
                } else {
                    upcomingList.appendChild(card);
                    hasUpcoming = true;
                }
            });
            
            // Show messages if no appointments in either section
            if (!hasUpcoming) {
                upcomingList.innerHTML = "<div class='no-appointments'>No upcoming appointments</div>";
            }
            if (!hasPast) {
                pastList.innerHTML = "<div class='no-appointments'>No past appointments</div>";
            }
        })
        .catch(error => {
            console.error('Error:', error);
            upcomingList.innerHTML = "<div class='error'>Error loading appointments: " + error.message + "</div>";
            pastList.innerHTML = "<div class='error'>Error loading appointments: " + error.message + "</div>";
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
            <div class="patient-info">
                <h3>${appointment.patient_name}</h3>
                <span>${appointment.patient_email}</span>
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

// Start appointment session
function startSession(appointmentId) {
    // Implementation for starting session
    console.log("Starting session for appointment:", appointmentId);
}

// Reschedule appointment
function rescheduleAppointment(appointmentId) {
    // Implementation for rescheduling
    console.log("Rescheduling appointment:", appointmentId);
}

// Cancel appointment
function cancelAppointment(appointmentId) {
    if (confirm("Are you sure you want to cancel this appointment?")) {
        fetch("process/updateAppointmentStatus.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                appointment_id: appointmentId,
                status: "cancelled",
                reason: "Cancelled by doctor"
            })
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

// View appointment summary
function viewAppointmentSummary(appointmentId) {
    // Implementation for viewing summary
    console.log("Viewing summary for appointment:", appointmentId);
}

// Show success message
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

// Show error message
function showError(message) {
    const toast = document.createElement("div");
    toast.className = "toast error";
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas fa-exclamation-circle"></i>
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