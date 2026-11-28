/**
 * Complete indoor map data for Shah & Anchor College (Floors 1 to 7).
 *
 * Coordinate system: SVG viewBox 0..1000 (width) by 0..620 (height).
 * Scale: 20 SVG units = 1 meter (building interior ~44.5m x 25.5m).
 *
 * Every floor shares the same outer structure, corridors, 3 staircases,
 * and 3 lifts, while rooms vary per floor based on the actual floor plans.
 */

const MAP_CONFIG = {
  width: 1000,
  height: 620,
  unitsPerMeter: 20,
  stepLengthMeters: 0.72,
  walkingSpeedMps: 1.2,
  // Building orientation: top of the map points North (0 deg) in this model.
  northOffsetDeg: 0
};

// Shared architectural zones (drawn on every floor background)
const SHARED_ZONES = {
  balcony: { x: 20, y: 20, w: 960, h: 580, innerX: 55, innerY: 55, innerW: 890, innerH: 510 },
  shaft: { x: 300, y: 255, w: 85, h: 75, label: "OPEN SHAFT" },
  corridors: [
    // West vertical corridor
    { x: 195, y: 55, w: 40, h: 360, label: "CORRIDOR", vertical: true },
    // Center-left vertical corridor
    { x: 385, y: 55, w: 40, h: 190, label: "CORRIDOR", vertical: true },
    // Upper horizontal corridor
    { x: 385, y: 245, w: 390, h: 35, label: "CORRIDOR", vertical: false },
    // East vertical corridor
    { x: 740, y: 245, w: 35, h: 170, label: "CORRIDOR", vertical: true },
    // Lower horizontal corridor
    { x: 195, y: 415, w: 750, h: 35, label: "CORRIDOR", vertical: false },
    // Main lift vestibule
    { x: 235, y: 325, w: 65, h: 90, label: "", vertical: false },
    { x: 235, y: 375, w: 150, h: 40, label: "", vertical: false },
    // North-East lift/washroom lobby
    { x: 615, y: 115, w: 40, h: 130, label: "", vertical: false }
  ],
  stairs: [
    { idKey: "STAIR-WEST", name: "West Staircase", x: 55, y: 295, w: 140, h: 45, nodeId: "C-W3" },
    { idKey: "STAIR-MAIN", name: "Central Staircase", x: 410, y: 450, w: 90, h: 115, nodeId: "C-L2" },
    { idKey: "STAIR-NE", name: "North-East Staircase", x: 615, y: 55, w: 50, h: 40, nodeId: "C-NE" }
  ],
  lifts: [
    { idKey: "LIFT-WEST", name: "West Lift", x: 245, y: 380, w: 38, h: 32, nodeId: "C-L1" },
    { idKey: "LIFT-MID", name: "Middle Lift", x: 302, y: 380, w: 38, h: 32, nodeId: "C-L1" },
    { idKey: "LIFT-NE", name: "North-East Lift", x: 615, y: 95, w: 50, h: 25, nodeId: "C-NE" }
  ]
};

/**
 * Helper to create a room definition cleanly.
 * doorSide attaches the room's routing node to the nearest corridor node.
 */
function room(id, number, name, category, x, y, w, h, doorX, doorY, connectTo) {
  return {
    id,
    number,
    name,
    category,
    x,
    y,
    w,
    h,
    doorX,
    doorY,
    connectTo
  };
}

