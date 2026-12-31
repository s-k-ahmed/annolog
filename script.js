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
// - REASON
// - SD/LD (bus)
// - HOPPER (bus)
// - EMISSIONS (plane)
// - TUBE LINE (lr)

// INTERFACES:
// - Add leg
// - Edit leg
// - Remove leg
// - Stats

// THINGS TO SAVE AS A VARIABLE RATHER THAN LOOKING THEM UP EVERY TIME:
// - endpoint names

// TO-DO: eventlistener to make the actual times = scheduled times by default once the date/time has been input

// TO-DO: autocomplete for dropdowns (start with most recent endpoint(s), for arr point don't include dep point, then go by frequency)

// TO-DO: if last leg ends in an interchange, autofill the dep-point (and have a note on the home page to the tune of "You're currently interchanging at X")

const STORAGE_KEY = "history";
const HISTORY = localStorage.getItem(STORAGE_KEY) ? JSON.parse(localStorage.getItem(STORAGE_KEY)) : {};

const PAGES = {
    home: [el('home-cont'), el('counter-cont')],
    addLegSeq: [el('transit-options-cont'), el('dep-input-cont'), el('arr-input-cont'), el('details-input-cont')]
}

const newLegFormEl = document.getElementsByTagName("form")[0];
// const dateofDepartureEl = document.getElementById("dod");
// const dateofArrivalEl = document.getElementById("doa");

const legContainerEls = document.querySelectorAll('.leg-container');
function el(id) {
    return document.getElementById(id);
}

function els(sel) {
    return document.querySelectorAll(sel);
}

[...els('.point-input')].forEach((x, i) => {
    x.addEventListener("focus", () => {
        els('.point-dropdown')[i].style.display = "block";
    })
    x.addEventListener("focusout", () => {
        els('.point-dropdown')[i].style.display = "none";
    })
});

function hideContainers() {
    [...els('.container, .heading-container')].forEach((x) => x.style.display = "none");
}

function displayCont(id) {
    el(id).style.display = 'flex';
}

function button(id, fun) {
    el(id).addEventListener("click", fun);
}

// function buttons(sel, fun) {
//     [...els(sel)].forEach((x) => {
//         x.addEventListener("click", fun)
//     })
// }

button('header-home-button', goHome);
button('h1-title', goHome);

function goHome() {
    hideContainers();
    PAGES.home.forEach(x => displayCont(x.id));
    [...els('form')].forEach((x) => x.reset());
}

button('home-new-button', () => {
    hideContainers();
    el('transit-option').removeAttribute("edit");
    displayCont('transit-options-cont');
});

button('home-history-button', goToHistory);

function goToHistory() {
    hideContainers();
    createHistory();
    displayCont('history-header-cont');
    [...legContainerEls].forEach(x => x.style.display = 'flex');
}

[...els('.transit-option-button')].forEach((x) => {
    x.addEventListener("click", () => {
        let id = el('transit-option').getAttribute("edit");
        let edit = (id != null);
        setUpDepForm(edit=edit, id=id);
        hideContainers();
        displayCont('dep-input-cont');
        let text = x.textContent;
        el('transit-option').value = text;
    });
});

[...els('.reason-option-button')].forEach((x) => {
    x.addEventListener("click", () => {
        unselectReasonOptions();
        x.setAttribute("selected", "selected");
        let text = x.textContent;
        el('reason-option').value = text;
    });
});

function unselectReasonOptions() {
    [...els('.reason-option-button')].forEach((x) => {
        if (x.getAttribute("selected") == "selected") {
            x.removeAttribute("selected")
        }
    })
}

[...els('.back-button')].forEach((x) => {
    x.addEventListener("click", () => {
        let num = null;
        PAGES.addLegSeq.forEach((page, i) => {
            if (page.contains(x)) num = i;
        })
        hideContainers();
        displayCont(PAGES.addLegSeq[num-1].id);
    })
});

[...els('.next-button')].forEach((x) => {
    x.addEventListener("click", () => {
        // TO-DO: add error handling
        let num = null;
        PAGES.addLegSeq.forEach((page, i) => {
            if (page.contains(x)) num = i;
        })
        let id = x.getAttribute("edit");
        let edit = (id != null);
        if (num == 1) setUpArrForm(edit=edit, id=id);
        if (num == 2) setUpDetailsForm(edit=edit, id=id);
        hideContainers();
        displayCont(PAGES.addLegSeq[num+1].id);
    })
});

button('other-transit-button', () => {
    displayCont('other-transit-input-cont');
});

button('other-reason-button', () => {
    unselectReasonOptions();
    displayCont('other-reason-input-cont');
});

