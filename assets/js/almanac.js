// Consolidated Almanac.js
// This file contains functions for initializing the astronomical almanac calculations,
// formatting and display of the data.

// Global variables
const lat = 39.6474 * Math.PI / 180; // Latitude in radians
const lon = -76.9873 * Math.PI / 180; // Longitude in radians (West is negative)
const lonMeeus = 76.9873 * Math.PI / 180; // Longitude for Meeus calculations (West is positive)

// Common location variables
let latitude = 39.647398; // Blaine F. Roelke Memorial Observatory
let longitude = -76.987309; // Blaine F. Roelke Memorial Observatory
let locationError = false;
let usingCurrentLocation = false;

// Moon phase variables
let canvas, w, h, ctx, r, gradient = 2;
let currentMoonPhase = 0;

// Initialize all sections
function initializeAlmanac() {
    // Set up location services first since all sections need it
    getLocation();
    
    // Set up location button click handler
    document.getElementById('locationButton').addEventListener('click', getCurrentLocation);
    
    // Initialize Time section
    initializeTime();
    
    // Initialize Sun section
    initializeSun();
    
    // Initialize Moon section
    initializeMoon();
    
    // Initialize Planets section
    initializePlanets();
}

// Default location
function getLocation() {
    // Set default coordinates and display
    document.getElementById('coordinates').innerHTML =
        `Blaine F. Roelke Memorial Observatory<br> 39.6474°N, 76.9873°W`;
    updateTimes();
}

// Get user's current location for all calculations
function getCurrentLocation() {
    if (navigator.geolocation) {
        const locationButton = document.getElementById('locationButton');
        locationButton.disabled = true;
        locationButton.textContent = 'Getting location...';
        document.getElementById('coordinates').innerHTML = 'Getting your current location...';

        navigator.geolocation.getCurrentPosition(
            function (position) {
                latitude = position.coords.latitude;
                longitude = position.coords.longitude;
                locationError = false;
                usingCurrentLocation = true;

                document.getElementById('coordinates').innerHTML =
                    `<strong>Your Location:</strong> ${latitude.toFixed(4)}°${latitude >= 0 ? 'N' : 'S'}, ${Math.abs(longitude).toFixed(4)}°${longitude >= 0 ? 'E' : 'W'}`;
                document.getElementById('locationButton').disabled = false;
                document.getElementById('locationButton').textContent = 'Update Current Location';

                // Update times now that we have location
                updateTimes();
                
                // Update other sections that may depend on location
                if (document.getElementById('sun-section').classList.contains('active')) {
                    updateTimes(document.getElementById('sunDatePicker').value);
                }
                if (document.getElementById('planets-section').classList.contains('active')) {
                    const dateInput = document.getElementById('planetDatePickerDate');
                    const timeInput = document.getElementById('planetDatePickerTime');
                    computePlanetTable(getSelectedDateTime(dateInput, timeInput));
                }
            },
            function (error) {
                locationError = true;
                // Revert to default observatory location
                latitude = 39.647398;
                longitude = -76.987309;
                usingCurrentLocation = false;

                let errorMsg = "Location access failed. ";
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        errorMsg += "Permission denied.";
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMsg += "Position unavailable.";
                        break;
                    case error.TIMEOUT:
                        errorMsg += "Request timeout.";
                        break;
                }
                errorMsg += " Using Blaine F. Roelke Memorial Observatory.";

                document.getElementById('coordinates').innerHTML =
                    `${errorMsg}<br> 39.6474°N, 76.9873°W`;
                document.getElementById('locationButton').disabled = false;
                document.getElementById('locationButton').textContent = 'Get My Current Location';

                // Update times with default location
                updateTimes();
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 300000 // Cache for 5 minutes
            }
        );
    } else {
        document.getElementById('coordinates').innerHTML =
            "Geolocation not supported. Using Blaine F. Roelke Memorial Observatory.";
        document.getElementById('locationButton').style.display = 'none';
    }
}

//
// TIME SECTION FUNCTIONS
//

// Initialize the Time section
function initializeTime() {
    // Start updating times every second
    setInterval(updateTimes, 1000);

    // Initial time update
    updateTimes();
}

// Update all time displays
function updateTimes() {
    const now = new Date();

    // Local time with timezone abbreviation and offset
    document.getElementById('localTime').textContent = formatLocalTime(now);

    // UTC time
    document.getElementById('utcTime').textContent = formatUTCTime(now);

    // LAST
    document.getElementById('lastTime').textContent = calculateLAST();
}

