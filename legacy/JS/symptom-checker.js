// Common symptoms database organized by categories
const symptomsDatabase = {
    general: [
        { id: 'fever', name: 'Fever', description: 'Elevated body temperature' },
        { id: 'fatigue', name: 'Fatigue', description: 'Feeling of tiredness or exhaustion' },
        { id: 'weakness', name: 'General Weakness', description: 'Overall feeling of decreased strength' },
        { id: 'sweating', name: 'Night Sweats', description: 'Excessive sweating during sleep' },
        { id: 'chills', name: 'Chills', description: 'Feeling of cold with shivering' },
        { id: 'weight_loss', name: 'Unexplained Weight Loss', description: 'Losing weight without trying' },
        { id: 'appetite_loss', name: 'Loss of Appetite', description: 'Reduced desire to eat' }
    ],
    head: [
        { id: 'headache', name: 'Headache', description: 'Pain in the head or face' },
        { id: 'dizziness', name: 'Dizziness', description: 'Feeling lightheaded or unsteady' },
        { id: 'vision_problems', name: 'Vision Problems', description: 'Issues with sight or visual disturbances' },
        { id: 'sore_throat', name: 'Sore Throat', description: 'Pain or irritation in the throat' },
        { id: 'ear_pain', name: 'Ear Pain', description: 'Pain inside or around the ear' },
        { id: 'nasal_congestion', name: 'Nasal Congestion', description: 'Stuffy or blocked nose' },
        { id: 'facial_pain', name: 'Facial Pain', description: 'Pain in the face area' }
    ],
    chest: [
        { id: 'chest_pain', name: 'Chest Pain', description: 'Pain or discomfort in the chest' },
        { id: 'shortness_breath', name: 'Shortness of Breath', description: 'Difficulty breathing or breathlessness' },
        { id: 'cough', name: 'Cough', description: 'Persistent coughing' },
        { id: 'rapid_heartbeat', name: 'Rapid Heartbeat', description: 'Fast or irregular heart rate' },
        { id: 'wheezing', name: 'Wheezing', description: 'Whistling sound when breathing' },
        { id: 'chest_tightness', name: 'Chest Tightness', description: 'Feeling of constriction in the chest' }
    ],
    abdomen: [
        { id: 'abdominal_pain', name: 'Abdominal Pain', description: 'Pain in the stomach area' },
        { id: 'nausea', name: 'Nausea', description: 'Feeling of sickness in the stomach' },
        { id: 'vomiting', name: 'Vomiting', description: 'Throwing up' },
        { id: 'diarrhea', name: 'Diarrhea', description: 'Loose or watery stools' },
        { id: 'constipation', name: 'Constipation', description: 'Difficulty passing stools' },
        { id: 'bloating', name: 'Bloating', description: 'Swollen or full feeling in abdomen' }
    ],
    limbs: [
        { id: 'joint_pain', name: 'Joint Pain', description: 'Pain in the joints' },
        { id: 'muscle_pain', name: 'Muscle Pain', description: 'Pain in the muscles' },
        { id: 'swelling', name: 'Swelling', description: 'Enlarged or puffy areas' },
        { id: 'numbness', name: 'Numbness', description: 'Loss of sensation' },
        { id: 'weakness_limbs', name: 'Weakness in Limbs', description: 'Decreased strength in arms or legs' },
        { id: 'leg_cramps', name: 'Leg Cramps', description: 'Sudden muscle tightness in legs' }
    ]
};

// Initialize variables
let currentStep = 1;
let selectedSymptoms = new Set();
let currentCategory = 'general';

// Get DOM elements
const searchInput = document.getElementById('symptomSearch');
const searchSuggestions = document.getElementById('searchSuggestions');
const selectedSymptomsContainer = document.getElementById('selectedSymptoms');
const symptomGrid = document.getElementById('symptomGrid');
const categoryTabs = document.querySelectorAll('.category-tab');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const analyzeBtn = document.getElementById('analyzeBtn');
const progressSteps = document.querySelectorAll('.progress-step');
const severitySlider = document.getElementById('severitySlider');
const severityValue = document.getElementById('severityValue');

// Initialize the page
document.addEventListener('DOMContentLoaded', () => {
    displaySymptoms(currentCategory);
    setupEventListeners();
    updateStepDisplay();
});

