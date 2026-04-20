/*
These functions are used to compute various astronomical calculations,
derived from various sources:
- Jean Meeus, Astronomical Algorithms
- P. Kenneth Seidelmann, Explanatory Supplement to the Astronomical Almanac
- Greg Miller, www.celestialprogramming.com
*/

const toRad = Math.PI / 180.0;
const toDeg = 180.0 / Math.PI;


// Floating point modulo
function fmod(f, m) {
    return f % m;
}

// Fractional part
function frac(f) {
    return f % 1.0;
}

//Corrects values to make them between 0 and 1
function constrain(v) {
    while (v < 0) { v += 1; }
    while (v > 1) { v -= 1; }
    return v;
}

function constrainAngle(d) {
    let t = d % 360;
    if (t < 0) { t += 360; }
    return t;
}

// Convert hours to HMS format
function hoursToHMS(d) {
    let sign = "+";
    if (d < 0) { sign = "-"; }
    d = Math.abs(d);
    let deg = Math.floor(d);
    d -= deg;
    d *= 60;
    let min = Math.floor(d);
    d -= min;
    d *= 60;
    let sec = d.toFixed(2);

    if (deg < 10) { deg = "0" + deg; }
    if (min < 10) { min = "0" + min; }
    if (sec < 10) { sec = "0" + sec; }

    return deg + "h " + min + "m " + sec + "s";
}

// Convert degrees to DMS format
function degreesToDMS(d){
    let sign="+";
    if(d<0){sign="-";}
    d=Math.abs(d);
    let deg=Math.floor(d);
    d-=deg;
    d*=60;
    let min=Math.floor(d);
    d-=min;
    d*=60;
    let sec=Math.round(d); // round to nearest integer (arcsecond)

    if(deg<10){deg="0"+deg;}
    if(min<10){min="0"+min;}
    if(sec<10){sec="0"+sec;}

    return sign+deg+"&#176; "+min+"' "+sec+'"';
}

// Convert degrees to HMS format
function degreesToHMS(d){
    d=d/15;
    let sign="+";
    if(d<0){sign="-";}
    d=Math.abs(d);
    let deg=Math.floor(d);
    d-=deg;
    d*=60;
    let min=Math.floor(d);
    d-=min;
    d*=60;
    let sec=Math.round(d); // round to nearest integer (arcsecond)

    if(deg<10){deg="0"+deg;}
    if(min<10){min="0"+min;}
    if(sec<10){sec="0"+sec;}

    return sign+deg+"h "+min+"m "+sec+"s";
}

// Get Julian Date from Unix time
function JulianDateFromUnixTime(t){
   //Not valid for dates before Oct 15, 1582
   return (t / 86400000) + 2440587.5;
}

// Get Unix time from Julian Date
function UnixTimeFromJulianDate(jd){
   //Not valid for dates before Oct 15, 1582
   return (jd-2440587.5)*86400000;
}

// Get Earth Rotation Angle
function earthRotationAngle(jd){
    //IERS Technical Note No. 32

    const t = jd- 2451545.0;
    const f = jd%1.0;

    let theta = 2*Math.PI * (f + 0.7790572732640 + 0.00273781191135448 * t); //eq 14
    theta%=2*Math.PI;
    if(theta<0)theta+=2*Math.PI;

    return theta;
}

// Get Greenwich Mean Sidereal Time
function greenwichMeanSiderealTime(jd){
    //"Expressions for IAU 2000 precession quantities" N. Capitaine1,P.T.Wallace2, and J. Chapront
    const t = ((jd - 2451545.0)) / 36525.0;

    let gmst=earthRotationAngle(jd)+(0.014506 + 4612.156534*t + 1.3915817*t*t - 0.00000044 *t*t*t - 0.000029956*t*t*t*t - 0.0000000368*t*t*t*t*t)/60.0/60.0*Math.PI/180.0;  //eq 42
    gmst%=2*Math.PI;
    if(gmst<0) gmst+=2*Math.PI;

    return gmst; //GMST in radians
}

//Compute Greenwich Apparent Sidereal Time (GAST) from Julian Date
function greenwichApparentSiderealTime(jd_ut, jd_tt) {
    const as2r = ((1.0 / 3600.0) * Math.PI) / 180.0;
    const gmst = greenwichMeanSiderealTime(jd_ut);
    const n = nutation1980(jd_tt);
    const T = (jd_tt - 2451545.0) / 36525;
    const ε0 = 84381.448 - 46.8150 * T - 0.00059 * T * T + 0.001813 * T * T * T; //arcsec 3.222-1 exp sup 2nd ed
    const ε = ε0 * as2r + n.deps;
    const eqeq = n.dpsi * Math.cos(ε); //3.223-1 exp sup 2nd ed
    const gast = gmst + eqeq;

    return gast //GAST in radians
}

