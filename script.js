// Initialize the application when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', function() {
    // Get DOM elements
    const timeInput = document.getElementById('timeInput');
    const fromTimezone = document.getElementById('fromTimezone');
    const toTimezone = document.getElementById('toTimezone');
    
    // Set the current time in the time input
    if (timeInput) {
        timeInput.value = getCurrentTime();
        timeInput.addEventListener('input', updateTimeDisplay);
    }
    
    // Set up timezone change listeners
    if (fromTimezone) {
        fromTimezone.addEventListener('change', updateTimeDisplay);
    }
    
    if (toTimezone) {
        toTimezone.addEventListener('change', updateTimeDisplay);
    }
    
    // Update the time display
    updateTimeDisplay();
    
    // Load employees from local storage
    loadEmployees();
    
    // Add default employee (Himanshu Sharma) if no employees exist
    if (!localStorage.getItem('employees') || localStorage.getItem('employees') === '[]') {
        console.log('Adding default employee...');
        const defaultEmployee = {
            name: 'Himanshu Sharma',
            startTime: '10:00 PM', // 10:00 PM
            endTime: '2:00 AM',    // 2:00 AM (next day)
            timezone: 'IST'        // Default timezone
        };
        const employees = [defaultEmployee];
        try {
            localStorage.setItem('employees', JSON.stringify(employees));
            console.log('Default employee added:', defaultEmployee);
        } catch (error) {
            console.error('Error saving default employee:', error);
        }
        // Reload employees
        loadEmployees();
    }
});

// Function to convert time to 12-hour format with AM/PM and day/night indicator
function formatTime(timeString, showDayNight = false) {
    if (!timeString) return '--:-- --';
    
    const [hours, minutes] = timeString.split(':');
    let hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    
    // Convert to 12-hour format
    hour = hour % 12;
    hour = hour ? hour : 12; // the hour '0' should be '12'
    
    // Add day/night indicator if requested
    const timeOfDay = showDayNight ? ` (${getTimeOfDay(timeString).toLowerCase()})` : '';
    
    return `${hour}:${minutes} ${ampm}${timeOfDay}`;
}

// Function to get time of day (morning, afternoon, evening, night)
function getTimeOfDay(timeString) {
    if (!timeString) return '';
    
    const [hours] = timeString.split(':');
    const hour = parseInt(hours);
    
    if (hour >= 5 && hour < 12) return 'Morning';
    if (hour >= 12 && hour < 17) return 'Afternoon';
    if (hour >= 17 && hour < 21) return 'Evening';
    return 'Night';
}

// Function to check if daylight saving time is in effect for a given date (US rules)
function isDST(date = new Date()) {
    const year = date.getFullYear();
    
    // DST starts on the second Sunday in March at 2:00 AM
    const march = new Date(Date.UTC(year, 2, 1));
    let dstStart = new Date(Date.UTC(year, 2, 8 - (march.getUTCDay() + 1) % 7 + 7, 2, 0, 0));
    
    // DST ends on the first Sunday in November at 2:00 AM
    const november = new Date(Date.UTC(year, 10, 1));
    let dstEnd = new Date(Date.UTC(year, 10, 1 - (november.getUTCDay() + 1) % 7 + 7, 2, 0, 0));
    
    // Check if the date is in DST
    return date >= dstStart && date < dstEnd;
}

// Function to get timezone offset in hours for a specific date
function getTimezoneOffset(tz, date = new Date()) {
    // Timezone offsets in hours from UTC
    const offsets = {
        'EST': -5,  // Eastern Standard Time (UTC-5)
        'EDT': -4,  // Eastern Daylight Time (UTC-4)
        'IST': 5.5, // Indian Standard Time (UTC+5:30)
        'PST': -8,  // Pacific Standard Time (UTC-8)
        'PDT': -7,  // Pacific Daylight Time (UTC-7)
        'GMT': 0,   // Greenwich Mean Time (UTC+0)
        'CET': 1,   // Central European Time (UTC+1)
        'CEST': 2   // Central European Summer Time (UTC+2)
    };

    // For timezones with DST, check if we should use the DST offset
    if (tz === 'EST' || tz === 'PST') {
        const isDst = isDST(date);
        if (tz === 'EST') return isDst ? -4 : -5;
        if (tz === 'PST') return isDst ? -7 : -8;
    }
    
    return offsets[tz] || 0; // Default to 0 if timezone not found
}