const FLOORS = [
  {
    number: 1,
    shortLabel: "Floor 1",
    name: "First Floor",
    summary: "Administrative offices, Examination Centre, Computer Centre I, Placement & Labs.",
    rooms: [
      room("F1-120", "120", "Lab 120", "lab", 55, 55, 140, 120, 195, 115, "C-W1"),
      room("F1-121", "121", "Lab 121", "lab", 55, 175, 140, 120, 195, 225, "C-W2"),
      room("F1-122", "122", "Examination Centre 122", "office", 55, 340, 140, 225, 195, 432, "C-WL"),
      room("F1-119", "119", "Class Room 119", "classroom", 235, 55, 150, 100, 235, 115, "C-W1"),
      room("F1-118", "118", "Girls Common Room 118", "facility", 235, 155, 150, 100, 235, 210, "C-W2"),
      room("F1-117", "117", "Male Washroom 117", "washroom", 235, 255, 65, 75, 268, 330, "C-LIFT"),
      room("F1-116", "116", "Female Washroom 116", "washroom", 300, 330, 85, 45, 342, 375, "C-LIFT"),
      room("F1-123", "123", "Computer Centre - I", "lab", 425, 55, 190, 190, 520, 245, "C-U2"),
      room("F1-111", "111", "Male Washroom 111", "washroom", 665, 55, 110, 90, 665, 115, "C-NE"),
      room("F1-112", "112", "Estate Manager", "office", 655, 145, 120, 100, 655, 195, "C-NE"),
      room("F1-108", "108", "Lab 108", "lab", 775, 55, 170, 225, 775, 240, "C-U4"),
      room("F1-107", "107", "Class Room 107", "classroom", 775, 280, 170, 135, 775, 350, "C-E1"),
      room("F1-115", "115", "Placement Room 115", "office", 385, 280, 115, 135, 442, 415, "C-L2"),
      room("F1-114", "114", "Principal's Office", "office", 500, 280, 125, 135, 562, 415, "C-L3"),
      room("F1-113", "113", "Board Room 113", "office", 625, 280, 115, 135, 682, 415, "C-L3"),
      room("F1-101", "101", "Lab 101", "lab", 195, 450, 145, 115, 268, 450, "C-L1"),
      room("F1-102", "102", "Meeting Room 102", "office", 340, 450, 70, 115, 375, 450, "C-L2"),
      room("F1-103", "103", "Administrative Office", "office", 500, 450, 275, 115, 635, 450, "C-L3"),
      room("F1-VIS", "VR", "Visitor's Room", "office", 500, 450, 70, 50, 535, 450, "C-L2"),
      room("F1-106", "106", "Class Room 106", "classroom", 775, 450, 170, 115, 845, 450, "C-L5")
    ]
  },
  {
    number: 2,
    shortLabel: "Floor 2",
    name: "Second Floor",
    summary: "Labs 201–224, Classrooms 206–221, Staff Rooms, Stairs & Lifts.",
    rooms: [
      room("F2-220", "220", "Class Room 220", "classroom", 55, 55, 140, 120, 195, 115, "C-W1"),
      room("F2-221", "221", "Class Room 221", "classroom", 55, 175, 140, 120, 195, 225, "C-W2"),
      room("F2-222", "222", "Staff Room 222", "office", 55, 340, 140, 75, 195, 378, "C-WL"),
      room("F2-219", "219", "Lab 219", "lab", 235, 55, 150, 100, 235, 115, "C-W1"),
      room("F2-218", "218", "Lab 218", "lab", 235, 155, 150, 100, 235, 210, "C-W2"),
      room("F2-217", "217", "Male Washroom 217", "washroom", 235, 255, 65, 75, 268, 330, "C-LIFT"),
      room("F2-216", "216", "Female Washroom 216", "washroom", 300, 330, 85, 45, 342, 375, "C-LIFT"),
      room("F2-223", "223", "Lab 223", "lab", 425, 55, 95, 190, 472, 245, "C-U2"),
      room("F2-224", "224", "Lab 224", "lab", 520, 55, 95, 190, 567, 245, "C-U2"),
      room("F2-211", "211", "Male Washroom 211", "washroom", 665, 55, 55, 90, 665, 115, "C-NE"),
      room("F2-210", "210", "Female Washroom 210", "washroom", 720, 55, 55, 90, 665, 130, "C-NE"),
      room("F2-212", "212", "Staff Room 212", "office", 655, 145, 120, 100, 655, 195, "C-NE"),
      room("F2-208", "208", "Lab 208", "lab", 775, 55, 170, 225, 775, 240, "C-U4"),
      room("F2-207", "207", "Class Room 207", "classroom", 775, 280, 170, 135, 775, 350, "C-E1"),
      room("F2-215", "215", "Lab 215", "lab", 385, 280, 115, 135, 442, 415, "C-L2"),
      room("F2-214", "214", "Lab 214", "lab", 500, 280, 125, 135, 562, 415, "C-L3"),
      room("F2-213", "213", "Class Room 213", "classroom", 625, 280, 115, 135, 682, 415, "C-L3"),
      room("F2-201", "201", "Lab 201", "lab", 55, 450, 165, 115, 195, 450, "C-WL"),
      room("F2-202", "202", "Lab 202", "lab", 220, 450, 190, 115, 315, 450, "C-L1"),
      room("F2-203", "203", "Lab 203", "lab", 500, 450, 115, 115, 558, 450, "C-L3"),
      room("F2-204", "204", "Lab 204", "lab", 615, 450, 105, 115, 668, 450, "C-L3"),
      room("F2-205", "205", "Staff Room 205", "office", 720, 450, 55, 115, 748, 450, "C-L4"),
      room("F2-206", "206", "Class Room 206", "classroom", 775, 450, 170, 115, 845, 450, "C-L5")
    ]
  },
  {
    number: 3,
    shortLabel: "Floor 3",
    name: "Third Floor",
    summary: "Computer Centre II, AI HOD, ECS HOD / Dean Acad, Boys Common Room & Tutorial Room.",
    rooms: [
      room("F3-320", "320", "Lab 320", "lab", 55, 55, 140, 105, 195, 105, "C-W1"),
      room("F3-321", "321", "Lab 321", "lab", 55, 160, 140, 95, 195, 205, "C-W2"),
      room("F3-321A", "321A", "AI HOD 321A", "office", 55, 255, 140, 40, 195, 275, "C-W2"),
      room("F3-322", "322", "ECS HOD / Dean Acad", "office", 55, 340, 140, 75, 195, 378, "C-WL"),
      room("F3-319", "319", "Class Room 319", "classroom", 235, 55, 150, 100, 235, 115, "C-W1"),
      room("F3-318", "318", "Lab 318", "lab", 235, 155, 150, 100, 235, 210, "C-W2"),
      room("F3-317", "317", "Male Washroom 317", "washroom", 235, 255, 65, 75, 268, 330, "C-LIFT"),
      room("F3-316", "316", "Female Washroom 316", "washroom", 300, 330, 85, 45, 342, 375, "C-LIFT"),
      room("F3-323", "323", "Computer Centre - II", "lab", 425, 55, 190, 190, 520, 245, "C-U2"),
      room("F3-311", "311", "Male Washroom 311", "washroom", 665, 55, 55, 90, 665, 115, "C-NE"),
      room("F3-310", "310", "Female Washroom 310", "washroom", 720, 55, 55, 90, 665, 130, "C-NE"),
      room("F3-312", "312", "Staff Room 312", "office", 655, 145, 120, 100, 655, 195, "C-NE"),
      room("F3-309", "309", "Boys Common Room 309", "facility", 775, 55, 170, 115, 775, 115, "C-U4"),
      room("F3-308", "308", "Tutorial Room 308", "classroom", 775, 170, 170, 110, 775, 225, "C-U4"),
      room("F3-307", "307", "Class Room 307", "classroom", 775, 280, 170, 135, 775, 350, "C-E1"),
      room("F3-315", "315", "Lab 315", "lab", 385, 280, 115, 135, 442, 415, "C-L2"),
      room("F3-314", "314", "Lab 314", "lab", 500, 280, 125, 135, 562, 415, "C-L3"),
      room("F3-313", "313", "Lab 313", "lab", 625, 280, 115, 135, 682, 415, "C-L3"),
      room("F3-301", "301", "Lab 301", "lab", 55, 450, 145, 115, 195, 450, "C-WL"),
      room("F3-302A", "302A", "Staff Room 302A", "office", 200, 450, 50, 115, 225, 450, "C-WL"),
      room("F3-302", "302", "Class Room 302", "classroom", 250, 450, 160, 115, 330, 450, "C-L1"),
      room("F3-303", "303", "Lab 303", "lab", 500, 450, 115, 115, 558, 450, "C-L3"),
      room("F3-304", "304", "Lab 304", "lab", 615, 450, 105, 115, 668, 450, "C-L3"),
      room("F3-305", "305", "Staff Room 305", "office", 720, 450, 55, 115, 748, 450, "C-L4"),
      room("F3-306", "306", "Class Room 306", "classroom", 775, 450, 170, 115, 845, 450, "C-L5")
    ]
  },
  {
    number: 4,
    shortLabel: "Floor 4",
    name: "Fourth Floor",
    summary: "Library (403), Library Stack Room, Seminar Hall, TPO Office & CS HOD.",
    rooms: [
      room("F4-420A", "420A", "CS HOD 420A", "office", 55, 55, 140, 45, 195, 78, "C-W1"),
      room("F4-420", "420", "Lab 420", "lab", 55, 100, 140, 195, 195, 185, "C-W2"),
      room("F4-422", "422", "Lab 422", "lab", 55, 340, 140, 75, 195, 378, "C-WL"),
      room("F4-419", "419", "Lab 419", "lab", 235, 55, 150, 100, 235, 115, "C-W1"),
      room("F4-418", "418", "Lab 418", "lab", 235, 155, 150, 100, 235, 210, "C-W2"),
      room("F4-417", "417", "Male Washroom 417", "washroom", 235, 255, 65, 75, 268, 330, "C-LIFT"),
      room("F4-416", "416", "Female Washroom 416", "washroom", 300, 330, 85, 45, 342, 375, "C-LIFT"),
      room("F4-423", "423", "Seminar Hall 423", "facility", 425, 55, 190, 190, 520, 245, "C-U2"),
      room("F4-411", "411", "Male Washroom 411", "washroom", 665, 55, 55, 90, 665, 115, "C-NE"),
      room("F4-410", "410", "Female Washroom 410", "washroom", 720, 55, 55, 90, 665, 130, "C-NE"),
      room("F4-412", "412", "TPO Office 412", "office", 655, 145, 120, 100, 655, 195, "C-NE"),
      room("F4-408", "408", "Library Stack Room", "facility", 775, 55, 170, 225, 775, 240, "C-U4"),
      room("F4-415", "415", "Lab 415", "lab", 385, 280, 115, 135, 442, 415, "C-L2"),
      room("F4-403", "403", "Library", "facility", 500, 280, 445, 285, 500, 432, "C-L2"),
      room("F4-401", "401", "Class Room 401", "classroom", 55, 450, 170, 115, 195, 450, "C-WL"),
      room("F4-402", "402", "Lab 402", "lab", 225, 450, 185, 115, 315, 450, "C-L1")
    ]
  },
  {
    number: 5,
    shortLabel: "Floor 5",
    name: "Fifth Floor",
    summary: "IT HOD, Dept Office 512, PG Class Room, Classrooms & Labs.",
    rooms: [
      room("F5-520", "520", "Lab 520", "lab", 55, 55, 140, 105, 195, 105, "C-W1"),
      room("F5-521", "521", "Lab 521", "lab", 55, 160, 140, 95, 195, 205, "C-W2"),
      room("F5-521A", "521A", "IT HOD 521A", "office", 55, 255, 140, 40, 195, 275, "C-W2"),
      room("F5-522", "522", "Staff Room 522", "office", 55, 340, 140, 75, 195, 378, "C-WL"),
      room("F5-519", "519", "Class Room 519", "classroom", 235, 55, 150, 100, 235, 115, "C-W1"),
      room("F5-518", "518", "Lab 518", "lab", 235, 155, 150, 100, 235, 210, "C-W2"),
      room("F5-517", "517", "Male Washroom 517", "washroom", 235, 255, 65, 75, 268, 330, "C-LIFT"),
      room("F5-516", "516", "Female Washroom 516", "washroom", 300, 330, 85, 45, 342, 375, "C-LIFT"),
      room("F5-523", "523", "Lab 523", "lab", 425, 55, 95, 190, 472, 245, "C-U2"),
      room("F5-524", "524", "Lab 524", "lab", 520, 55, 95, 190, 567, 245, "C-U2"),
      room("F5-511", "511", "Male Washroom 511", "washroom", 665, 55, 55, 90, 665, 115, "C-NE"),
      room("F5-510", "510", "Female Washroom 510", "washroom", 720, 55, 55, 90, 665, 130, "C-NE"),
      room("F5-512", "512", "Dept Office 512", "office", 655, 145, 120, 100, 655, 195, "C-NE"),
      room("F5-509", "509", "Class Room 509", "classroom", 775, 55, 170, 115, 775, 115, "C-U4"),
      room("F5-508", "508", "PG Class Room 508", "classroom", 775, 170, 170, 110, 775, 225, "C-U4"),
      room("F5-507", "507", "Class Room 507", "classroom", 775, 280, 170, 135, 775, 350, "C-E1"),
      room("F5-515", "515", "Class Room 515", "classroom", 385, 280, 115, 135, 442, 415, "C-L2"),
      room("F5-514", "514", "Class Room 514", "classroom", 500, 280, 125, 135, 562, 415, "C-L3"),
      room("F5-513", "513", "Class Room 513", "classroom", 625, 280, 115, 135, 682, 415, "C-L3"),
      room("F5-501", "501", "Lab 501", "lab", 55, 450, 145, 115, 195, 450, "C-WL"),
      room("F5-502A", "502A", "Staff Room 502A", "office", 200, 450, 50, 115, 225, 450, "C-WL"),
      room("F5-502", "502", "Class Room 502", "classroom", 250, 450, 160, 115, 330, 450, "C-L1"),
      room("F5-503", "503", "Lab 503", "lab", 500, 450, 115, 115, 558, 450, "C-L3"),
      room("F5-504", "504", "Lab 504", "lab", 615, 450, 105, 115, 668, 450, "C-L3"),
      room("F5-505", "505", "Staff Room 505", "office", 720, 450, 55, 115, 748, 450, "C-L4"),
      room("F5-506", "506", "Class Room 506", "classroom", 775, 450, 170, 115, 845, 450, "C-L5")
    ]
  },
  {
    number: 6,
    shortLabel: "Floor 6",
    name: "Sixth Floor",
    summary: "IDEA Labs, Computer Engineering HOD, Dean R&D, Dept Office & Labs.",
    rooms: [
      room("F6-620A", "620A", "Dean R & D 620A", "office", 55, 55, 140, 45, 195, 78, "C-W1"),
      room("F6-620", "620", "Lab 620", "lab", 55, 100, 140, 105, 195, 150, "C-W1"),
      room("F6-621", "621", "IDEA Lab 621", "lab", 55, 205, 140, 90, 195, 250, "C-W2"),
      room("F6-622", "622", "Staff Room 622", "office", 55, 340, 140, 75, 195, 378, "C-WL"),
      room("F6-619", "619", "Lab 619", "lab", 235, 55, 150, 85, 235, 98, "C-W1"),
      room("F6-618", "618", "Lab 618", "lab", 235, 140, 150, 75, 235, 178, "C-W2"),
      room("F6-CEHOD", "HOD-CE", "HOD Computer Engg", "office", 235, 215, 150, 40, 235, 235, "C-W2"),
      room("F6-617", "617", "Male Washroom 617", "washroom", 235, 255, 65, 75, 268, 330, "C-LIFT"),
      room("F6-616", "616", "Female Washroom 616", "washroom", 300, 330, 85, 45, 342, 375, "C-LIFT"),
      room("F6-623", "623", "Lab 623", "lab", 425, 55, 95, 190, 472, 245, "C-U2"),
      room("F6-624", "624", "Lab 624", "lab", 520, 55, 95, 190, 567, 245, "C-U2"),
      room("F6-611", "611", "Male Washroom 611", "washroom", 665, 55, 55, 90, 665, 115, "C-NE"),
      room("F6-610", "610", "Female Washroom 610", "washroom", 720, 55, 55, 90, 665, 130, "C-NE"),
      room("F6-612", "612", "Dept Office 612", "office", 655, 145, 120, 100, 655, 195, "C-NE"),
      room("F6-609", "609", "Class Room 609", "classroom", 775, 55, 170, 115, 775, 115, "C-U4"),
      room("F6-608", "608", "PG Class Room 608", "classroom", 775, 170, 170, 110, 775, 225, "C-U4"),
      room("F6-607", "607", "Class Room 607", "classroom", 775, 280, 170, 135, 775, 350, "C-E1"),
      room("F6-615", "615", "Lab 615", "lab", 385, 280, 115, 135, 442, 415, "C-L2"),
      room("F6-614", "614", "Lab 614", "lab", 500, 280, 125, 135, 562, 415, "C-L3"),
      room("F6-613", "613", "Lab 613", "lab", 625, 280, 115, 135, 682, 415, "C-L3"),
      room("F6-601", "601", "IDEA Lab 601", "lab", 55, 450, 165, 115, 195, 450, "C-WL"),
      room("F6-602", "602", "IDEA Lab 602", "lab", 220, 450, 190, 115, 315, 450, "C-L1"),
      room("F6-603", "603", "Lab 603", "lab", 500, 450, 115, 115, 558, 450, "C-L3"),
      room("F6-604", "604", "Lab 604", "lab", 615, 450, 105, 115, 668, 450, "C-L3"),
      room("F6-605", "605", "Staff Room 605", "office", 720, 450, 55, 115, 748, 450, "C-L4"),
      room("F6-606", "606", "Class Room 606", "classroom", 775, 450, 170, 115, 845, 450, "C-L5")
    ]
  },
  {
    number: 7,
    shortLabel: "Floor 7",
    name: "Seventh Floor",
    summary: "Auditorium (718), Drawing Halls I & II, Dining Room, Kitchen & Labs.",
    rooms: [
      room("F7-718", "718", "Auditorium 718", "facility", 55, 55, 330, 175, 215, 230, "C-W2"),
      room("F7-VIP", "VIP", "VIP Waiting Room", "office", 55, 230, 140, 65, 195, 260, "C-W2"),
      room("F7-722", "722", "Kitchen 722", "facility", 55, 340, 140, 75, 195, 378, "C-WL"),
      room("F7-717", "717", "Male Washroom 717", "washroom", 235, 255, 65, 75, 268, 330, "C-LIFT"),
      room("F7-716", "716", "Female Washroom 716", "washroom", 300, 330, 85, 45, 342, 375, "C-LIFT"),
      room("F7-723", "723", "Class Room 723", "classroom", 425, 55, 95, 190, 472, 245, "C-U2"),
      room("F7-724", "724", "Class Room 724", "classroom", 520, 55, 95, 190, 567, 245, "C-U2"),
      room("F7-711", "711", "Male Washroom 711", "washroom", 665, 55, 55, 90, 665, 115, "C-NE"),
      room("F7-710", "710", "Female Washroom 710", "washroom", 720, 55, 55, 90, 665, 130, "C-NE"),
      room("F7-709", "709", "Lab 709", "lab", 775, 55, 170, 115, 775, 115, "C-U4"),
      room("F7-708", "708", "Lab 708", "lab", 775, 170, 170, 110, 775, 225, "C-U4"),
      room("F7-707", "707", "Class Room 707", "classroom", 775, 280, 170, 135, 775, 350, "C-E1"),
      room("F7-715", "715", "Lab 715", "lab", 385, 280, 115, 135, 442, 415, "C-L2"),
      room("F7-714", "714", "Lab 714", "lab", 500, 280, 125, 135, 562, 415, "C-L3"),
      room("F7-713", "713", "Class Room 713", "classroom", 625, 280, 115, 135, 682, 415, "C-L3"),
      room("F7-701", "701", "Dining Room 701", "facility", 55, 450, 165, 115, 195, 450, "C-WL"),
      room("F7-702", "702", "Drawing Hall - I", "facility", 220, 450, 190, 115, 315, 450, "C-L1"),
      room("F7-703", "703", "Drawing Hall - II", "facility", 500, 450, 220, 115, 610, 450, "C-L3"),
      room("F7-705", "705", "Maintenance / Service", "office", 720, 450, 55, 115, 748, 450, "C-L4"),
      room("F7-706", "706", "Class Room 706", "classroom", 775, 450, 170, 115, 845, 450, "C-L5")
    ]
  }
];