[...els('.dropdown-option')].forEach((x) => {
    x.addEventListener("mousedown", () => {
        const forEl = el(x.getAttribute('for'));
        forEl.value = x.textContent;
        forEl.blur();
    })
});

[...els('.addtime')].forEach((x) => {
    x.addEventListener("click", () => {
        let value = parseInt(x.getAttribute('value'));
        let forEl = el(x.getAttribute('for'));
        let forWhen = addTimeZone(forEl.value);
        forEl.value = forWhen.add({minutes: value}).toPlainDateTime();
    })
})

button('leg-submit-button', () => {
    let id = el('leg-submit-button').getAttribute("edit");
    formHandler(id=id);
});

function setUpDepForm(edit=false, id=null) {
    if (edit) {
        el('dep-point').value = HISTORY[id].depPoint;
        el('dep-when-plan').value = temporalFromHistory(HISTORY[id].depWhenPlan).toPlainDateTime();
        el('dep-when-real').value = temporalFromHistory(HISTORY[id].depWhenReal).toPlainDateTime();
        el('dep-change').checked = HISTORY[id].depIsInterchange;
        el('dep-next').setAttribute("edit", id);
    } else {
        // TO-DO: does this need to be zoned?
        let now = Temporal.Now.plainDateTimeISO().round({smallestUnit: "minute", roundingMode: "floor"});
        el('dep-when-plan').value = now;
        el('dep-when-real').value = now;
        el('dep-next').removeAttribute("edit");
    }
}

function setUpArrForm(edit=false, id=null) {
    if (edit) {
        el('arr-point').value = HISTORY[id].arrPoint;
        el('arr-when-plan').value = temporalFromHistory(HISTORY[id].arrWhenPlan).toPlainDateTime();
        el('arr-when-real').value = temporalFromHistory(HISTORY[id].arrWhenReal).toPlainDateTime();
        el('arr-change').checked = HISTORY[id].arrIsInterchange;
        el('arr-next').setAttribute("edit", id);
    } else {
        el('arr-when-plan').value = el('dep-when-plan').value;
        el('arr-when-real').value = el('dep-when-real').value;
        el('arr-next').removeAttribute("edit");
    }
}

function setUpDetailsForm(edit=false, id=null) {
    [...els('.details-subcont')].forEach((x) => x.style.display = "none");
    switch(el('transit-option').value) {
        case "HR":
            displayCont('trainnumber-cont');
            displayCont('line-cont');
            break;
        case "LR":
            displayCont('city-cont');
            displayCont('tubeline-cont');
            displayCont('line-cont');
            break;
        case "Plane":
            displayCont('emissions-cont');
            break;
        case "Bus":
            displayCont('city-cont');
            displayCont('hopper-cont');
            displayCont('line-cont');
            break;
        case "Tram":            
            displayCont('city-cont');
            displayCont('line-cont');
            break;
    }
    if (edit) {
        el('reason-option').value = HISTORY[id].reason;
        let reasonButtonEl = document.querySelector(`button[value="${HISTORY[id].reason}"]`);
        reasonButtonEl = (reasonButtonEl == null) ? el('other-reason-button') : reasonButtonEl;
        reasonButtonEl.setAttribute("selected", "selected");
        el('cancelled').checked = HISTORY[id].isCancelled;
        el('city').value = (HISTORY[id].city == undefined) ? "" : HISTORY[id].city;
        el('hopper').checked = HISTORY[id].isHopper;
        el('line').value = HISTORY[id].line;
        el('tubeline').value = HISTORY[id].tubeline;
        el('trainnumber').value = HISTORY[id].trainNumber;
        el('emissions').value = HISTORY[id].emissions;
        el('leg-submit-button').setAttribute("edit", id);
    } else {
        el('leg-submit-button').removeAttribute("edit");
    }
}

function addTimeZone(datetimeValue) {
    return Temporal.PlainDateTime.from(datetimeValue).toZonedDateTime(Temporal.Now.zonedDateTimeISO());
}

function formHandler(id=null) {
    const legObject = {
        transitType: el('transit-option').value,
        depPoint: el('dep-point').value,
        depWhenPlan: addTimeZone(el('dep-when-plan').value),
        depWhenReal: addTimeZone(el('dep-when-real').value),
        depIsInterchange: el('dep-change').checked,
        arrPoint: el('arr-point').value,
        arrWhenPlan: addTimeZone(el('arr-when-plan').value),
        arrWhenReal: addTimeZone(el('arr-when-real').value),
        arrIsInterchange: el('arr-change').checked,
        reason: el('reason-option').value,
        city: el('city').value,
        isCancelled: el('cancelled').checked,
        isHopper: el('hopper').checked,
        line: el('line').value,
        tubeline: el('tubeline').value,
        trainNumber: el('trainnumber').value,
        emissions: el('emissions').value,
    }
    id = (id == null) ? generateNewID() : id;
    addNewLeg(id, legObject);
    goHome();
    // window.location.reload();
}

