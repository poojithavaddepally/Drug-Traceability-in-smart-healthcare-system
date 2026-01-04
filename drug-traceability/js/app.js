/************************************************
 * MedChain – Advanced Drug Traceability (Frontend)
 * Blockchain behavior simulated using browser storage
 ************************************************/

/* =========================
   GLOBAL CONSTANTS
========================= */

const ROLES = {
  MANUFACTURER: "manufacturer",
  DISTRIBUTOR: "distributor",
  RETAILER: "retailer"
};

const STAGES = {
  MANUFACTURED: "Manufactured",
  DISTRIBUTED: "Distributed",
  SOLD: "Sold"
};

/* =========================
   UTILITIES
========================= */

function txHash() {
  return (
    "0x" +
    crypto.getRandomValues(new Uint32Array(1))[0].toString(16) +
    Date.now().toString(16)
  );
}

function now() {
  return new Date().toLocaleString();
}

function getStore() {
  return JSON.parse(localStorage.getItem("medchain_drugs")) || {};
}

function saveStore(data) {
  localStorage.setItem("medchain_drugs", JSON.stringify(data));
}

function currentRole() {
  return sessionStorage.getItem("role");
}

/* =========================
   AUTH & NAVIGATION
========================= */

function login() {
  const role = document.getElementById("role").value;
  const code = document.getElementById("secret").value;

  const roleCodes = {
    manufacturer: "MANU123",
    distributor: "DIST123",
    retailer: "RET123"
  };

  if (code !== roleCodes[role]) {
    alert("Invalid credentials");
    return;
  }

  sessionStorage.setItem("role", role);
  window.location.href = role + ".html";
}

function logout() {
  sessionStorage.clear();
  window.location.href = "index.html";
}

function guard(expectedRole) {
  const role = currentRole();
  if (!role || role !== expectedRole) {
    alert("Unauthorized access");
    window.location.href = "login.html";
  }
}

/* =========================
   MANUFACTURER ACTIONS
========================= */

function addDrug() {
  guard(ROLES.MANUFACTURER);

  const name = drugName.value.trim();
  const batch = batchNo.value.trim();
  const pid = productId.value.trim();

  if (!name || !batch || !pid) {
    alert("All fields are required");
    return;
  }

  const db = getStore();

  if (db[pid]) {
    alert("Drug with this Product ID already exists");
    return;
  }

  db[pid] = {
    productId: pid,
    name,
    batch,
    owner: ROLES.MANUFACTURER,
    stage: STAGES.MANUFACTURED,
    events: [
      {
        stage: STAGES.MANUFACTURED,
        actor: "Manufacturer",
        time: now(),
        tx: txHash()
      }
    ]
  };

  saveStore(db);
  alert("Drug registered and written to blockchain ledger");
}

/* =========================
   DISTRIBUTOR ACTIONS
========================= */

function sendToRetailer(pid) {
  guard(ROLES.DISTRIBUTOR);

  const db = getStore();
  const drug = db[pid];

  if (!drug) {
    alert("Invalid Product ID");
    return;
  }

  if (drug.stage !== STAGES.MANUFACTURED) {
    alert("Drug is not ready for distribution");
    return;
  }

  drug.stage = STAGES.DISTRIBUTED;
  drug.owner = ROLES.DISTRIBUTOR;
  drug.events.push({
    stage: STAGES.DISTRIBUTED,
    actor: "Distributor",
    time: now(),
    tx: txHash()
  });

  saveStore(db);
  alert("Drug transferred to retailer");
}

/* =========================
   RETAILER ACTIONS
========================= */

function markAsSold(pid) {
  guard(ROLES.RETAILER);

  const db = getStore();
  const drug = db[pid];

  if (!drug) {
    alert("Invalid Product ID");
    return;
  }

  if (drug.stage !== STAGES.DISTRIBUTED) {
    alert("Drug has not been distributed yet");
    return;
  }

  drug.stage = STAGES.SOLD;
  drug.owner = ROLES.RETAILER;
  drug.events.push({
    stage: STAGES.SOLD,
    actor: "Retailer",
    time: now(),
    tx: txHash()
  });

  saveStore(db);
  alert("Drug marked as sold (final blockchain state)");
}

/* =========================
   CONSUMER VERIFICATION
========================= */

function verifyDrug() {
  const pid = document.getElementById("pid").value.trim();
  const result = document.getElementById("result");

  const db = getStore();
  const drug = db[pid];

  if (!drug) {
    result.innerHTML = `
      <div class="status error">
        ❌ Counterfeit or Invalid Drug
      </div>`;
    return;
  }

  let timeline = drug.events
    .map(
      e => `
      <li>
        <b>${e.stage}</b> by ${e.actor}<br>
        <small>${e.time}</small><br>
        <small>Tx: ${e.tx}</small>
      </li>`
    )
    .join("");

  result.innerHTML = `
    <div class="status success">✅ Genuine Drug Verified</div>
    <p><b>Name:</b> ${drug.name}</p>
    <p><b>Batch:</b> ${drug.batch}</p>
    <p><b>Current Stage:</b> ${drug.stage}</p>
    <h4>Supply Chain Timeline</h4>
    <ul>${timeline}</ul>
  `;
}

/* =========================
   DEMO / DEV HELPERS
========================= */

function resetSystem() {
  if (confirm("Reset all blockchain data?")) {
    localStorage.removeItem("medchain_drugs");
    alert("System reset completed");
  }
}

/* =========================
   UI INITIALIZATION
========================= */

(function initUI() {
  const role = currentRole();

  // Sidebar role visibility
  document.querySelectorAll(".role-manufacturer")
    .forEach(e => e.style.display = role === ROLES.MANUFACTURER ? "block" : "none");

  document.querySelectorAll(".role-distributor")
    .forEach(e => e.style.display = role === ROLES.DISTRIBUTOR ? "block" : "none");

  document.querySelectorAll(".role-retailer")
    .forEach(e => e.style.display = role === ROLES.RETAILER ? "block" : "none");

  // Breadcrumb
  const pageMap = {
    "manufacturer.html": "Manufacturer / Register Drug",
    "distributor.html": "Distributor / Transfer Drug",
    "retailer.html": "Retailer / Final Sale",
    "verify.html": "Consumer / Verification"
  };

  const page = location.pathname.split("/").pop();
  const bc = document.getElementById("breadcrumb");

  if (bc && pageMap[page]) {
    bc.innerText = "Dashboard > " + pageMap[page];
  }
})();