// Calculate LAST using the existing functions
function calculateLAST() {
    const now = new Date();

    // Simple algorithm: Convert UTC UNIX time to Julian Date
    // JD = (UNIX_time / 86400) + 2440587.5
    const unixTime = now.getTime() / 1000; // Convert milliseconds to seconds
    const jd = (unixTime / 86400) + 2440587.5;

    // Calculate LAST
    const lastHours = computeLAST(jd, longitude);

    // Normalize to 0-24 hours
    let normalizedLast = lastHours % 24;
    if (normalizedLast < 0) normalizedLast += 24;

    return hoursToHMS(normalizedLast);
}

// Format time in 24-hour format
function formatTime24(date) {
    return date.toTimeString().split(' ')[0]; // Gets HH:MM:SS part
}

// Format local time with timezone abbreviation and offset
function formatLocalTime(date) {
    const time = formatTime24(date);
    const timezoneAbbr = getTimezoneAbbreviation(date);
    const offset = date.getTimezoneOffset();
    const offsetHours = Math.abs(Math.floor(offset / 60));
    const offsetMinutes = Math.abs(offset % 60);
    const offsetSign = offset <= 0 ? '+' : '-';
    const offsetStr = `UTC${offsetSign}${offsetHours}${offsetMinutes > 0 ? ':' + offsetMinutes.toString().padStart(2, '0') : ''}`;
    return `${time} ${timezoneAbbr} (${offsetStr})`;
}

// Format UTC time
function formatUTCTime(date) {
    const utcTime = new Date(date.getTime() + (date.getTimezoneOffset() * 60000));
    return `${formatTime24(utcTime)} UTC`;
}

// Format timezone name for display
function getTimezoneName() {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const offset = new Date().getTimezoneOffset();
    const offsetHours = Math.abs(Math.floor(offset / 60));
    const offsetMinutes = Math.abs(offset % 60);
    const offsetSign = offset <= 0 ? '+' : '-';
    return `${timezone} (UTC${offsetSign}${offsetHours.toString().padStart(2, '0')}:${offsetMinutes.toString().padStart(2, '0')})`;
}

// Get timezone abbreviation (EDT, EST, PST, etc.)
function getTimezoneAbbreviation(date) {
    const timeString = date.toTimeString();
    // Try to extract timezone abbreviation from toTimeString()
    const match = timeString.match(/\(([^)]+)\)$/);
    if (match) {
        const tzString = match[1];
        // If it's already an abbreviation (3-4 chars), use it
        if (tzString.length <= 4 && /^[A-Z]+$/.test(tzString)) {
            return tzString;
        }
        // Otherwise, create abbreviation from words
        const words = tzString.split(' ');
        if (words.length > 1) {
            return words.map(word => word[0]).join('').toUpperCase();
        }
    }

    // Fallback: try to get from Intl.DateTimeFormat
    try {
        const formatter = new Intl.DateTimeFormat('en-US', {
            timeZoneName: 'short'
        });
        const parts = formatter.formatToParts(date);
        const tzPart = parts.find(part => part.type === 'timeZoneName');
        if (tzPart && tzPart.value.length <= 5) {
            return tzPart.value;
        }
    } catch (e) {
        // Ignore errors
    }

    // Final fallback
    return 'LOCAL';
}

//
// Sun Section Functions
//

// Initialize the Sun section
function initializeSun() {
    // Set date picker to today by default
    const datePicker = document.getElementById('sunDatePicker');
    const todayStr = new Date().toISOString().slice(0, 10);
    datePicker.value = todayStr;
    updateSunTimes(datePicker.value);
    datePicker.addEventListener('change', function() {
        updateSunTimes(this.value);
    });
}

function formatTimeSun(hours, date) {
    if (isNaN(hours)) return '--';
    // hours is in UTC, convert to local time
    let d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0));
    d = new Date(d.getTime() + hours * 3600000);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatDateWithTZ(date) {
    let tz = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit', year: 'numeric' });
    let offset = -date.getTimezoneOffset() / 60;
    let sign = offset >= 0 ? '+' : '-';
    let tzName = date.toLocaleTimeString('en-US', { timeZoneName: 'short' }).split(' ')[2] || '';
    return `${tz} ${tzName} (UTC${sign}${Math.abs(offset)})`;
}