function setupEventListeners() {
    // Search input handler with debouncing
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => handleSearch(e), 300);
    });

    // Close suggestions when clicking outside
    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !searchSuggestions.contains(e.target)) {
            searchSuggestions.style.display = 'none';
        }
    });

    // Category tabs
    categoryTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            currentCategory = tab.dataset.category;
            updateCategoryTabs();
            displaySymptoms(currentCategory);
        });
    });

    // Navigation buttons
    prevBtn.addEventListener('click', previousStep);
    nextBtn.addEventListener('click', nextStep);
    analyzeBtn.addEventListener('click', analyzeSymptoms);

    // Severity slider
    severitySlider.addEventListener('input', () => {
        severityValue.textContent = severitySlider.value;
    });

    // Keyboard navigation for search suggestions
    searchInput.addEventListener('keydown', handleSearchKeyboard);
}

function handleSearchKeyboard(e) {
    const suggestions = searchSuggestions.querySelectorAll('.suggestion-item');
    const currentIndex = Array.from(suggestions).findIndex(item => item.classList.contains('highlighted'));

    switch(e.key) {
        case 'ArrowDown':
            e.preventDefault();
            if (currentIndex < suggestions.length - 1) {
                suggestions[currentIndex]?.classList.remove('highlighted');
                suggestions[currentIndex + 1].classList.add('highlighted');
            }
            break;
        case 'ArrowUp':
            e.preventDefault();
            if (currentIndex > 0) {
                suggestions[currentIndex]?.classList.remove('highlighted');
                suggestions[currentIndex - 1].classList.add('highlighted');
            }
            break;
        case 'Enter':
            e.preventDefault();
            const highlighted = searchSuggestions.querySelector('.suggestion-item.highlighted');
            if (highlighted) {
                const symptomName = highlighted.textContent;
                const symptom = findSymptomByName(symptomName);
                if (symptom) {
                    addSymptom(symptom);
                    searchInput.value = '';
                    searchSuggestions.style.display = 'none';
                }
            }
            break;
    }
}

function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase().trim();
    if (searchTerm.length < 2) {
        searchSuggestions.style.display = 'none';
        return;
    }

    const matches = [];
    Object.values(symptomsDatabase).forEach(category => {
        category.forEach(symptom => {
            if ((symptom.name.toLowerCase().includes(searchTerm) || 
                 symptom.description.toLowerCase().includes(searchTerm)) && 
                !selectedSymptoms.has(symptom.id)) {
                matches.push(symptom);
            }
        });
    });

    displaySearchSuggestions(matches);
}

function displaySearchSuggestions(matches) {
    searchSuggestions.innerHTML = '';
    
    if (matches.length === 0) {
        const noResults = document.createElement('div');
        noResults.className = 'suggestion-item';
        noResults.textContent = 'No matching symptoms found';
        searchSuggestions.appendChild(noResults);
    } else {
        matches.forEach((symptom, index) => {
            const suggestion = document.createElement('div');
            suggestion.className = 'suggestion-item';
            if (index === 0) suggestion.classList.add('highlighted');
            suggestion.innerHTML = `
                <strong>${symptom.name}</strong>
                <div class="suggestion-description">${symptom.description}</div>
            `;
            suggestion.addEventListener('click', () => {
                addSymptom(symptom);
                searchInput.value = '';
                searchSuggestions.style.display = 'none';
            });
            suggestion.addEventListener('mouseover', () => {
                searchSuggestions.querySelectorAll('.suggestion-item').forEach(item => {
                    item.classList.remove('highlighted');
                });
                suggestion.classList.add('highlighted');
            });
            searchSuggestions.appendChild(suggestion);
        });
    }

    searchSuggestions.style.display = 'block';
}

function findSymptomByName(name) {
    for (const category of Object.values(symptomsDatabase)) {
        const found = category.find(s => s.name === name);
        if (found) return found;
    }
    return null;
}

function addSymptom(symptom) {
    if (selectedSymptoms.has(symptom.id)) return;

    selectedSymptoms.add(symptom.id);
    updateSelectedSymptoms();
    updateSymptomGrid();
}

function removeSymptom(symptomId) {
    selectedSymptoms.delete(symptomId);
    updateSelectedSymptoms();
    updateSymptomGrid();
}

function updateSelectedSymptoms() {
    selectedSymptomsContainer.innerHTML = '';
    selectedSymptoms.forEach(symptomId => {
        const symptom = findSymptomById(symptomId);
        if (symptom) {
            const tag = document.createElement('div');
            tag.className = 'symptom-tag';
            tag.innerHTML = `
                ${symptom.name}
                <span class="remove-symptom" onclick="removeSymptom('${symptomId}')">&times;</span>
            `;
            selectedSymptomsContainer.appendChild(tag);
        }
    });
}

function findSymptomById(id) {
    for (const category of Object.values(symptomsDatabase)) {
        const found = category.find(s => s.id === id);
        if (found) return found;
    }
    return null;
}