// Function to convert time between timezones with proper DST handling
// Function to convert time between timezones with proper DST handling
function convertTimeZone(timeString, fromTZ, toTZ, referenceDate = new Date()) {
    if (!timeString) return "";
    
    try {
        // Parse the input time (format: HH:MM AM/PM or HH:MM)
        let hours, minutes, period = '';
        
        if (timeString.includes(' ')) {
            // Format: "HH:MM AM/PM"
            const [time, periodPart] = timeString.split(' ');
            period = periodPart.toUpperCase();
            [hours, minutes] = time.split(':').map(Number);
        } else {
            // Format: "HH:MM" (24-hour format)
            [hours, minutes] = timeString.split(':').map(Number);
            period = hours >= 12 ? 'PM' : 'AM';
        }
        
        // Convert to 24-hour format
        if (period === 'PM' && hours < 12) hours += 12;
        if (period === 'AM' && hours === 12) hours = 0;

        // Create a date object for the input time
        const inputDate = new Date(referenceDate);
        inputDate.setHours(hours, minutes, 0, 0);
        
        // Prepare result date - ensure we're working with a clean date
        const resultDate = new Date(inputDate.getTime());

        // IST ↔ EST/EDT conversion
        if (fromTZ === 'IST' && (toTZ === 'EST' || toTZ === 'EDT')) {
            const isEDT = toTZ === 'EDT' || (toTZ === 'EST' && isDST(inputDate));
            const offsetHours = isEDT ? 9.5 : 10.5;

            let totalMinutes = hours * 60 + minutes - offsetHours * 60;
            let days = Math.floor(totalMinutes / (24 * 60));
            let remainingMinutes = totalMinutes % (24 * 60);
            if (remainingMinutes < 0) {
                remainingMinutes += 24 * 60;
                days--;
            }
            resultDate.setDate(inputDate.getDate() + days);
            resultDate.setHours(Math.floor(remainingMinutes / 60), remainingMinutes % 60);
        }
        else if (toTZ === 'IST' && (fromTZ === 'EST' || fromTZ === 'EDT')) {
            const isEDT = fromTZ === 'EDT' || (fromTZ === 'EST' && isDST(inputDate));
            const offsetHours = isEDT ? 9.5 : 10.5;

            let totalMinutes = hours * 60 + minutes + offsetHours * 60;
            let days = Math.floor(totalMinutes / (24 * 60));
            let remainingMinutes = totalMinutes % (24 * 60);
            if (remainingMinutes < 0) {
                remainingMinutes += 24 * 60;
                days--;
            }
            resultDate.setDate(inputDate.getDate() + days);
            resultDate.setHours(Math.floor(remainingMinutes / 60), remainingMinutes % 60);
        }
        else {
            // Other timezone conversions
            const fromOffset = getTimezoneOffset(fromTZ, inputDate);
            const toOffset = getTimezoneOffset(toTZ, inputDate);
            resultDate.setHours(resultDate.getHours() + (toOffset - fromOffset));
        }

        // Handle day change
        let dayChange = '';
        const dayDiff = Math.floor((resultDate - inputDate) / (1000 * 60 * 60 * 24));
        if (dayDiff === 1) dayChange = ' (next day)';
        else if (dayDiff > 1) dayChange = ` (${dayDiff} days later)`;
        else if (dayDiff < 0) dayChange = ` (${Math.abs(dayDiff)} days earlier)`;

        // Format the result
        return formatTime(resultDate) + dayChange;
        
    } catch (error) {
        console.error('Error in time conversion:', error);
        return "--:-- --";
    }
}

