/**
 * Phone Sensors (Compass + Step Counter) & QR Landmark Check-In.
 *
 * Uses standard Web APIs when opened on a smartphone:
 * - DeviceOrientationEvent for compass heading
 * - DeviceMotionEvent for accelerometer step detection
 * Also provides desktop-friendly simulation controls so every feature can be tested anywhere.
 */

class SensorController {
  constructor({ onHeadingChange, onStepsChange, onStatusChange }) {
    this.onHeadingChange = onHeadingChange;
    this.onStepsChange = onStepsChange;
    this.onStatusChange = onStatusChange;

    this.headingDeg = 0;
    this.compassEnabled = false;
    this.stepCounterEnabled = false;
    this.stepsTaken = 0;

    // Simple step-detection state
    this.lastMagnitude = 9.8;
    this.stepCooldownMs = 340;
    this.lastStepTime = 0;
    this.filteredAccel = 9.8;

    this.handleOrientation = this.handleOrientation.bind(this);
    this.handleMotion = this.handleMotion.bind(this);
  }

  async enableCompass() {
    if (typeof DeviceOrientationEvent === "undefined") {
      this.onStatusChange("Compass sensor not available on this device. Use the test slider below.");
      return false;
    }

    // iOS 13+ requires explicit user permission
    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      try {
        const perm = await DeviceOrientationEvent.requestPermission();
        if (perm !== "granted") {
          this.onStatusChange("Compass permission was denied.");
          return false;
        }
      } catch (err) {
        this.onStatusChange("Could not request compass permission (HTTPS required on mobile).");
        return false;
      }
    }

    window.addEventListener("deviceorientationabsolute", this.handleOrientation, true);
    window.addEventListener("deviceorientation", this.handleOrientation, true);
    this.compassEnabled = true;
    this.onStatusChange("Compass listening (on laptops without a magnetometer, use the test slider).");
    return true;
  }

  handleOrientation(event) {
    let heading = null;
    if (typeof event.webkitCompassHeading === "number") {
      heading = event.webkitCompassHeading;
    } else if (event.alpha !== null && event.alpha !== undefined) {
      heading = (360 - event.alpha) % 360;
    }

    if (heading !== null && !Number.isNaN(heading)) {
      this.setHeading(Math.round(heading));
    }
  }

  setHeading(deg) {
    this.headingDeg = ((deg % 360) + 360) % 360;
    this.onHeadingChange(this.headingDeg, this.getCardinalLabel(this.headingDeg));
  }

  getCardinalLabel(deg) {
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    return dirs[Math.round(deg / 45) % 8];
  }

  async enableStepCounter() {
    if (typeof DeviceMotionEvent === "undefined") {
      this.onStatusChange("Motion sensor not available here. Use +1 Step button to test.");
      return false;
    }

    if (typeof DeviceMotionEvent.requestPermission === "function") {
      try {
        const perm = await DeviceMotionEvent.requestPermission();
        if (perm !== "granted") {
          this.onStatusChange("Motion permission was denied.");
          return false;
        }
      } catch (err) {
        this.onStatusChange("Motion sensor permission failed (HTTPS required on mobile).");
        return false;
      }
    }

    window.addEventListener("devicemotion", this.handleMotion, true);
    this.stepCounterEnabled = true;
    this.onStatusChange("Step counter active! Walk with your phone or use the test buttons.");
    return true;
  }

  handleMotion(event) {
    const acc = event.accelerationIncludingGravity;
    if (!acc || acc.x === null) return;

    const magnitude = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
    // Low-pass smooth + peak detection around walking step impulse
    this.filteredAccel = this.filteredAccel * 0.8 + magnitude * 0.2;
    const delta = magnitude - this.filteredAccel;
    const now = Date.now();

    if (delta > 1.35 && now - this.lastStepTime > this.stepCooldownMs) {
      this.lastStepTime = now;
      this.addSteps(1);
    }
    this.lastMagnitude = magnitude;
  }

  addSteps(count) {
    this.stepsTaken += count;
    const meters = Math.round(this.stepsTaken * MAP_CONFIG.stepLengthMeters);
    this.onStepsChange(this.stepsTaken, meters);
  }

  resetSteps() {
    this.stepsTaken = 0;
    this.onStepsChange(0, 0);
  }
}

/**
 * Checks URL query parameter (?loc=F2-215) for QR code landmark check-ins.
 */
function getInitialCheckInLocationId() {
  const params = new URLSearchParams(window.location.search);
  const loc = params.get("loc");
  if (loc && COLLEGE_DATA.graph.nodes[loc]) {
    return loc;
  }
  return null;
}

function buildCheckInLink(locationId) {
  const url = new URL(window.location.href);
  url.searchParams.set("loc", locationId);
  return url.toString();
}