/**
 * Builds the navigation graph (nodes + edges) across all 7 floors.
 * Corridor nodes connect horizontally/vertically on each floor;
 * Stairs and Lifts connect floor N <-> floor N+1.
 */
function buildNavigationGraph() {
  const nodes = {};
  const edges = {};

  function addNode(id, floor, x, y, type, label) {
    nodes[id] = { id, floor, x, y, type, label };
    if (!edges[id]) edges[id] = [];
  }

  function addEdge(from, to, weight, kind) {
    if (!edges[from]) edges[from] = [];
    if (!edges[to]) edges[to] = [];
    edges[from].push({ to, weight, kind });
    edges[to].push({ to: from, weight, kind });
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  const baseCorridorNodes = [
    ["C-W1", 215, 115, "West Corridor (North)"],
    ["C-W2", 215, 225, "West Corridor (Middle)"],
    ["C-W3", 215, 317, "West Corridor by West Stairs"],
    ["C-WL", 215, 432, "West & Lower Corridor Junction"],
    ["C-L1", 295, 432, "Lower Corridor (Near Lifts)"],
    ["C-LIFT", 295, 375, "Main Lift & Washroom Lobby"],
    ["C-L2", 455, 432, "Lower Corridor (Central Stairs)"],
    ["C-L3", 615, 432, "Lower Corridor (Center-East)"],
    ["C-L4", 757, 432, "Lower & East Corridor Junction"],
    ["C-L5", 845, 432, "Lower Corridor (East End)"],
    ["C-M1", 405, 115, "Center Vertical Corridor"],
    ["C-U1", 405, 262, "Upper Corridor (West End)"],
    ["C-U2", 520, 262, "Upper Corridor (Center)"],
    ["C-U3", 635, 262, "Upper Corridor (NE Lobby)"],
    ["C-U4", 757, 262, "Upper & East Corridor Junction"],
    ["C-NE", 635, 145, "North-East Lift & Stair Lobby"],
    ["C-E1", 757, 350, "East Corridor"]
  ];

  const corridorLinks = [
    ["C-W1", "C-W2"],
    ["C-W2", "C-W3"],
    ["C-W3", "C-WL"],
    ["C-WL", "C-L1"],
    ["C-L1", "C-LIFT"],
    ["C-L1", "C-L2"],
    ["C-L2", "C-L3"],
    ["C-L3", "C-L4"],
    ["C-L4", "C-L5"],
    ["C-M1", "C-U1"],
    ["C-U1", "C-U2"],
    ["C-U2", "C-U3"],
    ["C-U3", "C-U4"],
    ["C-U3", "C-NE"],
    ["C-U4", "C-E1"],
    ["C-E1", "C-L4"]
  ];

  FLOORS.forEach((floorData) => {
    const f = floorData.number;
    const prefix = `F${f}-`;

    // 1. Corridor nodes & edges
    baseCorridorNodes.forEach(([key, x, y, label]) => {
      addNode(prefix + key, f, x, y, "corridor", label);
    });

    corridorLinks.forEach(([a, b]) => {
      const idA = prefix + a;
      const idB = prefix + b;
      addEdge(idA, idB, dist(nodes[idA], nodes[idB]), "corridor");
    });

    // 2. Stairs & Lifts on this floor
    SHARED_ZONES.stairs.forEach((st) => {
      const id = prefix + st.idKey;
      const cx = st.x + st.w / 2;
      const cy = st.y + st.h / 2;
      addNode(id, f, cx, cy, "stairs", `${st.name} (Floor ${f})`);
      const linkId = prefix + st.nodeId;
      addEdge(id, linkId, dist(nodes[id], nodes[linkId]), "corridor");
    });

    SHARED_ZONES.lifts.forEach((lf) => {
      const id = prefix + lf.idKey;
      const cx = lf.x + lf.w / 2;
      const cy = lf.y + lf.h / 2;
      addNode(id, f, cx, cy, "lift", `${lf.name} (Floor ${f})`);
      const linkId = prefix + lf.nodeId;
      addEdge(id, linkId, dist(nodes[id], nodes[linkId]), "corridor");
    });

    // 3. Rooms on this floor
    floorData.rooms.forEach((rm) => {
      addNode(rm.id, f, rm.doorX, rm.doorY, "room", `${rm.name} (Floor ${f})`);
      const corridorId = prefix + rm.connectTo;
      addEdge(rm.id, corridorId, dist(nodes[rm.id], nodes[corridorId]), "corridor");
    });
  });

  // 4. Vertical connections between floors (1 <-> 2 <-> ... <-> 7)
  for (let f = 1; f < FLOORS.length; f += 1) {
    SHARED_ZONES.stairs.forEach((st) => {
      // Climbing one floor via stairs takes ~18s (equivalent ~420 SVG units effort)
      addEdge(`F${f}-${st.idKey}`, `F${f + 1}-${st.idKey}`, 420, "stairs");
    });
    SHARED_ZONES.lifts.forEach((lf) => {
      // One floor by lift takes ~7s (~180 SVG units effort)
      addEdge(`F${f}-${lf.idKey}`, `F${f + 1}-${lf.idKey}`, 180, "lift");
    });
  }

  return { nodes, edges };
}

const COLLEGE_DATA = {
  buildingName: "Shah & Anchor College",
  subtitle: "Indoor Navigator • Main Building (Floors 1–7)",
  floors: FLOORS,
  graph: buildNavigationGraph()
};

/**
 * Returns a flat list of all searchable locations (rooms + stairs + lifts).
 */
function getAllLocations() {
  const list = [];

  COLLEGE_DATA.floors.forEach((floor) => {
    floor.rooms.forEach((rm) => {
      list.push({
        id: rm.id,
        floor: floor.number,
        number: rm.number,
        name: rm.name,
        category: rm.category,
        x: rm.x + rm.w / 2,
        y: rm.y + rm.h / 2
      });
    });

    SHARED_ZONES.stairs.forEach((st) => {
      list.push({
        id: `F${floor.number}-${st.idKey}`,
        floor: floor.number,
        number: `F${floor.number}`,
        name: st.name,
        category: "connector",
        x: st.x + st.w / 2,
        y: st.y + st.h / 2
      });
    });

    SHARED_ZONES.lifts.forEach((lf) => {
      list.push({
        id: `F${floor.number}-${lf.idKey}`,
        floor: floor.number,
        number: `F${floor.number}`,
        name: lf.name,
        category: "connector",
        x: lf.x + lf.w / 2,
        y: lf.y + lf.h / 2
      });
    });
  });

  return list;
}