function computeTimesSun(date, isTomorrow) {
    const jd = JulianDateFromUnixTime(date);
    const sun = sunPosition(jd);
    const ra = sun[0] * 15 * Math.PI / 180;
    const dec = sun[1] * Math.PI / 180;
    
    // Use h0 values from astro.js if defined, otherwise define them here
    const h0 = window.h0 || {
        sunRiseSet: -0.8333 * Math.PI / 180,
        civilTwilight: -6 * Math.PI / 180,
        nauticalTwilight: -12 * Math.PI / 180,
        astronomicalTwilight: -18 * Math.PI / 180
    };
    
    // [transit, rise, set]
    let civil = getSunTimes(jd, lat, lonMeeus, ra, dec, h0.civilTwilight);
    let nautical = getSunTimes(jd, lat, lonMeeus, ra, dec, h0.nauticalTwilight);
    let astro = getSunTimes(jd, lat, lonMeeus, ra, dec, h0.astronomicalTwilight);
    let sunTimes = getSunTimes(jd, lat, lonMeeus, ra, dec, h0.sunRiseSet);
    if (isTomorrow) {
        // For tomorrow, show twilight starts and sunrise
        return [astro[1], nautical[1], civil[1], sunTimes[1]];
    } else {
        // For today, show sunset and twilight ends
        return [sunTimes[2], civil[2], nautical[2], astro[2]];
    }
}

// Labels for each section
const todayLabels = ["Sunset", "End Civil Twilight", "End Nautical Twilight", "End Astronomical Twilight"];
const tomorrowLabels = ["Start Astronomical Twilight", "Start Nautical Twilight", "Start Civil Twilight", "Sunrise"];

function renderSectionSun(id, date, times, labels) {
    let html = `<h3>${formatDateWithTZ(date)}</h3>`;
    html += `<table class="times" style="margin: 0 auto; border-collapse: collapse; width: 80%;">
        <tbody>`;
    for (let i = 0; i < times.length; ++i) {
        html += `<tr><td class="label" style="padding: 6px; text-align:left;">${labels[i]}</td><td style="padding: 6px;">${formatTimeSun(times[i], date)}</td></tr>`;
    }
    html += `</tbody></table>`;
    document.getElementById(id).innerHTML = html;
}

// Update sun times
function updateSunTimes(selectedDate) {
    const selected = selectedDate ? new Date(selectedDate + 'T00:00:00') : new Date();
    // Today: sunset and end twilight for selected date
    renderSectionSun('today', selected, computeTimesSun(selected, false), todayLabels);
    // Tomorrow: start twilight and sunrise for the day after selected date
    let nextDay = new Date(selected.getTime() + 86400000);
    renderSectionSun('tomorrow', nextDay, computeTimesSun(nextDay, true), tomorrowLabels);
}

//
// Moon Section Functions
//

// Initialize the Moon section
function initializeMoon() {
    canvas = document.getElementById("canvas");
    w = canvas.width;
    h = canvas.height;
    ctx = canvas.getContext("2d");
    r = w / 2 * .91;

    // Set date picker to current date
    const today = new Date();
    const dateString = today.toISOString().split('T')[0];
    document.getElementById('moonDatePicker').value = dateString;

    // Calculate current moon phase and display it
    calculateAndDisplayMoonPhaseForDate(today);
}

function updateMoonPhaseForDate() {
    const datePicker = document.getElementById('moonDatePicker');
    const selectedDate = new Date(datePicker.value + 'T12:00:00'); // Use noon to avoid timezone issues
    calculateAndDisplayMoonPhaseForDate(selectedDate);
}

function calculateAndDisplayMoonPhaseForDate(date) {
    // Get time as Julian Date
    const jd = JulianDateFromUnixTime(date.getTime());

    // Get illuminated fraction (0 = new moon, 1 = full moon)
    const illuminatedFraction = getIlluminatedFractionOfMoon(jd);

    // Calculate phase angle for drawing (0° = New Moon, 180° = Full Moon)
    // The drawing function expects: 0° = New, 90° = First Quarter, 180° = Full, 270° = Last Quarter
    let phaseAngle;

    // Determine if waxing or waning by checking previous day
    const previousJd = jd - 1;
    const previousIllumination = getIlluminatedFractionOfMoon(previousJd);
    const isWaxing = illuminatedFraction >= previousIllumination;

    // Simple mapping: illuminated fraction directly to phase angle
    // 0% illuminated = 0°, 100% illuminated = 180°
    if (isWaxing) {
        // Waxing: 0° to 180°
        phaseAngle = illuminatedFraction * 180;
    } else {
        // Waning: 180° to 360°
        phaseAngle = 180 + (1 - illuminatedFraction) * 180;
    }

    currentMoonPhase = phaseAngle;

    // Display the phase
    displayMoon(currentMoonPhase);

    // Update all displays
    updateAllMoonDisplays(date, jd, illuminatedFraction, phaseAngle, isWaxing);
}