//Get Greenwich Apparent Sidereal Time (GAST) from Julian Date
function computeGAST(jd) {

    //Use UTC in place of UT1 and Terrestrial Time as an approximation
    const gast = greenwichApparentSiderealTime(jd, jd) * 180 / Math.PI / 15.0;

    return gast; //GAST in hours
}

//Get Local Apparent Sidereal Time (LAST) from Julian Date and Longitude
function computeLAST(jd, lon) {

    const gast = computeGAST(jd);
    const last = gast + (lon / 15.0); //Convert lon to hours

    return last; //LAST in hours

}

//All input and output angles are in radians, jd is Julian Date in UTC
function raDecToAltAz(ra,dec,lat,lon,jd_ut){
    //Meeus 13.5 and 13.6, modified so West longitudes are negative and 0 is North
    const gmst=greenwichMeanSiderealTime(jd_ut);
    let localSiderealTime=(gmst+lon)%(2*Math.PI);
            
    let H=(localSiderealTime - ra);
    if(H<0){H+=2*Math.PI;}
    if(H>Math.PI){H=H-2*Math.PI;}

    let az = (Math.atan2(Math.sin(H), Math.cos(H)*Math.sin(lat) - Math.tan(dec)*Math.cos(lat)));
    let a = (Math.asin(Math.sin(lat)*Math.sin(dec) + Math.cos(lat)*Math.cos(dec)*Math.cos(H)));
    az-=Math.PI;

    if(az<0){az+=2*Math.PI;}
    return [az,a, localSiderealTime,H];
}

// Convert from Cartesian to RA/Dec
function xyzToRaDec(target){
    const x=target[0];
    const y=target[1];
    const z=target[2];

    //Convert from Cartesian to polar coordinates 
    const r=Math.sqrt(x*x+y*y+z*z);
    let l=Math.atan2(y,x);
    let t=Math.acos(z/r);

    //Make sure RA is positive, and Dec is in range +/-90
    if(l<0){l+=2*Math.PI;}
    t=.5*Math.PI-t;

    return [l,t,r];
}

/* 
Sunrise, sunset, and twilight times. From Meeus Page 101
Angles must be in radians, West longitudes is positive
for the Meeus algorithm.
Outputs are times in hours GMT (no DST)
 */

var h0 = {
    sunRiseSet: -0.8333,
    civilTwilight: -6,
    nauticalTwilight: -12,
    astronomicalTwilight: -18
};

function getSunTimes(jd, lat, lon, ra, dec, h0) {
    return getRiseTransitSet(jd, lat, lon, ra, dec, h0);
}

function getRiseTransitSet(jd, lat, lonWestPositive, ra, dec, altitudeDeg) {
    const gmst = greenwichMeanSiderealTime(Math.floor(jd) + .5) * toDeg;
    const transit = (ra * toDeg + lonWestPositive * toDeg - gmst) / 360.0;

    const cosLatCosDec = Math.cos(lat) * Math.cos(dec);
    if (Math.abs(cosLatCosDec) < 1e-12) {
        return [constrain(transit) * 24.0, NaN, NaN];
    }

    const cosH = (Math.sin(altitudeDeg * toRad) - Math.sin(lat) * Math.sin(dec)) / cosLatCosDec;
    if (cosH < -1 || cosH > 1) {
        return [constrain(transit) * 24.0, NaN, NaN];
    }

    const H0 = Math.acos(cosH) * toDeg;
    const rise = transit - (H0 / 360.0);
    const set = transit + (H0 / 360.0);

    return [constrain(transit) * 24.0, constrain(rise) * 24.0, constrain(set) * 24.0];
}

// RA and Dec of the Sun
function sunPosition(jd) {
    const toRad = Math.PI / 180.0;
    const n = jd - 2451545.0;
    let L = (280.460 + 0.9856474 * n) % 360;
    let g = ((375.528 + .9856003 * n) % 360) * toRad;
    if (L < 0) { L += 360; }
    if (g < 0) { g += Math.PI * 2.0; }

    const lamba = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * toRad;
    const beta = 0.0;
    const eps = (23.439 - 0.0000004 * n) * toRad;
    let ra = Math.atan2(Math.cos(eps) * Math.sin(lamba), Math.cos(lamba));
    const dec = Math.asin(Math.sin(eps) * Math.sin(lamba));
    if (ra < 0) { ra += Math.PI * 2; }
    return [ra / toRad / 15.0, dec / toRad];
}

