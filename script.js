// TO-DO: everything related to caching/PGA-ness

// TO-DO: everything related to local storage

// TO-DO: come up with data architecture
// one object for all leg types, with 'type' being one of the entries
// consistent spelling etc. for station/endpoint names
// user can save favourite stations, otherwise they appear as options to click while typing (autofill?), maybe sorted by frequency
// suggested attributes: (* would be used in a Viaduct import)
// - ID
// - DATE/TIME OF CREATION
// - DATE/TIME OF LAST EDIT
// - TRANSIT TYPE (e.g. trains + rail replacement buses would have train stations)
// -- HR train
// -- LR train
// -- rail replacement bus
// -- bus
// -- tram
// -- ferry
// -- plane
// -- other
// - DATE/TIME OF DEPARTURE*
// - POINT OF DEPARTURE*
// - PoD WAS INTERCHANGE? (all?)
// - PoD IS HR/LR INTERCHANGE? (hr/lr)
// - DATE/TIME OF ARRIVAL*
// - POINT OF ARRIVAL*
// - PoA WAS INTERCHANGE? (all?)
// - PoA IS HR/LR INTERCHANGE? (hr/lr)
// - DELAY IN DEPARTURE
// - DELAY IN ARRIVAL*
// - SD/LD (bus)
// - HOPPER (bus)
// - EMISSIONS (plane)
// - TUBE LINE (lr)

// INTERFACES:
// - Add leg
// - Edit leg
// - Remove leg
// - Stats

const HISTORY = {};

function addLeg(obj) {
    let id = Temporal.Now.plainDateTimeISO();    
    editLeg(id, obj);
}

function editLeg(id, obj) {
    HISTORY[id] = obj;
    saveHistory();
}

function removeLeg(id) {
    delete HISTORY[id];
    saveHistory();
}

function saveHistory() {
    localStorage.setItem("history", JSON.stringify(HISTORY));
}