function generateNewID() {
    return crypto.randomUUID();
}

function checkDates(date1, date2) {

}

function isIDUnique(id) {

}

function newDiv(...classes) {
    const newDiv = document.createElement("div");
    classes.forEach(x => newDiv.classList.add(x));
    return newDiv;
}

function newLegEditButton(id) {
    const newButton = document.createElement("button");
    newButton.classList.add("leg-edit");
    const buttonImg = document.createElement("img");
    buttonImg.classList.add("menu-icon");
    buttonImg.setAttribute("src", "images/menu-vertical-svgrepo-com.svg");
    buttonImg.setAttribute("alt", "Menu");

    const dropdownMenu = newDiv("dropdown", "menu-dropdown");
    const editOption = newDiv("dropdown-option");
    const copyOption = newDiv("dropdown-option");
    const removeOption = newDiv("dropdown-option");

    editOption.setAttribute("id", `edit-${id}`);
    copyOption.setAttribute("id", `copy-${id}`);
    removeOption.setAttribute("id", `remove-${id}`);

    editOption.addEventListener("click", () => setUpDepEdit(id));
    copyOption.addEventListener("click", () => {copyLeg(id); goToHistory();});
    removeOption.addEventListener("click", () => {
        removeLeg(id);
        goToHistory();
    });

    // button(`remove-${id}`, removeLeg(id));

    newButton.setAttribute("for", id);
    dropdownMenu.setAttribute("for", id);
    editOption.setAttribute("for", id);
    copyOption.setAttribute("for", id);
    removeOption.setAttribute("for", id);

    editOption.innerText = "Edit";
    copyOption.innerText = "Copy";
    removeOption.innerText = "Remove";

    dropdownMenu.appendChild(editOption);
    dropdownMenu.appendChild(copyOption);
    dropdownMenu.appendChild(removeOption);

    newButton.appendChild(buttonImg);
    newButton.appendChild(dropdownMenu);

    newButton.addEventListener("click", () => {
        let id = newButton.getAttribute("for");
        let menu = document.querySelector(`.menu-dropdown[for="${id}"]`);
        menu.style.display = (menu.style.display == "block") ? "none" : "block";
    });

    return newButton;
}

function createHistory() {
    const legIDs = Object.keys(HISTORY);
    if (legIDs.length == 0) return;
    legIDs.forEach((legID) => {
        let leg = HISTORY[legID];
        let isZoned = /.*\]/.test(leg.arrWhenReal);
        if (!isZoned) {
            leg.depWhenPlan = addTimeZone(leg.depWhenPlan);
            leg.depWhenReal = addTimeZone(leg.depWhenReal);
            leg.arrWhenPlan = addTimeZone(leg.arrWhenPlan);
            leg.arrWhenReal = addTimeZone(leg.arrWhenReal);
        };
        saveHistory();
    });
    legIDs.sort((a, b) => Temporal.ZonedDateTime.compare(arrWhenRealFromId(a), arrWhenRealFromId(b)));
    let legGroups = [];
    let currentLegGroup = [];
    legIDs.forEach((legID) => {
        let dChange = HISTORY[legID].depIsInterchange;
        let aChange = HISTORY[legID].arrIsInterchange;

        if (!dChange) {
            if (currentLegGroup.length > 0) legGroups.push(currentLegGroup);
            currentLegGroup = [];
        }
        currentLegGroup.push(legID);
        if (!aChange) {
            legGroups.push(currentLegGroup);
            currentLegGroup = [];
        }
    });
    if (currentLegGroup.length > 0) legGroups.push(currentLegGroup);
    legGroups.forEach((group) => addLegGroupToHistory(group));
    // legIDs.forEach((legID) => addLegGroupToHistory([legID]));
}