function displaySymptoms(category) {
    symptomGrid.innerHTML = '';
    symptomsDatabase[category].forEach(symptom => {
        if (!selectedSymptoms.has(symptom.id)) {
            const item = document.createElement('div');
            item.className = 'symptom-item';
            item.innerHTML = `
                <div class="symptom-name">${symptom.name}</div>
                <div class="symptom-description">${symptom.description}</div>
            `;
            item.addEventListener('click', () => addSymptom(symptom));
            symptomGrid.appendChild(item);
        }
    });
}

function updateCategoryTabs() {
    categoryTabs.forEach(tab => {
        tab.classList.toggle('active', tab.dataset.category === currentCategory);
    });
}

function updateSymptomGrid() {
    displaySymptoms(currentCategory);
}

function previousStep() {
    if (currentStep > 1) {
        currentStep--;
        updateStepDisplay();
    }
}

function nextStep() {
    if (currentStep < 3) {
        if (currentStep === 1 && selectedSymptoms.size === 0) {
            alert('Please select at least one symptom');
            return;
        }
        currentStep++;
        updateStepDisplay();
    }
}

function updateStepDisplay() {
    // Update progress indicator
    progressSteps.forEach(step => {
        const stepNum = parseInt(step.dataset.step);
        step.classList.toggle('active', stepNum <= currentStep);
    });

    // Show/hide sections
    document.querySelectorAll('.symptom-section').forEach((section, index) => {
        section.classList.toggle('active', index + 1 === currentStep);
    });

    // Update navigation buttons
    prevBtn.style.display = currentStep > 1 ? 'block' : 'none';
    nextBtn.style.display = currentStep < 3 ? 'block' : 'none';
    analyzeBtn.style.display = currentStep === 3 ? 'block' : 'none';
}

function analyzeSymptoms() {
    const resultsContent = document.getElementById('resultsContent');
    const loadingSection = document.querySelector('.results-loading');
    
    // Show loading state
    loadingSection.style.display = 'block';
    resultsContent.style.display = 'none';

    // Collect all the data
    const analysisData = {
        symptoms: Array.from(selectedSymptoms).map(id => {
            const symptom = findSymptomById(id);
            return symptom ? symptom.name : id;
        }),
        duration: document.getElementById('duration').value,
        severity: document.getElementById('severitySlider').value,
        conditions: Array.from(document.querySelectorAll('.checkbox-group input:checked')).map(cb => cb.value)
    };

    // Simulate analysis (replace with actual API call)
    setTimeout(() => {
        loadingSection.style.display = 'none';
        resultsContent.style.display = 'block';
        
        // Generate analysis results
        resultsContent.innerHTML = generateResults(analysisData);
    }, 2000);
}

function generateResults(data) {
    const severityClass = data.severity > 7 ? 'high-severity' : 
                         data.severity > 4 ? 'medium-severity' : 
                         'low-severity';

    return `
        <div class="analysis-results">
            <h3>Analysis Summary</h3>
            <div class="results-section">
                <h4>Reported Symptoms:</h4>
                <ul class="symptom-list">
                    ${data.symptoms.map(symptom => `<li>${symptom}</li>`).join('')}
                </ul>
            </div>
            
            <div class="results-section">
                <h4>Duration:</h4>
                <p>${data.duration}</p>
            </div>
            
            <div class="results-section">
                <h4>Severity Level:</h4>
                <p class="${severityClass}">${data.severity}/10</p>
            </div>
            
            ${data.conditions.length ? `
                <div class="results-section">
                    <h4>Existing Conditions:</h4>
                    <ul>
                        ${data.conditions.map(condition => `<li>${condition.replace('_', ' ')}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
            
            <div class="recommendation">
                <h4>Recommendations:</h4>
                <p>${generateRecommendation(data)}</p>
            </div>
            
            <div class="disclaimer">
                <strong>Important:</strong> This is a preliminary analysis and should not be considered as medical advice. 
                Please consult with a healthcare professional for proper diagnosis and treatment.
            </div>
        </div>
    `;
}

function generateRecommendation(data) {
    if (data.severity > 7 || data.symptoms.some(s => s.toLowerCase().includes('chest pain'))) {
        return 'Based on your symptoms and their severity, we strongly recommend seeking immediate medical attention.';
    } else if (data.severity > 4 || data.duration === 'weeks' || data.duration === 'months') {
        return 'We recommend scheduling an appointment with your healthcare provider to evaluate these symptoms.';
    } else {
        return 'Monitor your symptoms. If they persist or worsen, please consult with a healthcare provider.';
    }
}