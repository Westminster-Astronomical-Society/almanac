# Astronomical Almanac

This is a consolidated web application that provides astronomical information including:

- **Time Display**: Shows local time, UTC time, and Local Apparent Sidereal Time (LAST)
- **Sun Information**: Displays sunrise, sunset, and twilight times
- **Moon Phase**: Shows the current moon phase with visualization and details
- **Planetary Positions**: Provides the current positions of the planets

## Structure

The application has been consolidated from separate pages into a single-page application with tabs:

- All HTML content is in the main `index.html` file
- All JavaScript functionality is consolidated in `assets/js/almanac.js`
- The application still uses shared libraries `astro.js` and `kepler.js`

## Usage
 The rendered page can be viewed at:
 <https://westminster-astronomical-society.github.io/almanac/>

## Location

By default, the application uses the coordinates of the Blaine F. Roelke Memorial Observatory (39.6474°N, 76.9873°W), but you can use the "Get My Current Location" button to use your current location for calculations.