// Function to update the time display in the converter
function updateTimeDisplay() {
    const timeInput = document.getElementById('timeInput').value;
    const fromTZ = document.getElementById('fromTimezone').value;
    const toTZ = document.getElementById('toTimezone').value;
    
    // If no time is selected, show default state
    if (!timeInput) {
        document.getElementById('convertedTime').textContent = '--:-- --';
        document.getElementById('timeOfDay').textContent = '';
        return;
    }
    
    try {
        // Get the time from input
        const [hours, minutes] = timeInput.split(':');
        let hour = parseInt(hours);
        const period = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour % 12 || 12;
        const displayTime = `${displayHour}:${minutes} ${period}`;
        
        // Create date object with current date and selected time
        const now = new Date();
        now.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        
        // Get timezone offsets
        const fromOffset = getTimezoneOffset(fromTZ, now);
        const toOffset = getTimezoneOffset(toTZ, now);
        
        // Calculate the difference in hours
        const hourDiff = toOffset - fromOffset;
        
        // Create new date with timezone adjustment
        const resultDate = new Date(now);
        resultDate.setHours(resultDate.getHours() + hourDiff);
        
        // Format the converted time
        const convertedHours = resultDate.getHours();
        const convertedMinutes = String(resultDate.getMinutes()).padStart(2, '0');
        const convertedPeriod = convertedHours >= 12 ? 'PM' : 'AM';
        const displayConvertedHour = convertedHours % 12 || 12;
        const convertedTime = `${displayConvertedHour}:${convertedMinutes} ${convertedPeriod}`;
        
        // Handle day change
        let dayChange = '';
        const dayDiff = resultDate.getDate() - now.getDate();
        if (dayDiff === 1) {
            dayChange = ' (next day)';
        } else if (dayDiff > 1) {
            dayChange = ` (${dayDiff} days later)`;
        } else if (dayDiff < 0) {
            dayChange = ` (${Math.abs(dayDiff)} days earlier)`;
        }
        
        // Update the display
        document.getElementById('convertedTime').textContent = convertedTime + dayChange;
        
        // Update time of day
        const timeOfDay = getTimeOfDay(convertedTime);
        const timeOfDayLower = timeOfDay.toLowerCase();
        const timeOfDayElement = document.getElementById('timeOfDay');
        timeOfDayElement.innerHTML = `
            <i class="bi bi-${getTimeOfDayIcon(timeOfDayLower)}"></i> ${timeOfDay}
            <small class="text-muted ms-2">${toTZ} (UTC${toOffset >= 0 ? '+' : ''}${toOffset})</small>
        `;
        timeOfDayElement.className = `time-${timeOfDayLower} fw-bold`;
        
    } catch (error) {
        console.error('Error in time conversion:', error);
        document.getElementById('convertedTime').textContent = '--:-- --';
        document.getElementById('timeOfDay').textContent = '';
    }
}

// Function to get icon based on time of day
function getTimeOfDayIcon(timeOfDay) {
    switch(timeOfDay) {
        case 'morning': return 'sunrise';
        case 'afternoon': return 'sun';
        case 'evening': return 'sunset';
        case 'night': return 'moon-stars';
        default: return 'clock';
    }
}

// Function to add a new employee
function addEmployee() {
    const nameInput = document.getElementById('employeeName');
    const startTimeInput = document.getElementById('startTime');
    const endTimeInput = document.getElementById('endTime');
    
    // Basic validation
    if (!nameInput.value || !startTimeInput.value || !endTimeInput.value) {
        alert('Please fill in all fields');
        return;
    }
    
    // Create employee object
    const employee = {
        name: nameInput.value.trim(),
        startTime: startTimeInput.value,
        endTime: endTimeInput.value
    };
    
    // Get existing employees or initialize empty array
    const employees = JSON.parse(localStorage.getItem('employees') || '[]');
    
    // Add new employee
    employees.push(employee);
    
    // Save to localStorage
    localStorage.setItem('employees', JSON.stringify(employees));
    
    // Clear form
    nameInput.value = '';
    startTimeInput.value = '';
    endTimeInput.value = '';
    
    // Refresh the table
    loadEmployees();
}