/*
IAU 1980 Nutation from Explanatory Supplement to the Astronomical Almanac (1992)

Coefficients are in the order they are presented in the "Explanatory
Supplement to the Astronomical Almanac 1992", and the order used in NASA's SPICE
library, and IAU's SOFA.  So the order is kept as is for agreement with those
libraries.
*/

//Table 3.222.1
const coefficients_nut1980 = [
    [0, 0, 0, 0, 1, -171996.0, -174.2, 92025.0, 8.9],
    [0, 0, 0, 0, 2, 2062.0, 0.2, -895.0, 0.5],
    [-2, 0, 2, 0, 1, 46.0, 0.0, -24.0, 0.0],
    [2, 0, -2, 0, 0, 11.0, 0.0, 0.0, 0.0],
    [-2, 0, 2, 0, 2, -3.0, 0.0, 1.0, 0.0],
    [1, -1, 0, -1, 0, -3.0, 0.0, 0.0, 0.0],
    [0, -2, 2, -2, 1, -2.0, 0.0, 1.0, 0.0],
    [2, 0, -2, 0, 1, 1.0, 0.0, 0.0, 0.0],
    [0, 0, 2, -2, 2, -13187.0, -1.6, 5736.0, -3.1],
    [0, 1, 0, 0, 0, 1426.0, -3.4, 54.0, -0.1],
    [0, 1, 2, -2, 2, -517.0, 1.2, 224.0, -0.6],
    [0, -1, 2, -2, 2, 217.0, -0.5, -95.0, 0.3],
    [0, 0, 2, -2, 1, 129.0, 0.1, -70.0, 0.0],
    [2, 0, 0, -2, 0, 48.0, 0.0, 1.0, 0.0],
    [0, 0, 2, -2, 0, -22.0, 0.0, 0.0, 0.0],
    [0, 2, 0, 0, 0, 17.0, -0.1, 0.0, 0.0],
    [0, 1, 0, 0, 1, -15.0, 0.0, 9.0, 0.0],
    [0, 2, 2, -2, 2, -16.0, 0.1, 7.0, 0.0],
    [0, -1, 0, 0, 1, -12.0, 0.0, 6.0, 0.0],
    [-2, 0, 0, 2, 1, -6.0, 0.0, 3.0, 0.0],
    [0, -1, 2, -2, 1, -5.0, 0.0, 3.0, 0.0],
    [2, 0, 0, -2, 1, 4.0, 0.0, -2.0, 0.0],
    [0, 1, 2, -2, 1, 4.0, 0.0, -2.0, 0.0],
    [1, 0, 0, -1, 0, -4.0, 0.0, 0.0, 0.0],
    [2, 1, 0, -2, 0, 1.0, 0.0, 0.0, 0.0],
    [0, 0, -2, 2, 1, 1.0, 0.0, 0.0, 0.0],
    [0, 1, -2, 2, 0, -1.0, 0.0, 0.0, 0.0],
    [0, 1, 0, 0, 2, 1.0, 0.0, 0.0, 0.0],
    [-1, 0, 0, 1, 1, 1.0, 0.0, 0.0, 0.0],
    [0, 1, 2, -2, 0, -1.0, 0.0, 0.0, 0.0],
    [0, 0, 2, 0, 2, -2274.0, -0.2, 977.0, -0.5],
    [1, 0, 0, 0, 0, 712.0, 0.1, -7.0, 0.0],
    [0, 0, 2, 0, 1, -386.0, -0.4, 200.0, 0.0],
    [1, 0, 2, 0, 2, -301.0, 0.0, 129.0, -0.1],
    [1, 0, 0, -2, 0, -158.0, 0.0, -1.0, 0.0],
    [-1, 0, 2, 0, 2, 123.0, 0.0, -53.0, 0.0],
    [0, 0, 0, 2, 0, 63.0, 0.0, -2.0, 0.0],
    [1, 0, 0, 0, 1, 63.0, 0.1, -33.0, 0.0],
    [-1, 0, 0, 0, 1, -58.0, -0.1, 32.0, 0.0],
    [-1, 0, 2, 2, 2, -59.0, 0.0, 26.0, 0.0],
    [1, 0, 2, 0, 1, -51.0, 0.0, 27.0, 0.0],
    [0, 0, 2, 2, 2, -38.0, 0.0, 16.0, 0.0],
    [2, 0, 0, 0, 0, 29.0, 0.0, -1.0, 0.0],
    [1, 0, 2, -2, 2, 29.0, 0.0, -12.0, 0.0],
    [2, 0, 2, 0, 2, -31.0, 0.0, 13.0, 0.0],
    [0, 0, 2, 0, 0, 26.0, 0.0, -1.0, 0.0],
    [-1, 0, 2, 0, 1, 21.0, 0.0, -10.0, 0.0],
    [-1, 0, 0, 2, 1, 16.0, 0.0, -8.0, 0.0],
    [1, 0, 0, -2, 1, -13.0, 0.0, 7.0, 0.0],
    [-1, 0, 2, 2, 1, -10.0, 0.0, 5.0, 0.0],
    [1, 1, 0, -2, 0, -7.0, 0.0, 0.0, 0.0],
    [0, 1, 2, 0, 2, 7.0, 0.0, -3.0, 0.0],
    [0, -1, 2, 0, 2, -7.0, 0.0, 3.0, 0.0],
    [1, 0, 2, 2, 2, -8.0, 0.0, 3.0, 0.0],
    [1, 0, 0, 2, 0, 6.0, 0.0, 0.0, 0.0],
    [2, 0, 2, -2, 2, 6.0, 0.0, -3.0, 0.0],
    [0, 0, 0, 2, 1, -6.0, 0.0, 3.0, 0.0],
    [0, 0, 2, 2, 1, -7.0, 0.0, 3.0, 0.0],
    [1, 0, 2, -2, 1, 6.0, 0.0, -3.0, 0.0],
    [0, 0, 0, -2, 1, -5.0, 0.0, 3.0, 0.0],
    [1, -1, 0, 0, 0, 5.0, 0.0, 0.0, 0.0],
    [2, 0, 2, 0, 1, -5.0, 0.0, 3.0, 0.0],
    [0, 1, 0, -2, 0, -4.0, 0.0, 0.0, 0.0],
    [1, 0, -2, 0, 0, 4.0, 0.0, 0.0, 0.0],
    [0, 0, 0, 1, 0, -4.0, 0.0, 0.0, 0.0],
    [1, 1, 0, 0, 0, -3.0, 0.0, 0.0, 0.0],
    [1, 0, 2, 0, 0, 3.0, 0.0, 0.0, 0.0],
    [1, -1, 2, 0, 2, -3.0, 0.0, 1.0, 0.0],
    [-1, -1, 2, 2, 2, -3.0, 0.0, 1.0, 0.0],
    [-2, 0, 0, 0, 1, -2.0, 0.0, 1.0, 0.0],
    [3, 0, 2, 0, 2, -3.0, 0.0, 1.0, 0.0],
    [0, -1, 2, 2, 2, -3.0, 0.0, 1.0, 0.0],
    [1, 1, 2, 0, 2, 2.0, 0.0, -1.0, 0.0],
    [-1, 0, 2, -2, 1, -2.0, 0.0, 1.0, 0.0],
    [2, 0, 0, 0, 1, 2.0, 0.0, -1.0, 0.0],
    [1, 0, 0, 0, 2, -2.0, 0.0, 1.0, 0.0],
    [3, 0, 0, 0, 0, 2.0, 0.0, 0.0, 0.0],
    [0, 0, 2, 1, 2, 2.0, 0.0, -1.0, 0.0],
    [-1, 0, 0, 0, 2, 1.0, 0.0, -1.0, 0.0],
    [1, 0, 0, -4, 0, -1.0, 0.0, 0.0, 0.0],
    [-2, 0, 2, 2, 2, 1.0, 0.0, -1.0, 0.0],
    [-1, 0, 2, 4, 2, -2.0, 0.0, 1.0, 0.0],
    [2, 0, 0, -4, 0, -1.0, 0.0, 0.0, 0.0],
    [1, 1, 2, -2, 2, 1.0, 0.0, -1.0, 0.0],
    [1, 0, 2, 2, 1, -1.0, 0.0, 1.0, 0.0],
    [-2, 0, 2, 4, 2, -1.0, 0.0, 1.0, 0.0],
    [-1, 0, 4, 0, 2, 1.0, 0.0, 0.0, 0.0],
    [1, -1, 0, -2, 0, 1.0, 0.0, 0.0, 0.0],
    [2, 0, 2, -2, 1, 1.0, 0.0, -1.0, 0.0],
    [2, 0, 2, 2, 2, -1.0, 0.0, 0.0, 0.0],
    [1, 0, 0, 2, 1, -1.0, 0.0, 0.0, 0.0],
    [0, 0, 4, -2, 2, 1.0, 0.0, 0.0, 0.0],
    [3, 0, 2, -2, 2, 1.0, 0.0, 0.0, 0.0],
    [1, 0, 2, -2, 0, -1.0, 0.0, 0.0, 0.0],
    [0, 1, 2, 0, 1, 1.0, 0.0, 0.0, 0.0],
    [-1, -1, 0, 2, 1, 1.0, 0.0, 0.0, 0.0],
    [0, 0, -2, 0, 1, -1.0, 0.0, 0.0, 0.0],
    [0, 0, 2, -1, 2, -1.0, 0.0, 0.0, 0.0],
    [0, 1, 0, 2, 0, -1.0, 0.0, 0.0, 0.0],
    [1, 0, -2, -2, 0, -1.0, 0.0, 0.0, 0.0],
    [0, -1, 2, 0, 1, -1.0, 0.0, 0.0, 0.0],
    [1, 1, 0, -2, 1, -1.0, 0.0, 0.0, 0.0],
    [1, 0, -2, 2, 0, -1.0, 0.0, 0.0, 0.0],
    [2, 0, 0, 2, 0, 1.0, 0.0, 0.0, 0.0],
    [0, 0, 2, 4, 2, -1.0, 0.0, 0.0, 0.0],
    [0, 1, 0, 1, 0, 1.0, 0.0, 0.0, 0.0],
];