function getX(phase, angle) {
    const f = Math.cos(phase * toRad);

    let x;
    const cosi = Math.cos(angle * toRad);
    x = f * r * cosi + w / 2;

    if ((phase <= 180 && cosi < 0) || (phase > 180 && cosi > 0)) {
        x = r * cosi + w / 2;
    }
    return x;
}

function drawDarkSide(phase) {
    const gradientPoints = [];

    let x = getX(phase - gradient, 0);
    let y = r * Math.sin(0) + h / 2;

    ctx.beginPath();
    ctx.moveTo(x, y);

    for (let i = 0; i <= 360; i += 1) {
        x = getX(phase + gradient, i);
        let x2 = getX(phase - gradient, i);

        if (phase > 180) {
            const temp = x;
            x = x2;
            x2 = temp;
        }
        y = r * Math.sin(i * toRad) + h / 2;

        gradientPoints.push([x, x2, y, phase]);

        ctx.lineTo(x, y + 1);
    }

    ctx.closePath();
    ctx.fill();
    return gradientPoints;
}

function fillGradient(points) {
    if (Math.abs(points[0][3] - 180) <= gradient) {
        return;
    }
    for (let i = 0; i < points.length - 1; i++) {
        let x1 = points[i][0];
        let x2 = points[i][1];
        let y1 = points[i][2];
        let y2 = points[i + 1][2];

        if (points[i][3] > 180) {
            x1++;
        }

        const g = ctx.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(1, "#00000000");
        g.addColorStop(0, "#000000ff");
        ctx.fillStyle = g;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x1, y2);
        ctx.closePath();
        ctx.fill();
    }
}

function drawPhase(phase) {
    ctx.fillStyle = "#000000cc";
    const gradientPoints = drawDarkSide(phase);
    fillGradient(gradientPoints);
}

function updateAllMoonDisplays(date, jd, illuminatedFraction, phaseAngle, isWaxing) {
    const percentage = (illuminatedFraction * 100).toFixed(1);
    let phaseName;

    // Determine phase name based on illumination and waxing/waning
    if (illuminatedFraction < 0.01) {
        phaseName = "New Moon";
    } else if (illuminatedFraction < 0.49) {
        phaseName = isWaxing ? "Waxing Crescent" : "Waning Crescent";
    } else if (illuminatedFraction < 0.51) {
        phaseName = isWaxing ? "First Quarter" : "Last Quarter";
    } else if (illuminatedFraction < 0.99) {
        phaseName = isWaxing ? "Waxing Gibbous" : "Waning Gibbous";
    } else {
        phaseName = "Full Moon";
    }

    // Update date and time details
    const selectedDateEl = document.getElementById("selectedDate");

    if (selectedDateEl) {
        selectedDateEl.textContent = date.toDateString();
    }

    // Update moon phase details
    const phaseNameEl = document.getElementById("phaseName");
    const illuminationPercentEl = document.getElementById("illuminationPercent");

    if (phaseNameEl) {
        phaseNameEl.textContent = phaseName;
    }
    if (illuminationPercentEl) {
        illuminationPercentEl.textContent = `${percentage}%`;
    }
}

function displayMoon(phase) {
    ctx.drawImage(document.getElementById("moon"), 0, 0);
    drawPhase(phase);
}

//
// Planets Section Functions
//

// Initialize the Planets section
function initializePlanets() {
    const now = new Date();
    const dateInput = document.getElementById('planetDatePickerDate');
    const timeInput = document.getElementById('planetDatePickerTime');

    // Set default date and time
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    dateInput.value = `${year}-${month}-${day}`;
    timeInput.value = `${hours}:${minutes}`;

    computePlanetTable(getSelectedDateTime(dateInput, timeInput));

    dateInput.addEventListener('change', function() {
        computePlanetTable(getSelectedDateTime(dateInput, timeInput));
    });
    timeInput.addEventListener('change', function() {
        computePlanetTable(getSelectedDateTime(dateInput, timeInput));
    });
}