// Function to parse time string to minutes since midnight
function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    
    // Handle 12-hour format (e.g., '10:00 PM' or '2:00 AM')
    if (timeStr.includes('AM') || timeStr.includes('PM')) {
        const [time, period] = timeStr.split(' ');
        let [hours, minutes] = time.split(':').map(Number);
        
        if (period === 'PM' && hours < 12) hours += 12;
        if (period === 'AM' && hours === 12) hours = 0;
        
        return hours * 60 + minutes;
    } 
    // Handle 24-hour format (e.g., '22:00' or '02:00')
    else {
        const [hours, minutes] = timeStr.split(':').map(Number);
        return hours * 60 + minutes;
    }
}

// Function to format time range with day/night indicators
function formatTimeRange(startTime, endTime, fromTZ, toTZ) {
    try {
        if (!startTime || !endTime) return { original: '--:-- -- - --:-- --', converted: '--:-- --' };
        
        // Create a base date for consistent time conversion
        const baseDate = new Date();
        baseDate.setHours(0, 0, 0, 0);
        
        // Convert times to 24-hour format for comparison
        const startMinutes = timeToMinutes(startTime);
        const endMinutes = timeToMinutes(endTime);
        const isNightShift = startMinutes >= endMinutes;
        
        // Create original time range string
        const originalTime = `${startTime} - ${endTime}${isNightShift ? ' Night' : ''}`;
        
        // Convert start time
        const formattedStart = convertTimeZone(startTime, fromTZ, toTZ, baseDate) || '--:-- --';
        
        // If it's a night shift, add 1 day for end time
        if (isNightShift) {
            const nextDay = new Date(baseDate);
            nextDay.setDate(nextDay.getDate() + 1);
        }
        
        // Convert end time
        const formattedEnd = convertTimeZone(endTime, fromTZ, toTZ, baseDate) || '--:-- --';
        
        // Create converted time range string
        const convertedTime = `${formattedStart} - ${formattedEnd}${isNightShift ? ' Night' : ''}`;
        
        return {
            original: originalTime,
            converted: convertedTime
        };
    } catch (error) {
        console.error('Error formatting time range:', error);
        return '--:-- -- - --:-- --';
    }
}