function createLegHistory(id, previewElement) {
    if (!HISTORY[id]) return;
    const legDepRowEl = newDiv("leg-dep-row", "leg-row");
    const legDepTimeEl = newDiv("leg-time");
    const legDepPointEl = newDiv("leg-point");

    const legTypeRowEl = newDiv("leg-type-row", "leg-row");
    const legTypeTimeEl = legDepTimeEl.cloneNode();
    const legTypeEl = newDiv("leg-type");
    const legDurationEl = newDiv("leg-duration");

    const legDetailsRowEl = newDiv("leg-row", "leg-details-row");
    const legDetailsTimeEl = legDepTimeEl.cloneNode();
    const legDetailsEl = newDiv("leg-details");

    const legArrRowEl = newDiv("leg-arr-row", "leg-row");
    const legArrTimeEl = legDepTimeEl.cloneNode();
    const legArrPointEl = legDepPointEl.cloneNode();

    if (HISTORY[id].depIsInterchange) {
        legDepRowEl.classList.add("leg-change-row");
        legDepTimeEl.classList.add("leg-change-time");
        legDepPointEl.classList.add("change");
    }
    if (HISTORY[id].arrIsInterchange) {
        legArrRowEl.classList.add("leg-change-row");
        legArrTimeEl.classList.add("leg-change-time");
        legArrPointEl.classList.add("change");
    }

    const menuButtonEl = newLegEditButton(id)
    // const menuButtonEl = newLegEditButton(id)

    previewElement.append(legDepRowEl, legTypeRowEl, legDetailsRowEl, legArrRowEl);

    legDepRowEl.append(legDepTimeEl, legDepPointEl, menuButtonEl);
    legArrRowEl.append(legArrTimeEl, legArrPointEl);
    let depTime = temporalFromHistory(HISTORY[id].depWhenReal).round({smallestUnit: "minute", roundingMode: "floor"});
    let arrTime = temporalFromHistory(HISTORY[id].arrWhenReal).round({smallestUnit: "minute", roundingMode: "floor"});
    legDepTimeEl.append(depTime.withTimeZone(nowTZ()).toPlainTime().toString({smallestUnit: "minute"}));
    legArrTimeEl.append(arrTime.withTimeZone(nowTZ()).toPlainTime().toString({smallestUnit: "minute"}));
    legDepPointEl.append(HISTORY[id].depPoint);
    legArrPointEl.append(HISTORY[id].arrPoint);
    // legDepRowEl.appendChild(menuButtonEls[0])

    legTypeRowEl.append(legTypeTimeEl, legTypeEl, legDurationEl, legDetailsEl);
    legTypeEl.append(HISTORY[id].transitType);
    let durationString = arrTime.since(depTime).toLocaleString({style: "narrow"});
    legDurationEl.append(durationString);

    // legDetailsRowEl.append(legDetailsTimeEl, legDetailsEl);
    let details = [];
    ["isCancelled", "isHopper"].forEach((x, i) => HISTORY[id][x] == true ? details.push(["Cancelled", "Hopper"][i]) : null);
    ["line", "tubeline", "city", "trainNumber", "emissions", "reason"].forEach(x => HISTORY[id][x] != "" && HISTORY[id][x] != undefined ? details.push(HISTORY[id][x]) : null);
    if (details.length > 0) {
        legDetailsEl.append("(");
        details.forEach((x, i) => {
            legDetailsEl.append(x);
            if (i < details.length - 1) legDetailsEl.append(" · ");
        });
        legDetailsEl.append(")");
    }
}

function nowTZ() {
    return Temporal.Now.zonedDateTimeISO().timeZoneId;
}

function addLegGroupToHistory(ids) {
    const historyHeaderContEl = el('history-header-cont');
    const legGroupContEl = newDiv("container", "leg-container");
    legGroupContEl.style.display = 'flex';

    const legPreviewEl = newDiv("leg-preview");
    const legHeadRowEl = newDiv("leg-head-row", "leg-row");
    const legDateEl = newDiv("leg-date");

    legPreviewEl.append(legHeadRowEl);

    ids.forEach((id, i) => {
        createLegHistory(id, legPreviewEl);
        if (i < ids.length - 1) {
            const hrEl = document.createElement("hr");
            legPreviewEl.append(hrEl);
        }
    })

    legGroupContEl.append(legPreviewEl);
    legHeadRowEl.append(legDateEl);
    legDateEl.append(temporalFromHistory(HISTORY[ids[0]].depWhenReal).withTimeZone(nowTZ()).toPlainDate().toString());
    historyHeaderContEl.after(legGroupContEl);
}

function temporalFromHistory(text) {
    return Temporal.ZonedDateTime.from(text);
}

function arrWhenRealFromId(id) {
    return temporalFromHistory(HISTORY[id].arrWhenReal);
}

function addNewLeg(id, obj) {
    let timestamp = Temporal.Now.zonedDateTimeISO();
    obj.id = id;
    obj.timestamp = timestamp;
    HISTORY[id] = obj;
    saveHistory();
}

function setUpDepEdit(id) {
    el('transit-option').value = HISTORY[id].transitType;
    el('transit-option').setAttribute("edit", id);
    setUpDepForm(edit=true, id=id);
    hideContainers();
    displayCont('dep-input-cont');
}

// function editLeg(id, obj) {
//     HISTORY[id] = obj;
//     saveHistory();
// }

function removeLeg(id) {
    delete HISTORY[id];
    saveHistory();
}

function copyLeg(id) {
    let newId = generateNewID();
    addNewLeg(newId, HISTORY[id]);
}

function saveHistory() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(HISTORY));
}