//Result in radians
function nutation1980(jd) {
    const t = (jd - 2451545.0) / 36525.0;

    const twoPI = 2 * Math.PI;
    const as2r = ((1.0 / 3600.0) * Math.PI) / 180.0;

    //Table 3.222.2
    const l = fmod((485866.733 + (715922.633 + (31.310 + 0.064 * t) * t) * t) * as2r + frac(1325.0 * t) * twoPI, twoPI);
    const lp = fmod((1287099.804 + (1292581.224 + (-0.577 - 0.012 * t) * t) * t) * as2r + frac(99.0 * t) * twoPI, twoPI);
    const F = fmod((335778.877 + (295263.137 + (-13.257 + 0.011 * t) * t) * t) * as2r + frac(1342.0 * t) * twoPI, twoPI);
    const D = fmod((1072261.307 + (1105601.328 + (-6.891 + 0.019 * t) * t) * t) * as2r + frac(1236.0 * t) * twoPI, twoPI);
    const O = fmod((450160.280 + (-482890.539 + (7.455 + 0.008 * t) * t) * t) * as2r + frac(-5.0 * t) * twoPI, twoPI);

    let deps = 0.0;
    let dpsi = 0.0;

    //eq 3.222-6
    for (let i = coefficients_nut1980.length - 1; i >= 0; i--) {
        const sumargs =
            coefficients_nut1980[i][0] * l +
            coefficients_nut1980[i][1] * lp +
            coefficients_nut1980[i][2] * F +
            coefficients_nut1980[i][3] * D +
            coefficients_nut1980[i][4] * O;

        deps += Math.cos(sumargs) * (coefficients_nut1980[i][7] + coefficients_nut1980[i][8] * t);
        dpsi += Math.sin(sumargs) * (coefficients_nut1980[i][5] + coefficients_nut1980[i][6] * t);
    }

    deps = (deps * as2r) / 10000;
    dpsi = (dpsi * as2r) / 10000;
    return { deps: deps, dpsi: dpsi };
}

// Get the illuminated fraction of the Moon's surface
function getIlluminatedFractionOfMoon(jd) {
    const toRad = Math.PI / 180.0;
    const T = (jd - 2451545) / 36525.0;

    const D = constrainAngle(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T + 1.0 / 545868.0 * T * T * T - 1.0 / 113065000.0 * T * T * T * T) * toRad; //47.2
    const M = constrainAngle(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T + 1.0 / 24490000.0 * T * T * T) * toRad; //47.3
    const Mp = constrainAngle(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T + 1.0 / 69699.0 * T * T * T - 1.0 / 14712000.0 * T * T * T * T) * toRad; //47.4

    //48.4
    const i = constrainAngle(180 - D * 180 / Math.PI - 6.289 * Math.sin(Mp) + 2.1 * Math.sin(M) - 1.274 * Math.sin(2 * D - Mp) - 0.658 * Math.sin(2 * D) - 0.214 * Math.sin(2 * Mp) - 0.11 * Math.sin(D)) * toRad;

    const k = (1 + Math.cos(i)) / 2;
    return k;
}