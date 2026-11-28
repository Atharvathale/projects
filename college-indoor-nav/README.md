# Shah & Anchor College — Indoor Navigation Website

A beginner-friendly, zero-install indoor navigation web app covering **Floors 1 to 7** of the college building.

## Project Structure

- `index.html` — Page layout (search, route planner, turn-by-turn directions, compass/steps, and map panel).
- `css/styles.css` — Responsive styling for mobile phones and desktop browsers, plus animated route lines.
- `js/data.js` — All rooms, labs, offices, washrooms, staircases, lifts, and corridor graph for Floors 1–7.
- `js/routing.js` — Dijkstra shortest-path algorithm across corridors, stairs, and lifts + turn-by-turn instructions.
- `js/map.js` — Interactive SVG floor plan renderer with zoom, pan, room click selection, and route overlay.
- `js/sensors.js` — Phone compass (`DeviceOrientation`), step counter (`DeviceMotion`), and QR `?loc=` check-in helper.
- `js/app.js` — Connects all panels together.
- `serve.ps1` — Built-in PowerShell static web server for `http://localhost:8080/`.

## Features Included

1. **Building & Floor Selection (Floors 1–7)** with interactive SVG floor plans based on the college floor boards.
2. **Search & Category Filters** across classrooms, labs, HOD/staff offices, library/halls, and washrooms.
3. **Multi-Floor Navigation** using corridors, 3 staircases, and 3 lifts with **Fastest**, **Prefer Lift**, and **Prefer Stairs** modes.
4. **Distance, Step & Time Estimates** plus clickable turn-by-turn steps.
5. **Compass, Step Tracker & QR Landmark Check-In** (`?loc=F2-215` sets "You Are Here" automatically).

## Running Locally

Run `serve.ps1` and open `http://localhost:8080/` in your browser.
