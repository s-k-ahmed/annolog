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

// TO-DO: add default time options (dep time = now, arr time = dep time, actual times = scheduled times)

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
button('h1-title', goHome)

function goHome() {
    hideContainers();
    PAGES.home.forEach(x => displayCont(x.id));
    [...els('form')].forEach((x) => x.reset());
}

button('home-new-button', () => {
    hideContainers();
    displayCont('transit-options-cont');
});

button('home-history-button', () => {
    hideContainers();
    createHistory();
    displayCont('history-header-cont');
    [...legContainerEls].forEach(x => x.style.display = 'flex');
});

[...els('.transit-option-button')].forEach((x) => {
    x.addEventListener("click", () => {
        setUpDepForm();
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
        if (num == 1) setUpArrForm();
        if (num == 2) setUpDetailsForm();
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
        let forWhen = Temporal.PlainDateTime.from(forEl.value)
        forEl.value = forWhen.add({minutes: value});
    })
})

button('leg-submit-button', formHandler);

function setUpDepForm() {
    let now = Temporal.Now.plainDateTimeISO().round({smallestUnit: "minute", roundingMode: "floor"});
    el('dep-when-plan').value = now;
    el('dep-when-real').value = now;
}

function setUpArrForm() {
    el('arr-when-plan').value = el('dep-when-plan').value;
    el('arr-when-real').value = el('dep-when-real').value;
}

function setUpDetailsForm() {
    switch(el('transit-option').value) {
        case "HR":
            displayCont('trainnumber-cont');
            displayCont('line-cont');
            break;
        case "LR":
            displayCont('tubeline-cont');
            displayCont('line-cont');
            break;
        case "Plane":
            displayCont('emissions-cont');
            break;
        case "Bus":
            displayCont('hopper-cont');
            displayCont('line-cont');
            break;
        case "Tram":            
            displayCont('line-cont');
            break;
    }
}


function formHandler() {
    const legObject = {
        transitType: el('transit-option').value,
        depPoint: el('dep-point').value,
        depWhenPlan: el('dep-when-plan').value,
        depWhenReal: el('dep-when-real').value,
        depIsInterchange: el('dep-change').checked,
        arrPoint: el('arr-point').value,
        arrWhenPlan: el('arr-when-plan').value,
        arrWhenReal: el('arr-when-real').value,
        arrIsInterchange: el('arr-change').checked,
        reason: el('reason-option').value,
        isCancelled: el('cancelled').checked,
        isHopper: el('hopper').checked,
        line: el('line').value,
        tubeline: el('tubeline').value,
        trainNumber: el('trainnumber').value,
        emissions: el('emissions').value,
    }
    addNewLeg(legObject);
    goHome();
    // window.location.reload();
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
    legIDs.sort((a, b) => Temporal.PlainDateTime.compare(arrWhenRealFromId(a), arrWhenRealFromId(b)));
    legIDs.forEach((legID) => addLegGroupToHistory([legID]));
}

function createLegHistory(id, previewElement) {
    if (!HISTORY[id]) return;
    const legDepRowEl = newDiv("leg-dep-row", "leg-row");
    const legDepTimeEl = newDiv("leg-time");
    const legDepPointEl = newDiv("leg-point");
    if (HISTORY[id].depIsInterchange) {
        legDepRowEl.classList.add("leg-change-row");
        legDepTimeEl.classList.add("leg-change-time");
        legDepPointEl.classList.add("change");
    }

    const legTypeRowEl = newDiv("leg-type-row", "leg-row");
    const legTypeTimeEl = legDepTimeEl.cloneNode();
    const legTypeEl = newDiv("leg-type");
    const legDurationEl = newDiv("leg-duration");

    const legArrRowEl = newDiv("leg-arr-row", "leg-row");
    const legArrTimeEl = legDepTimeEl.cloneNode();
    const legArrPointEl = legDepPointEl.cloneNode();
    if (HISTORY[id].arrIsInterchange) {
        legArrRowEl.classList.add("leg-change-row");
        legArrTimeEl.classList.add("leg-change-time");
        legArrPointEl.classList.add("change");
    }

    const menuButtonEl = newLegEditButton(id)
    // const menuButtonEl = newLegEditButton(id)

    previewElement.append(legDepRowEl, legTypeRowEl, legArrRowEl);

    legDepRowEl.append(legDepTimeEl, legDepPointEl, menuButtonEl);
    legArrRowEl.append(legArrTimeEl, legArrPointEl);
    let depTime = temporalFromText(HISTORY[id].depWhenReal).round({smallestUnit: "minute", roundingMode: "floor"});
    let arrTime = temporalFromText(HISTORY[id].arrWhenReal).round({smallestUnit: "minute", roundingMode: "floor"});
    legDepTimeEl.append(depTime.toPlainTime().toString({smallestUnit: "minute"}));
    legArrTimeEl.append(arrTime.toPlainTime().toString({smallestUnit: "minute"}));
    legDepPointEl.append(HISTORY[id].depPoint);
    legArrPointEl.append(HISTORY[id].arrPoint);
    // legDepRowEl.appendChild(menuButtonEls[0])

    legTypeRowEl.append(legTypeTimeEl, legTypeEl, legDurationEl);
    legTypeEl.append(HISTORY[id].transitType);
    let durationString = arrTime.since(depTime).toLocaleString({style: "narrow"});
    legDurationEl.append(durationString);
}

function addLegGroupToHistory(ids) {
    // ids.sort((a, b) => arrWhenRealFromId(a) - arrWhenRealFromId(b));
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
    legDateEl.append(temporalFromText(HISTORY[ids[0]].depWhenReal).toPlainDate().toString());
    historyHeaderContEl.after(legGroupContEl);
}

function temporalFromText(text) {
    return Temporal.PlainDateTime.from(text);
}

function arrWhenRealFromId(id) {
    return temporalFromText(HISTORY[id].arrWhenReal);
}

function addNewLeg(obj) {
    let id = crypto.randomUUID();
    let timestamp = Temporal.Now.plainDateTimeISO();
    obj.id = id;
    obj.timestamp = timestamp;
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(HISTORY));
}