// Function to load employees into the table
function loadEmployees() {
    let employees = [];
    try {
        const storedEmployees = localStorage.getItem('employees');
        employees = storedEmployees ? JSON.parse(storedEmployees) : [];
        console.log('Loaded employees:', employees);
    } catch (error) {
        console.error('Error loading employees:', error);
        employees = [];
    }
    
    const tableBody = document.getElementById('employeeTableBody');
    if (!tableBody) {
        console.error('Table body element not found!');
        return;
    }
    
    const fromTZ = document.getElementById('fromTimezone')?.value || 'IST';
    const toTZ = document.getElementById('toTimezone')?.value || 'EDT';
    
    // Clear the table
    tableBody.innerHTML = '';
    
    if (employees.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td colspan="5" class="text-center text-muted py-4">
                <i class="bi bi-people fs-1 d-block mb-2"></i>
                No employees found. Add an employee to get started.
            </td>
        `;
        tableBody.appendChild(row);
        return;
    }
    
    // Add each employee to the table
    employees.forEach((employee, index) => {
        const row = document.createElement('tr');
        
        // Ensure times are in 12-hour format
        const formatTo12Hour = (timeStr) => {
            if (!timeStr) return '';
            if (timeStr.includes('AM') || timeStr.includes('PM')) return timeStr;
            
            // Convert 24h to 12h format
            const [hours, minutes] = timeStr.split(':').map(Number);
            const period = hours >= 12 ? 'PM' : 'AM';
            const hour12 = hours % 12 || 12;
            return `${hour12}:${minutes.toString().padStart(2, '0')} ${period}`;
        };
        
        const formattedStartTime = formatTo12Hour(employee.startTime);
        const formattedEndTime = formatTo12Hour(employee.endTime);
        
        // Get time of day for start time
        const timeOfDay = getTimeOfDay(formattedStartTime);
        const timeOfDayLower = timeOfDay.toLowerCase();
        
        // Calculate if this is a night shift (start time is after end time)
        const startHour = parseInt(formattedStartTime.split(':')[0]);
        const endHour = parseInt(formattedEndTime.split(':')[0]);
        const isNightShift = startHour >= endHour;
        
        // Format time range with day/night indicators
        const timeRange = formatTimeRange(formattedStartTime, formattedEndTime, fromTZ, toTZ);
        
        // Create row HTML
        row.innerHTML = `
            <td class="align-middle">
                <div class="d-flex align-items-center">
                    <i class="bi bi-person-circle me-2"></i>
                    <span>${employee.name}</span>
                </div>
            </td>
            <td class="align-middle">
                <div class="time-slot">
                    <i class="bi bi-${getTimeOfDayIcon(timeOfDayLower)} me-1"></i>
                    ${formattedStartTime} - ${formattedEndTime}${isNightShift ? ' Night' : ''}
                </div>
            </td>
            <td class="align-middle">
                <span class="badge bg-${timeOfDayLower === 'night' ? 'dark' : 'primary'} text-white">
                    <i class="bi bi-${getTimeOfDayIcon(timeOfDayLower)} me-1"></i>
                    ${timeOfDay}
                </span>
            </td>
            <td class="align-middle">${timeRange.converted || '--:-- --'}</td>
            <td class="align-middle">
                <button class="btn btn-sm btn-outline-danger" onclick="deleteEmployee(${index})">
                    <i class="bi bi-trash"></i> Delete
                </button>
            </td>
        `;
        
        tableBody.appendChild(row);
    });
}

// Function to delete an employee
function deleteEmployee(index) {
    if (!confirm('Are you sure you want to delete this employee?')) {
        return;
    }
    
    const employees = JSON.parse(localStorage.getItem('employees') || '[]');
    
    // Remove the employee at the specified index
    employees.splice(index, 1);
    
    // Save the updated array back to localStorage
    localStorage.setItem('employees', JSON.stringify(employees));
    
    // Refresh the table
    loadEmployees();
}

// Function to convert time (called from the Convert Time button)
function convertTime() {
    updateTimeDisplay();
}

// Function to format time in 12-hour format with AM/PM
function formatTime(date) {
    if (!(date instanceof Date) || isNaN(date.getTime())) {
        return "--:-- --";
    }
    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // Convert 0 to 12
    return `${hours}:${minutes} ${ampm}`;
}

// Function to get the current time in 24-hour format (HH:MM)
function getCurrentTime() {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
}

// Initialize event listeners when the page loads
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('timeInput').value = getCurrentTime();
    
    // Set up event listeners for time input and timezone changes
    const timeInput = document.getElementById('timeInput');
    const fromTZ = document.getElementById('fromTimezone');
    const toTZ = document.getElementById('toTimezone');
    
    if (timeInput && fromTZ && toTZ) {
        timeInput.addEventListener('input', updateTimeDisplay);
        fromTZ.addEventListener('change', updateTimeDisplay);
        toTZ.addEventListener('change', updateTimeDisplay);
        
        // Set the current time in the time input
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        timeInput.value = `${hours}:${minutes}`;
        
        // Initial update
        updateTimeDisplay();
    } else {
        console.error('Required elements not found in the DOM');
    }
});
