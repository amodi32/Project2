class Course {
    constructor(data) {
        // Initialize course properties from data object
        this.id = data.id;
        this.title = data.title;
        this.department = data.department;
        this.level = data.level;
        this.credits = data.credits;
        this.instructor = data.instructor;
        this.description = data.description;
        this.semester = data.semester;
    }

    // Method to return an object with formatted details for display
    getDetails() {
        return {
            id: this.id,
            title: this.title,
            department: this.department,
            level: this.level,
            credits: this.credits,
            instructor: this.instructor || "Unknown", // Use "Unknown" if instructor is null
            semester: this.semester,
            description: this.description
        };
    }
}

// Global State Variables
let courses = [];
let filteredCourses = [];

// DOM Elements References
const fileInput = document.getElementById('file-input');
const errorMessage = document.getElementById('error-message');
const courseList = document.getElementById('course-list');
const courseDetails = document.getElementById('course-details');

// Filter and Sort UI Elements
const departmentFilter = document.getElementById('department-filter');
const levelFilter = document.getElementById('level-filter');
const creditsFilter = document.getElementById('credits-filter');
const instructorFilter = document.getElementById('instructor-filter');
const sortSelect = document.getElementById('sort-select');

// Event Listeners Setup
fileInput.addEventListener('change', handleFileUpload);
departmentFilter.addEventListener('change', applyFilters);
levelFilter.addEventListener('change', applyFilters);
creditsFilter.addEventListener('change', applyFilters);
instructorFilter.addEventListener('change', applyFilters);
sortSelect.addEventListener('change', applyFilters);

// Handle file upload and JSON parsing
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    
    // When file reading is complete
    reader.onload = function(e) {
        try {
            const json = JSON.parse(e.target.result);
            loadCourses(json);
            errorMessage.classList.add('hidden');
        } catch (error) {
            showError("Error parsing JSON file. Please upload a valid JSON file.");
            console.error(error);
        }
    };

    // Handle file reading errors
    reader.onerror = function() {
        showError("Error reading file.");
    };

    reader.readAsText(file);
}

// Load parsed JSON data into Course objects
function loadCourses(data) {
    // Validate that data is an array
    if (!Array.isArray(data)) {
        showError("Invalid data format: Expected an array of courses.");
        return;
    }

    // Create Course instances
    courses = data.map(item => new Course(item));
    filteredCourses = [...courses]; // Initialize filtered list with all courses
    
    populateFilters();
    renderCourseList();
    
    // Reset details view to placeholder
    courseDetails.innerHTML = '<div class="placeholder-text">Select a course to view details.</div>';
}

// Display error message in UI
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
}

// Dynamically populate filter dropdowns based on available data
function populateFilters() {
    // Use Sets to collect unique values
    const departments = new Set();
    const levels = new Set();
    const credits = new Set();
    const instructors = new Set();

    courses.forEach(course => {
        if (course.department) departments.add(course.department);
        if (course.level) levels.add(course.level);
        if (course.credits) credits.add(course.credits);
        // Handle potential null instructor values
        instructors.add(course.instructor || "Unknown");
    });

    // Helper function to populate a specific select element
    const populateSelect = (selectElement, values, sort = true) => {
        // Reset options, keeping "All" as the first option
        selectElement.innerHTML = '<option value="all">All</option>';
        
        const valuesArray = Array.from(values);
        if (sort) {
            valuesArray.sort((a, b) => {
                // Numeric sort for numbers, string sort for text
                if (typeof a === 'number' && typeof b === 'number') return a - b;
                return String(a).localeCompare(String(b));
            });
        }

        valuesArray.forEach(value => {
            const option = document.createElement('option');
            option.value = value;
            option.textContent = value;
            selectElement.appendChild(option);
        });
    };

    populateSelect(departmentFilter, departments);
    populateSelect(levelFilter, levels);
    populateSelect(creditsFilter, credits);
    populateSelect(instructorFilter, instructors);
}

// Apply selected filters to the course list
function applyFilters() {
    const deptValue = departmentFilter.value;
    const levelValue = levelFilter.value;
    const creditsValue = creditsFilter.value;
    const instructorValue = instructorFilter.value;

    filteredCourses = courses.filter(course => {
        const matchDept = deptValue === 'all' || course.department === deptValue;
        const matchLevel = levelValue === 'all' || String(course.level) === levelValue;
        const matchCredits = creditsValue === 'all' || String(course.credits) === creditsValue;
        const matchInstructor = instructorValue === 'all' || 
            (instructorValue === "Unknown" ? course.instructor === null : course.instructor === instructorValue);

        return matchDept && matchLevel && matchCredits && matchInstructor;
    });

    // Re-apply sorting after filtering
    applySorting();
}

// Sort the filtered course list based on selection
function applySorting() {
    const sortValue = sortSelect.value;

    if (sortValue === 'none') {
        // No sorting applied (implicitly preserves original order or previous filter order)
    } else if (sortValue === 'title') {
        filteredCourses.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortValue === 'id') {
        filteredCourses.sort((a, b) => a.id.localeCompare(b.id));
    } else if (sortValue === 'date') {
        filteredCourses.sort((a, b) => compareSemesters(a.semester, b.semester));
    }

    renderCourseList();
}

// Helper to compare semester strings (e.g., "Fall 2025")
function compareSemesters(semA, semB) {
    // Define season order
    const seasons = { "Winter": 1, "Spring": 2, "Summer": 3, "Fall": 4 };
    
    const [seasonA, yearA] = semA.split(' ');
    const [seasonB, yearB] = semB.split(' ');

    // Sort by year first, then season
    if (yearA !== yearB) {
        return parseInt(yearA) - parseInt(yearB);
    }
    return seasons[seasonA] - seasons[seasonB];
}

// Render the list of courses in the UI
function renderCourseList() {
    courseList.innerHTML = '';

    if (filteredCourses.length === 0) {
        courseList.innerHTML = '<div class="placeholder-text">No courses match your filters.</div>';
        return;
    }

    filteredCourses.forEach(course => {
        const item = document.createElement('div');
        item.className = 'course-item';
        item.textContent = course.id;
        // Add click handler to show details
        item.addEventListener('click', () => showCourseDetails(course, item));
        courseList.appendChild(item);
    });
}

// Display detailed information for a selected course
function showCourseDetails(course, itemElement) {
    // Update selected visual state
    document.querySelectorAll('.course-item').forEach(el => el.classList.remove('selected'));
    if (itemElement) itemElement.classList.add('selected');

    const details = course.getDetails();

    courseDetails.innerHTML = `
        <div class="detail-header">
            <div class="detail-id">${details.id}</div>
            <div class="detail-row"><span class="detail-label">Title:</span> ${details.title}</div>
            <div class="detail-row"><span class="detail-label">Department:</span> ${details.department}</div>
            <div class="detail-row"><span class="detail-label">Level:</span> ${details.level}</div>
            <div class="detail-row"><span class="detail-label">Credits:</span> ${details.credits}</div>
            <div class="detail-row"><span class="detail-label">Instructor:</span> ${details.instructor}</div>
            <div class="detail-row"><span class="detail-label">Semester:</span> ${details.semester}</div>
        </div>
        <div class="detail-description">
            ${details.description}
        </div>
    `;
}