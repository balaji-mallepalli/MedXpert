document.addEventListener('DOMContentLoaded', () => {
    // Set up dashboard based on user type
    setupPatientDashboard();

    // Set up sign out functionality
    document.getElementById('signOutBtn').addEventListener('click', () => {
        window.location.href = 'process/logout.php';
    });
});

// Set up patient dashboard
async function setupPatientDashboard() {
    try {
        // Load appointments
        const appointmentsResponse = await fetch('process/getAppointments.php');
        const appointmentsData = await appointmentsResponse.json();
        
        if (appointmentsData.success) {
            updateAppointmentList(appointmentsData.appointments);
        }

        // Load prescriptions
        const prescriptionsResponse = await fetch('process/getPrescriptions.php');
        const prescriptionsData = await prescriptionsResponse.json();
        
        if (prescriptionsData.success) {
            updatePrescriptionList(prescriptionsData.prescriptions);
        }
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

// Set up doctor dashboard
async function setupDoctorDashboard(userData) {
    // Update user info
    document.getElementById('userName').textContent = userData.full_name;
    
    // Load schedule
    try {
        const response = await fetch('/process/get-schedule.php');
        const data = await response.json();
        
        if (data.success) {
            updateSchedule(data.schedule);
        }
    } catch (error) {
        console.error('Error loading schedule:', error);
    }

    // Load recent patients
    try {
        const response = await fetch('/process/get-recent-patients.php');
        const data = await response.json();
        
        if (data.success) {
            updateRecentPatients(data.patients);
        }
    } catch (error) {
        console.error('Error loading recent patients:', error);
    }
}

// Update appointment list
function updateAppointmentList(appointments) {
    const container = document.getElementById('appointmentsList');
    container.innerHTML = '';
    
    appointments.forEach(appointment => {
        const card = createAppointmentCard(appointment);
        container.appendChild(card);
    });
}

// Create appointment card
function createAppointmentCard(appointment) {
    const card = document.createElement('div');
    card.className = 'appointment-card';
    
    card.innerHTML = `
        <div class="appointment-info">
            <h3 id="doctorName">${appointment.doctor_name}</h3>
            <span class="specialty">${appointment.specialization}</span>
            <div class="appointment-time">
                <i class="fas fa-calendar"></i>
                <span>${appointment.appointment_date}</span>
            </div>
            <div class="appointment-time">
                <i class="fas fa-clock"></i>
                <span>${appointment.appointment_time}</span>
            </div>
        </div>
        <div class="appointment-status ${appointment.status.toLowerCase()}">
            ${appointment.status}
        </div>
    `;
    
    return card;
}

// Update prescription list
function updatePrescriptionList(prescriptions) {
    const container = document.getElementById('prescriptionsList');
    container.innerHTML = '';
    
    prescriptions.forEach(prescription => {
        const card = createPrescriptionCard(prescription);
        container.appendChild(card);
    });
}

// Create prescription card
function createPrescriptionCard(prescription) {
    const card = document.createElement('div');
    card.className = 'prescription-card';
    
    card.innerHTML = `
        <div class="prescription-header">
            <h3>${prescription.medication_name}</h3>
            <span class="status ${prescription.status.toLowerCase()}">${prescription.status}</span>
        </div>
        <div class="prescription-details">
            <p><strong>Dosage:</strong> ${prescription.dosage}</p>
            <p><strong>Frequency:</strong> ${prescription.frequency}</p>
            <p><strong>Duration:</strong> ${prescription.start_date} to ${prescription.end_date}</p>
            <p><strong>Prescribed by:</strong> ${prescription.doctor_name}</p>
        </div>
    `;
    
    return card;
}

// Update schedule
function updateSchedule(schedule) {
    const container = document.getElementById('scheduleList');
    container.innerHTML = '';
    
    schedule.forEach(appointment => {
        const card = createScheduleCard(appointment);
        container.appendChild(card);
    });
}

// Create schedule card
function createScheduleCard(appointment) {
    const card = document.createElement('div');
    card.className = 'schedule-card';
    
    card.innerHTML = `
        <div class="schedule-info">
            <h3>${appointment.patient_name}</h3>
            <div class="schedule-time">
                <i class="fas fa-clock"></i>
                <span>${appointment.appointment_time}</span>
            </div>
            <div class="schedule-type">
                <i class="fas fa-stethoscope"></i>
                <span>${appointment.appointment_type}</span>
            </div>
        </div>
        <div class="schedule-actions">
            <button class="btn start-consultation" onclick="startConsultation('${appointment.id}')">
                Start Consultation
            </button>
        </div>
    `;
    
    return card;
}

// Update recent patients
function updateRecentPatients(patients) {
    const container = document.getElementById('recentPatientsList');
    container.innerHTML = '';
    
    patients.forEach(patient => {
        const card = createPatientCard(patient);
        container.appendChild(card);
    });
}

// Create patient card
function createPatientCard(patient) {
    const card = document.createElement('div');
    card.className = 'patient-card';
    
    card.innerHTML = `
        <div class="patient-info">
            <h3>${patient.full_name}</h3>
            <p>Last Visit: ${patient.last_visit}</p>
            <p>Next Appointment: ${patient.next_appointment || 'Not scheduled'}</p>
            </div>
        <div class="patient-actions">
            <button class="btn view-records" onclick="viewPatientRecords('${patient.id}')">
                View Records
            </button>
        </div>
    `;
    
    return card;
}

// Toggle availability
async function toggleAvailability() {
    const button = document.getElementById('toggleAvailability');
    const isAvailable = button.classList.contains('available');
    
    try {
        const response = await fetch('/process/toggle-availability.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ available: !isAvailable })
        });
        
        const data = await response.json();
        if (data.success) {
            button.classList.toggle('available');
            button.textContent = isAvailable ? 'Set as Available' : 'Set as Unavailable';
        }
    } catch (error) {
        console.error('Error toggling availability:', error);
    }
}

// Start consultation
function startConsultation(appointmentId) {
    window.location.href = `/chat.html?appointment=${appointmentId}`;
}

// View patient records
function viewPatientRecords(patientId) {
    window.location.href = `/medical-records.html?patient=${patientId}`;
}