function getSelectedDateTime(dateInput, timeInput) {
    const dateStr = dateInput.value;
    const timeStr = timeInput.value || '00:00';
    // Combine date and time into a single Date object
    return new Date(`${dateStr}T${timeStr}`);
}

const PLANET_EVENT_ALTITUDE_DEG = -0.5667;

function computePlanetTable(date) {
    const jd = JulianDateFromUnixTime(date.getTime());
    const observerLat = latitude * Math.PI / 180;
    const observerLon = longitude * Math.PI / 180;
    const observerLonMeeus = -observerLon;
    
    const planetTableBody = document.getElementById("planetTableBody");
    planetTableBody.innerHTML = "";

    // Compute positions for all planets using short series only
    const planetPositions = [];
    const earthPos = computePlanetShort(2, jd); // Earth position

    // Process each planet
    for (let i = 0; i < data1800to2050.length; i++) {
        if (i === 2) continue; // Skip Earth

        const planetPos = computePlanetShort(i, jd);
        const geocentricPos = sub(planetPos, earthPos);
        const [ra, dec] = xyzToRaDec(geocentricPos);
        
        // Convert to alt/az
        const [az, alt] = raDecToAltAz(ra, dec, observerLat, observerLon, jd);

        // Compute rise/transit/set times in UTC hours, then format as local time
        const [transit, rise, set] = getRiseTransitSet(
            jd,
            observerLat,
            observerLonMeeus,
            ra,
            dec,
            PLANET_EVENT_ALTITUDE_DEG
        );
        
        // Create table row
        const row = planetTableBody.insertRow();
        row.innerHTML = `
            <td class="planet-name">${planetNames[i]}</td>
            <td class="ra">${formatRA(ra)}</td>
            <td class="dec">${formatDec(dec)}</td>
            <td class="altitude">${formatAltitude(alt)}</td>
            <td class="azimuth">${formatAzimuth(az)}</td>
            <td class="rise">${formatEventTime(rise, date)}</td>
            <td class="transit">${formatEventTime(transit, date)}</td>
            <td class="set">${formatEventTime(set, date)}</td>
        `;
    }
}

function sub(a, b) {
    let temp = new Array();
    for (let i = 0; i < a.length; i++) {
        temp[i] = a[i] - b[i];
    }
    return temp;
}

function formatRA(radians) {
    let hours = radians * 12 / Math.PI;
    hours = ((hours % 24) + 24) % 24;
    let totalMinutes = Math.round(hours * 60);
    if (totalMinutes >= 24 * 60) totalMinutes = 0;

    const hh = Math.floor(totalMinutes / 60);
    const mm = totalMinutes % 60;
    return `${String(hh).padStart(2, '0')}h ${String(mm).padStart(2, '0')}m`;
}

function formatDec(radians) {
    const degrees = radians * 180 / Math.PI;
    return formatSignedDegreesToMinute(degrees);
}

function formatAltitude(radians) {
    const degrees = radians * 180 / Math.PI;
    return formatSignedDegreesToMinute(degrees);
}

function formatAzimuth(radians) {
    let degrees = radians * 180 / Math.PI;
    degrees = ((degrees % 360) + 360) % 360;
    let totalMinutes = Math.round(degrees * 60);
    if (totalMinutes >= 360 * 60) totalMinutes = 0;

    const deg = Math.floor(totalMinutes / 60);
    const min = totalMinutes % 60;
    return `${String(deg).padStart(3, '0')}&#176; ${String(min).padStart(2, '0')}'`;
}

function formatSignedDegreesToMinute(degrees) {
    const sign = degrees < 0 ? '-' : '+';
    const absDegrees = Math.abs(degrees);
    const totalMinutes = Math.round(absDegrees * 60);
    const deg = Math.floor(totalMinutes / 60);
    const min = totalMinutes % 60;

    return `${sign}${String(deg).padStart(2, '0')}&#176; ${String(min).padStart(2, '0')}'`;
}

function formatEventTime(hours, date) {
    if (!Number.isFinite(hours)) return '--';
    let d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0));
    d = new Date(d.getTime() + hours * 3600000);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}
