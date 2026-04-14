/* Global in-memory store (demo only) */
let profileData = null;

function $(id) {
  return document.getElementById(id);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function parseNumber(v) {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function formatDollars(amount) {
  if (amount === null || amount === undefined || amount === "" || Number.isNaN(amount)) return "—";
  const n = Number(amount);
  if (!Number.isFinite(n)) return "—";
  return (
    "$" +
    n.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
  );
}

function getQuarterLabel(d = new Date()) {
  const m = d.getMonth(); // 0-11
  const q = Math.floor(m / 3) + 1;
  return `Q${q} ${d.getFullYear()}`;
}

function calcAgeFromDob(isoDate) {
  if (!isoDate) return "";
  const d = new Date(isoDate + "T00:00:00");
  if (Number.isNaN(d.getTime())) return "";
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age -= 1;
  return age < 0 ? "" : age;
}

function clearErrors() {
  document.querySelectorAll(".field-error").forEach((el) => (el.textContent = ""));
}

function setFieldError(fieldId, msg) {
  const el = document.querySelector(`.field-error[data-error-for="${fieldId}"]`);
  if (el) el.textContent = msg;
}

function requireValue(fieldId, label) {
  const el = $(fieldId);
  const v = el ? String(el.value ?? "").trim() : "";
  if (!v) {
    setFieldError(fieldId, `${label} is required.`);
    return false;
  }
  return true;
}

function requirePattern(fieldId, label, regex, msg) {
  const el = $(fieldId);
  const v = el ? String(el.value ?? "").trim() : "";
  if (!v) {
    setFieldError(fieldId, `${label} is required.`);
    return false;
  }
  if (!regex.test(v)) {
    setFieldError(fieldId, msg);
    return false;
  }
  return true;
}

/* Screen 1 dynamic rows */
function retirementRowTemplate(idx) {
  return `
    <div class="row row-3" data-row="retirement" data-idx="${idx}">
      <div class="field">
        <label>Account Type</label>
        <select class="ret-type">
          <option>IRA</option>
          <option>Roth IRA</option>
          <option>401K</option>
          <option>Pension</option>
        </select>
      </div>
      <div class="field">
        <label>Last 4 of Account #</label>
        <input class="ret-last4" type="text" maxlength="4" pattern="[0-9]{4}" inputmode="numeric" />
      </div>
      <div class="field">
        <label>Assigned To</label>
        <select class="ret-assigned">
          <option value="client1">Client 1</option>
          <option value="client2">Client 2</option>
        </select>
      </div>
      <div class="field">
        <button class="btn-danger ret-remove" type="button">✕ Remove</button>
      </div>
    </div>
  `;
}

function nonRetirementRowTemplate(idx) {
  return `
    <div class="row row-2" data-row="nonretirement" data-idx="${idx}">
      <div class="field">
        <label>Account Type</label>
        <select class="nr-type">
          <option>Brokerage</option>
          <option>Joint Brokerage</option>
          <option>Checking</option>
          <option>Savings</option>
        </select>
      </div>
      <div class="field">
        <label>Last 4 of Account #</label>
        <input class="nr-last4" type="text" maxlength="4" pattern="[0-9]{4}" inputmode="numeric" />
      </div>
      <div class="field">
        <button class="btn-danger nr-remove" type="button">✕ Remove</button>
      </div>
    </div>
  `;
}

function liabilityRowTemplate(idx) {
  return `
    <div class="row row-liability" data-row="liability" data-idx="${idx}">
      <div class="field">
        <label>Liability Type</label>
        <select class="liab-type">
          <option>Mortgage</option>
          <option>Auto Loan</option>
          <option>Personal Loan</option>
          <option>Other</option>
        </select>
      </div>
      <div class="field">
        <label>Last 4 of Account #</label>
        <input class="liab-last4" type="text" maxlength="4" pattern="[0-9]{4}" inputmode="numeric" />
      </div>
      <div class="field">
        <label>Interest Rate %</label>
        <input class="liab-rate" type="number" inputmode="decimal" placeholder="3.5" />
      </div>
      <div class="field">
        <button class="btn-danger liab-remove" type="button">✕ Remove</button>
      </div>
    </div>
  `;
}

function updateAssignedToClient2Enabled() {
  const hasSpouse = $("has_spouse").checked;
  document.querySelectorAll(".ret-assigned").forEach((sel) => {
    const opt2 = sel.querySelector('option[value="client2"]');
    if (opt2) opt2.disabled = !hasSpouse;
    if (!hasSpouse && sel.value === "client2") sel.value = "client1";
  });
}

function ensureMinRows() {
  if ($("retirement-rows").children.length === 0) addRetirementRow();
  if ($("nonretirement-rows").children.length === 0) addNonRetirementRow();
}

function addRetirementRow() {
  const idx = Date.now();
  $("retirement-rows").insertAdjacentHTML("beforeend", retirementRowTemplate(idx));
  updateAssignedToClient2Enabled();
}

function addNonRetirementRow() {
  const idx = Date.now();
  $("nonretirement-rows").insertAdjacentHTML("beforeend", nonRetirementRowTemplate(idx));
}

function addLiabilityRow() {
  const idx = Date.now();
  $("liability-rows").insertAdjacentHTML("beforeend", liabilityRowTemplate(idx));
}

function updateScreen1Preview() {
  const salary = parseNumber($("monthly_salary").value) ?? 0;
  const budget = parseNumber($("monthly_expense_budget").value) ?? 0;
  const deduct = parseNumber($("insurance_deductibles").value) ?? 0;

  const excess = salary - budget;
  const target = 6 * budget + deduct;

  $("preview-excess").textContent = formatDollars(excess);
  $("preview-target").textContent = formatDollars(target);
}

/* Screen 2 builder + live calculations */
function buildScreen2(pd) {
  $("screen2-client").textContent = pd.has_spouse
    ? `${pd.client1_first_name} ${pd.client1_last_name} & ${pd.client2_first_name} ${pd.client2_last_name}`
    : `${pd.client1_first_name} ${pd.client1_last_name}`;

  $("screen2-quarter").textContent = `Quarterly Report — ${getQuarterLabel()}`;

  $("s2_inflow").value = pd.monthly_salary ?? "";
  $("s2_outflow").value = pd.monthly_expense_budget ?? "";

  $("private_reserve_balance").value = "";

  // Retirement balances
  const retWrap = $("s2-retirement");
  retWrap.innerHTML = "";
  pd.retirement_accounts.forEach((a, i) => {
    const who = a.assigned_to === "client2" ? "Client 2" : "Client 1";
    const label = `${who} — ${a.type} ••••${a.last4 || "—"}`;
    retWrap.insertAdjacentHTML(
      "beforeend",
      `
      <div class="s2-row" data-s2-row="retirement" data-index="${i}">
        <div class="s2-label">${escapeHtml(label)}</div>
        <div class="field">
          <label>Current Balance ($)</label>
          <input class="s2-balance" type="number" inputmode="decimal" required />
        </div>
        <div class="field">
          <label>Cash Balance ($)</label>
          <input class="s2-cash" type="number" inputmode="decimal" placeholder="0" />
        </div>
      </div>
      `
    );
  });

  // Non-retirement balances
  const nrWrap = $("s2-nonretirement");
  nrWrap.innerHTML = "";
  pd.non_retirement_accounts.forEach((a, i) => {
    const label = `${a.type} ••••${a.last4 || "—"}`;
    nrWrap.insertAdjacentHTML(
      "beforeend",
      `
      <div class="s2-row" data-s2-row="nonretirement" data-index="${i}">
        <div class="s2-label">${escapeHtml(label)}</div>
        <div class="field">
          <label>Current Balance ($)</label>
          <input class="s2-balance" type="number" inputmode="decimal" required />
        </div>
        <div class="field">
          <label>Cash Balance ($)</label>
          <input class="s2-cash" type="number" inputmode="decimal" placeholder="0" />
        </div>
      </div>
      `
    );
  });

  // Trust
  const trustSection = $("s2-trust-section");
  const trustWrap = $("s2-trust");
  trustWrap.innerHTML = "";
  if (pd.has_trust) {
    trustSection.style.display = "block";
    const tLabel = pd.trust_label || pd.trust_address || "Trust";
    trustWrap.insertAdjacentHTML(
      "beforeend",
      `
      <div class="s2-row s2-row-single" data-s2-row="trust">
        <div class="s2-label">${escapeHtml(tLabel)}</div>
        <div class="field">
          <label>Current Zillow Value ($)</label>
          <input id="trust_value" type="number" inputmode="decimal" required />
        </div>
      </div>
      `
    );
  } else {
    trustSection.style.display = "none";
  }

  // Liabilities
  const liabSection = $("s2-liabilities-section");
  const liabWrap = $("s2-liabilities");
  liabWrap.innerHTML = "";
  if (pd.liabilities.length > 0) {
    liabSection.style.display = "block";
    pd.liabilities.forEach((l, i) => {
      const label = `${l.type} ••••${l.last4 || "—"} @ ${l.interest_rate || "—"}%`;
      liabWrap.insertAdjacentHTML(
        "beforeend",
        `
        <div class="s2-row s2-row-single" data-s2-row="liability" data-index="${i}">
          <div class="s2-label">${escapeHtml(label)}</div>
          <div class="field">
            <label>Current Balance ($)</label>
            <input class="s2-liab-balance" type="number" inputmode="decimal" required />
          </div>
        </div>
        `
      );
    });
  } else {
    liabSection.style.display = "none";
  }

  attachScreen2Listeners();
  updateLivePanel();
  updateGenerateEnabled();
}

function getScreen2DataFromInputs() {
  const inflow = parseNumber($("s2_inflow").value);
  const outflow = parseNumber($("s2_outflow").value);
  const deductibles = profileData.insurance_deductibles ?? null;
  const prBalance = parseNumber($("private_reserve_balance").value);

  const ret = profileData.retirement_accounts.map((a, i) => {
    const row = document.querySelector(`[data-s2-row="retirement"][data-index="${i}"]`);
    return {
      type: a.type,
      last4: a.last4,
      assigned_to: a.assigned_to,
      balance: parseNumber(row.querySelector(".s2-balance").value),
      cash_balance: parseNumber(row.querySelector(".s2-cash").value) ?? 0,
    };
  });

  const nr = profileData.non_retirement_accounts.map((a, i) => {
    const row = document.querySelector(`[data-s2-row="nonretirement"][data-index="${i}"]`);
    return {
      type: a.type,
      last4: a.last4,
      balance: parseNumber(row.querySelector(".s2-balance").value),
      cash_balance: parseNumber(row.querySelector(".s2-cash").value) ?? 0,
    };
  });

  let trustValue = null;
  if (profileData.has_trust) {
    const el = $("trust_value");
    trustValue = parseNumber(el ? el.value : "");
  }

  const liabilities = profileData.liabilities.map((l, i) => {
    const row = document.querySelector(`[data-s2-row="liability"][data-index="${i}"]`);
    return {
      type: l.type,
      last4: l.last4,
      interest_rate: l.interest_rate,
      balance: parseNumber(row.querySelector(".s2-liab-balance").value),
    };
  });

  return { inflow, outflow, deductibles, prBalance, ret, nr, trustValue, liabilities };
}

function updateLivePanel() {
  if (!profileData) return;

  const s2 = getScreen2DataFromInputs();

  const inflow = s2.inflow;
  const outflow = s2.outflow;
  const deductibles = parseNumber(profileData.insurance_deductibles) ?? 0;

  const excess = (inflow ?? 0) - (outflow ?? 0);
  const target = 6 * (outflow ?? 0) + deductibles;
  const prBal = s2.prBalance;

  // Mini row
  $("s2-mini-excess").textContent = `Excess this month: ${formatDollars(inflow === null || outflow === null ? null : excess)}/mo`;
  $("s2-mini-target").textContent = `Private Reserve Target: ${formatDollars(outflow === null ? null : target)}`;

  // Panel SACS
  $("p-inflow").textContent = inflow === null ? "—" : `${formatDollars(inflow)} /mo`;
  $("p-outflow").textContent = outflow === null ? "—" : `${formatDollars(outflow)} /mo`;
  $("p-excess").textContent = inflow === null || outflow === null ? "—" : `${formatDollars(excess)} /mo`;
  $("p-pr-balance").textContent = prBal === null ? "—" : formatDollars(prBal);
  $("p-pr-target").textContent = outflow === null ? "—" : formatDollars(target);

  let statusText = "—";
  if (prBal !== null && outflow !== null) {
    const onTrack = prBal >= target;
    statusText = onTrack ? "● On Track" : "⚠ Below Target";
  }
  $("p-status").textContent = statusText;

  // TCC totals
  let c1Ret = 0;
  let c2Ret = 0;
  s2.ret.forEach((a) => {
    const bal = a.balance ?? 0;
    if (a.assigned_to === "client2") c2Ret += bal;
    else c1Ret += bal;
  });

  const nrTotal = s2.nr.reduce((sum, a) => sum + (a.balance ?? 0), 0);
  const trust = profileData.has_trust ? (s2.trustValue ?? 0) : 0;
  const grand = c1Ret + c2Ret + nrTotal + trust;
  const liabTotal = s2.liabilities.reduce((sum, l) => sum + (l.balance ?? 0), 0);

  $("p-c1-ret").textContent = formatDollars(s2.ret.some((a) => a.balance === null) ? null : c1Ret);
  $("p-c2-ret").textContent = formatDollars(s2.ret.some((a) => a.balance === null) ? null : c2Ret);
  $("p-nr-total").textContent = formatDollars(s2.nr.some((a) => a.balance === null) ? null : nrTotal);
  $("p-trust").textContent = profileData.has_trust ? formatDollars(s2.trustValue) : "—";
  $("p-grand").textContent =
    s2.ret.some((a) => a.balance === null) || s2.nr.some((a) => a.balance === null) || (profileData.has_trust && s2.trustValue === null)
      ? "—"
      : formatDollars(grand);
  $("p-liab").textContent = liabilitiesRequiredFilled() ? formatDollars(liabTotal) : "—";
}

function attachScreen2Listeners() {
  const all = $("screen2").querySelectorAll("input");
  all.forEach((el) => {
    el.addEventListener("input", () => {
      updateLivePanel();
      updateGenerateEnabled();
    });
  });
}

function screen2RequiredFilled() {
  // Reserve balance required
  if ($("private_reserve_balance").value === "") return false;

  // Retirement balances required
  for (const row of document.querySelectorAll('[data-s2-row="retirement"]')) {
    const bal = row.querySelector(".s2-balance").value;
    if (bal === "") return false;
  }

  // Non-retirement balances required
  for (const row of document.querySelectorAll('[data-s2-row="nonretirement"]')) {
    const bal = row.querySelector(".s2-balance").value;
    if (bal === "") return false;
  }

  // Trust value required if trust exists
  if (profileData && profileData.has_trust) {
    const el = $("trust_value");
    if (!el || el.value === "") return false;
  }

  // Liabilities balances required if liabilities exist
  if (profileData && profileData.liabilities.length > 0) {
    for (const row of document.querySelectorAll('[data-s2-row="liability"]')) {
      const bal = row.querySelector(".s2-liab-balance").value;
      if (bal === "") return false;
    }
  }

  return true;
}

function liabilitiesRequiredFilled() {
  if (!profileData || profileData.liabilities.length === 0) return true;
  for (const row of document.querySelectorAll('[data-s2-row="liability"]')) {
    const bal = row.querySelector(".s2-liab-balance").value;
    if (bal === "") return false;
  }
  return true;
}

function updateGenerateEnabled() {
  const btn = $("generate-btn");
  btn.disabled = !screen2RequiredFilled();
}

async function generatePDF(payload) {
  const btn = $("generate-btn");
  $("error-banner").style.display = "none";
  btn.disabled = true;
  const original = btn.textContent;
  btn.textContent = "Generating...";

  try {
    const response = await fetch("/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) throw new Error("Generation failed");

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "AW_Report.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (err) {
    $("error-banner").style.display = "block";
  } finally {
    btn.textContent = original;
    updateGenerateEnabled();
  }
}

function buildPayloadForBackend() {
  const s2 = getScreen2DataFromInputs();

  return {
    // profile
    client1_first_name: profileData.client1_first_name,
    client1_last_name: profileData.client1_last_name,
    client1_dob: profileData.client1_dob,
    client1_age: profileData.client1_age,
    client1_ssn: profileData.client1_ssn,
    has_spouse: profileData.has_spouse,
    client2_first_name: profileData.client2_first_name,
    client2_last_name: profileData.client2_last_name,
    client2_dob: profileData.client2_dob,
    client2_age: profileData.client2_age,
    client2_ssn: profileData.client2_ssn,
    monthly_salary: profileData.monthly_salary,
    monthly_expense_budget: profileData.monthly_expense_budget,
    insurance_deductibles: profileData.insurance_deductibles,

    // editable on screen 2
    inflow: s2.inflow ?? 0,
    outflow: s2.outflow ?? 0,
    private_reserve_balance: s2.prBalance ?? 0,

    retirement_accounts: s2.ret.map((a) => ({
      type: a.type,
      last4: a.last4,
      assigned_to: a.assigned_to,
      balance: a.balance ?? 0,
      cash_balance: a.cash_balance ?? 0,
    })),
    non_retirement_accounts: s2.nr.map((a) => ({
      type: a.type,
      last4: a.last4,
      balance: a.balance ?? 0,
      cash_balance: a.cash_balance ?? 0,
    })),

    has_trust: profileData.has_trust,
    trust_address: profileData.trust_address,
    trust_label: profileData.trust_label,
    trust_value: profileData.has_trust ? s2.trustValue ?? 0 : 0,

    liabilities: s2.liabilities.map((l) => ({
      type: l.type,
      last4: l.last4,
      interest_rate: l.interest_rate,
      balance: l.balance ?? 0,
    })),
  };
}

function collectProfileData() {
  const hasSpouse = $("has_spouse").checked;
  const hasTrust = $("has_trust").checked;

  // retirement rows
  const retirement_accounts = Array.from(document.querySelectorAll('[data-row="retirement"]')).map((row) => ({
    type: row.querySelector(".ret-type").value,
    last4: String(row.querySelector(".ret-last4").value || "").trim(),
    assigned_to: row.querySelector(".ret-assigned").value,
  }));

  // non-retirement rows
  const non_retirement_accounts = Array.from(document.querySelectorAll('[data-row="nonretirement"]')).map((row) => ({
    type: row.querySelector(".nr-type").value,
    last4: String(row.querySelector(".nr-last4").value || "").trim(),
  }));

  // liabilities rows (optional)
  const liabilities = Array.from(document.querySelectorAll('[data-row="liability"]')).map((row) => ({
    type: row.querySelector(".liab-type").value,
    last4: String(row.querySelector(".liab-last4").value || "").trim(),
    interest_rate: parseNumber(row.querySelector(".liab-rate").value),
  }));

  return {
    client1_first_name: $("client1_first_name").value.trim(),
    client1_last_name: $("client1_last_name").value.trim(),
    client1_dob: $("client1_dob").value,
    client1_age: parseNumber($("client1_age").value),
    client1_ssn: $("client1_ssn").value.trim(),

    has_spouse: hasSpouse,
    client2_first_name: hasSpouse ? $("client2_first_name").value.trim() : "",
    client2_last_name: hasSpouse ? $("client2_last_name").value.trim() : "",
    client2_dob: hasSpouse ? $("client2_dob").value : "",
    client2_age: hasSpouse ? parseNumber($("client2_age").value) : null,
    client2_ssn: hasSpouse ? $("client2_ssn").value.trim() : "",

    monthly_salary: parseNumber($("monthly_salary").value),
    monthly_expense_budget: parseNumber($("monthly_expense_budget").value),
    insurance_deductibles: parseNumber($("insurance_deductibles").value),

    retirement_accounts,
    non_retirement_accounts,

    has_trust: hasTrust,
    trust_address: hasTrust ? $("trust_property_address").value.trim() : "",
    trust_label: hasTrust ? $("trust_property_label").value.trim() : "",

    liabilities,
  };
}

function validateScreen1() {
  clearErrors();
  let ok = true;

  ok = requireValue("client1_first_name", "Client 1 First Name") && ok;
  ok = requireValue("client1_last_name", "Client 1 Last Name") && ok;
  ok = requireValue("client1_dob", "Client 1 Date of Birth") && ok;
  ok = requireValue("client1_age", "Client 1 Age") && ok;
  ok = requirePattern("client1_ssn", "Client 1 Last 4 SSN", /^[0-9]{4}$/, "Client 1 SSN must be 4 digits.") && ok;

  if ($("has_spouse").checked) {
    ok = requireValue("client2_first_name", "Client 2 First Name") && ok;
    ok = requireValue("client2_last_name", "Client 2 Last Name") && ok;
    ok = requireValue("client2_dob", "Client 2 Date of Birth") && ok;
    ok = requireValue("client2_age", "Client 2 Age") && ok;
    ok = requirePattern("client2_ssn", "Client 2 Last 4 SSN", /^[0-9]{4}$/, "Client 2 SSN must be 4 digits.") && ok;
  }

  ok = requireValue("monthly_salary", "Monthly Take-Home Salary") && ok;
  ok = requireValue("monthly_expense_budget", "Agreed Monthly Expense Budget") && ok;
  ok = requireValue("insurance_deductibles", "Total Insurance Deductibles") && ok;

  // Require at least 1 row each (already enforced visually) and last4 must be 4 digits if provided
  const retRows = document.querySelectorAll('[data-row="retirement"]');
  if (retRows.length < 1) ok = false;
  retRows.forEach((row, idx) => {
    const last4 = String(row.querySelector(".ret-last4").value || "").trim();
    if (last4 && !/^[0-9]{4}$/.test(last4)) {
      ok = false;
      // attach to a synthetic error slot (first one used)
      row.querySelector(".ret-last4").setCustomValidity("Invalid");
    } else {
      row.querySelector(".ret-last4").setCustomValidity("");
    }
    const assigned = row.querySelector(".ret-assigned").value;
    if (assigned === "client2" && !$("has_spouse").checked) {
      row.querySelector(".ret-assigned").value = "client1";
    }
  });

  const nrRows = document.querySelectorAll('[data-row="nonretirement"]');
  if (nrRows.length < 1) ok = false;
  nrRows.forEach((row) => {
    const last4 = String(row.querySelector(".nr-last4").value || "").trim();
    if (last4 && !/^[0-9]{4}$/.test(last4)) {
      ok = false;
      row.querySelector(".nr-last4").setCustomValidity("Invalid");
    } else {
      row.querySelector(".nr-last4").setCustomValidity("");
    }
  });

  return ok;
}

function showScreen(screenId) {
  const s0 = $("screen0");
  const s1 = $("screen1");
  const s2 = $("screen2");
  const hdr = $("app-header");

  if (s0) s0.style.display = screenId === "screen0" ? "flex" : "none";
  if (s1) s1.style.display = screenId === "screen1" ? "block" : "none";
  if (s2) s2.style.display = screenId === "screen2" ? "block" : "none";
  if (hdr) hdr.style.display = screenId === "screen0" ? "none" : "flex";

  window.scrollTo({ top: 0, behavior: "instant" });
}

/* Init */
document.addEventListener("DOMContentLoaded", () => {
  // Initial rows
  ensureMinRows();

  // DOB -> Age listeners
  $("client1_dob").addEventListener("input", () => {
    const age = calcAgeFromDob($("client1_dob").value);
    if (age !== "") $("client1_age").value = age;
  });
  $("client2_dob").addEventListener("input", () => {
    const age = calcAgeFromDob($("client2_dob").value);
    if (age !== "") $("client2_age").value = age;
  });

  // Spouse toggle
  $("has_spouse").addEventListener("change", () => {
    const on = $("has_spouse").checked;
    $("client2-block").style.display = on ? "block" : "none";
    updateAssignedToClient2Enabled();
  });

  // Trust toggle
  $("has_trust").addEventListener("change", () => {
    $("trust-block").style.display = $("has_trust").checked ? "block" : "none";
  });

  // Live preview
  ["monthly_salary", "monthly_expense_budget", "insurance_deductibles"].forEach((id) => {
    $(id).addEventListener("input", updateScreen1Preview);
  });
  updateScreen1Preview();

  // Add row buttons
  $("add-retirement").addEventListener("click", addRetirementRow);
  $("add-nonretirement").addEventListener("click", addNonRetirementRow);
  $("add-liability").addEventListener("click", addLiabilityRow);

  // Row remove handlers (event delegation)
  document.body.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;

    if (t.classList.contains("ret-remove")) {
      t.closest('[data-row="retirement"]')?.remove();
      ensureMinRows();
      updateAssignedToClient2Enabled();
    }
    if (t.classList.contains("nr-remove")) {
      t.closest('[data-row="nonretirement"]')?.remove();
      ensureMinRows();
    }
    if (t.classList.contains("liab-remove")) {
      t.closest('[data-row="liability"]')?.remove();
    }
  });

  // Screen 1 submit -> Screen 2
  $("profile-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateScreen1()) return;

    profileData = collectProfileData();
    buildScreen2(profileData);
    showScreen("screen2");
  });

  // Back link
  $("back-link").addEventListener("click", (e) => {
    e.preventDefault();
    showScreen("screen1");
  });

  // Home → Screen 1
  $("home-begin").addEventListener("click", () => {
    showScreen("screen1");
  });

  // Generate PDF
  $("generate-btn").addEventListener("click", async () => {
    const payload = buildPayloadForBackend();
    await generatePDF(payload);
  });
});

