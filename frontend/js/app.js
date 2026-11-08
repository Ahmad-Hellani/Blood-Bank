// frontend/js/app.js - login, sidebar, generic table/form pages driven by the PAGES config
import { api } from "./api.js";

const $ = (s) => document.querySelector(s);
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const IN =
  "mt-1 w-full rounded-lg border-2 border-gray-300 px-3 py-2 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-200";
const BTN =
  "inline-flex items-center justify-center px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 active:scale-95 transition text-white text-sm font-semibold shadow-md shadow-red-600/30 focus:outline-none focus:ring-2 focus:ring-red-300";
const BTN2 =
  "px-4 py-2 rounded-lg border-2 border-gray-300 text-sm font-medium hover:bg-gray-50 active:scale-95 transition";
const ACT =
  "px-3 py-1 rounded-md border-2 text-xs font-medium active:scale-95 transition ";
const ACT_OK =
  ACT + "border-teal-300 bg-teal-50 text-teal-700 hover:bg-teal-100";
const ACT_BAD = ACT + "border-red-300 bg-red-50 text-red-700 hover:bg-red-100";
const DANGER = /delete|cancel|discard|deactivate/i;
const WRITERS = ["Admin", "Doctor", "Nurse"];
const CARD = "bg-white rounded-2xl border-2 border-gray-200 shadow-sm";
const H = "text-xl md:text-2xl font-semibold border-l-4 border-red-600 pl-3";

// Lucide icons (24x24 stroke paths)
const ICON = {
  dashboard:
    '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  donors:
    '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  patients:
    '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  sessions:
    '<path d="m18 2 4 4"/><path d="m17 7 3-3"/><path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5"/><path d="m9 11 4 4"/><path d="m5 19-3 3"/><path d="m14 4 6 6"/>',
  units:
    '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  requests:
    '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  issues:
    '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  staff:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  audit: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  test: '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
};
const ic = (k, c = "w-5 h-5 shrink-0") =>
  `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;

// palette: teal = good, red = bad / attention, dark = in progress, gray = neutral
const TONE = {
  teal: "bg-teal-100 text-teal-700",
  red: "bg-red-600 text-white",
  soft: "bg-red-50 text-red-700 ring-1 ring-red-300",
  dark: "bg-gray-800 text-white",
  gray: "bg-gray-100 text-gray-600",
};
const COLOR = {
  ACTIVE: "teal",
  COMPLETED: "teal",
  AVAILABLE: "teal",
  FULFILLED: "teal",
  REJECTED: "red",
  DISCARDED: "red",
  CRITICAL: "red",
  DEFERRED: "soft",
  URGENT: "soft",
  PENDING: "soft",
  TESTING: "dark",
  ISSUED: "dark",
  PARTIAL: "dark",
  EXPIRED: "gray",
  CANCELLED: "gray",
  NORMAL: "gray",
};

const badge = (v) =>
  `<span class="px-2 py-0.5 rounded-full text-xs font-medium ${TONE[COLOR[v] || "gray"]}">${esc(v)}</span>`;

// one table cell: badges for status/urgency, bold red for blood type, plain text otherwise
const cell = (r, [k, , f]) =>
  k === "status" || k === "urgency"
    ? badge(r[k])
    : k === "blood_type"
      ? `<span class="font-semibold text-red-700">${esc(r[k])}</span>`
      : esc(f ? f(r) : r[k]);

let me,
  lookups,
  page,
  rows = [],
  term = "";

const bt = () => ({
  k: "blood_type_id",
  l: "Blood type",
  opts: () => lookups.blood_types.map((b) => [b.blood_type_id, b.name]),
});

// cols: [key, header, optional formatter]   fields: {k, l, t(type), opts, v(default), opt(optional), step}
const PAGES = {
  dashboard: { label: "Dashboard" },
  donors: {
    label: "Donors",
    api: "donors",
    id: "donor_id",
    search: true,
    write: WRITERS,
    del: true,
    cols: [
      ["donor_id", "ID"],
      ["full_name", "Name"],
      ["blood_type", "Type"],
      ["national_id", "National ID"],
      ["phone", "Phone"],
      ["status", "Status"],
      ["deferred_until", "Deferred until"],
      ["last_donation_date", "Last donation"],
    ],
    fields: [
      { k: "full_name", l: "Name" },
      { k: "national_id", l: "National ID" },
      {
        k: "gender",
        l: "Gender",
        opts: [
          ["M", "Male"],
          ["F", "Female"],
        ],
      },
      { k: "birth_date", l: "Birth date", t: "date" },
      bt(),
      { k: "phone", l: "Phone", opt: 1 },
      { k: "weight_kg", l: "Weight (kg)", t: "number", step: "0.1" },
    ],
  },
  patients: {
    label: "Patients",
    api: "patients",
    id: "patient_id",
    search: true,
    write: WRITERS,
    del: true,
    cols: [
      ["patient_id", "ID"],
      ["full_name", "Name"],
      ["blood_type", "Type"],
      ["national_id", "National ID"],
      ["hospital", "Hospital"],
      ["phone", "Phone"],
    ],
    fields: [
      { k: "full_name", l: "Name" },
      { k: "national_id", l: "National ID" },
      { k: "birth_date", l: "Birth date", t: "date" },
      bt(),
      { k: "phone", l: "Phone", opt: 1 },
      { k: "hospital", l: "Hospital", opt: 1 },
    ],
  },
  sessions: {
    label: "Donation Sessions",
    api: "sessions",
    write: WRITERS,
    cols: [
      ["session_id", "ID"],
      ["donor_name", "Donor"],
      ["session_date", "Date"],
      ["hemoglobin", "Hb"],
      ["volume_ml", "ml"],
      ["status", "Status"],
      ["staff_name", "Handled by"],
    ],
    fields: [
      {
        k: "donor_id",
        l: "Donor",
        opts: async () =>
          (await api("donors"))
            .filter(
              (d) =>
                d.status === "ACTIVE" ||
                d.deferred_until < new Date().toISOString().slice(0, 10),
            )
            .map((d) => [d.donor_id, `${d.full_name} (${d.blood_type})`]),
      },
      { k: "hemoglobin", l: "Hemoglobin (g/dL)", t: "number", step: "0.1" },
      { k: "volume_ml", l: "Volume (ml)", t: "number", v: 450 },
      {
        k: "status",
        l: "Result",
        opts: [
          ["COMPLETED", "Completed"],
          ["REJECTED", "Rejected"],
        ],
      },
      { k: "notes", l: "Notes", opt: 1 },
    ],
  },
  units: {
    label: "Blood Units",
    api: "units",
    cols: [
      ["unit_id", "ID"],
      ["blood_type", "Type"],
      ["collected_date", "Collected"],
      ["expiry_date", "Expires"],
      ["status", "Status"],
      ["tests_done", "Tests", (r) => `${r.tests_done}/4`],
    ],
    actions: [
      {
        l: "Add test",
        roles: ["Admin", "Lab Technician"],
        ok: (r) => r.status === "TESTING",
        run: (r) =>
          openForm(
            `Test unit #${r.unit_id}`,
            [
              {
                k: "test_name",
                l: "Test",
                opts: ["HIV", "HBV", "HCV", "SYPHILIS"].map((x) => [x, x]),
              },
              {
                k: "result",
                l: "Result",
                opts: [
                  ["NEGATIVE", "Negative"],
                  ["POSITIVE", "Positive"],
                ],
              },
            ],
            (d) =>
              api("tests", {
                method: "POST",
                body: { ...d, unit_id: r.unit_id },
              }),
          ),
      },
      {
        l: "Discard",
        roles: ["Admin", "Lab Technician"],
        ok: (r) => ["TESTING", "AVAILABLE"].includes(r.status),
        run: async (r) =>
          (await ask(
            `Unit #${r.unit_id} will be discarded. This can't be undone.`,
            "Discard",
          )) && api("units", { method: "PUT", query: { id: r.unit_id } }),
      },
    ],
  },
  requests: {
    label: "Blood Requests",
    api: "requests",
    write: ["Admin", "Doctor"],
    cols: [
      ["request_id", "ID"],
      ["patient_name", "Patient"],
      ["blood_type", "Type"],
      [
        "units_needed",
        "Units",
        (r) => `${r.units_fulfilled}/${r.units_needed}`,
      ],
      ["urgency", "Urgency"],
      ["status", "Status"],
      ["request_date", "Requested"],
    ],
    fields: [
      {
        k: "patient_id",
        l: "Patient",
        opts: async () =>
          (await api("patients")).map((p) => [
            p.patient_id,
            `${p.full_name} (${p.blood_type})`,
          ]),
      },
      { k: "units_needed", l: "Units needed", t: "number", v: 1 },
      {
        k: "urgency",
        l: "Urgency",
        opts: [
          ["NORMAL", "Normal"],
          ["URGENT", "Urgent"],
          ["CRITICAL", "Critical"],
        ],
      },
    ],
    actions: [
      {
        l: "Issue unit",
        roles: ["Admin", "Lab Technician"],
        ok: (r) => ["PENDING", "PARTIAL"].includes(r.status),
        run: (r) =>
          openForm(
            `Issue unit for request #${r.request_id}`,
            [
              {
                k: "unit_id",
                l: "Compatible unit (oldest expiry first)",
                opts: async () =>
                  (
                    await api("units", { query: { request_id: r.request_id } })
                  ).map((u) => [
                    u.unit_id,
                    `#${u.unit_id} ${u.blood_type} - exp ${u.expiry_date}`,
                  ]),
              },
            ],
            (d) =>
              api("issues", {
                method: "POST",
                body: { request_id: r.request_id, unit_id: d.unit_id },
              }),
          ),
      },
      {
        l: "Cancel",
        roles: ["Admin", "Doctor"],
        ok: (r) => ["PENDING", "PARTIAL"].includes(r.status),
        run: async (r) =>
          (await ask(
            `Request #${r.request_id} will be cancelled.`,
            "Cancel request",
          )) && api("requests", { method: "PUT", query: { id: r.request_id } }),
      },
    ],
  },
  issues: {
    label: "Issued Units",
    api: "issues",
    cols: [
      ["issue_id", "ID"],
      ["request_id", "Request"],
      ["unit_id", "Unit"],
      ["blood_type", "Type"],
      ["staff_name", "Issued by"],
      ["issued_at", "Issued"],
    ],
  },
  staff: {
    label: "Staff",
    api: "staff",
    write: ["Admin"],
    cols: [
      ["staff_id", "ID"],
      ["full_name", "Name"],
      ["role", "Role"],
      ["email", "Email"],
      ["is_active", "Active", (r) => (+r.is_active ? "Yes" : "No")],
    ],
    fields: [
      { k: "full_name", l: "Name" },
      {
        k: "role_id",
        l: "Role",
        opts: () => lookups.roles.map((r) => [r.role_id, r.name]),
      },
      { k: "email", l: "Email", t: "email" },
      { k: "password", l: "Password", t: "password" },
      { k: "phone", l: "Phone", opt: 1 },
    ],
    actions: [
      {
        l: (r) => (+r.is_active ? "Deactivate" : "Activate"),
        roles: ["Admin"],
        ok: () => true,
        run: (r) =>
          api("staff", {
            method: "PUT",
            query: { id: r.staff_id },
            body: { is_active: !+r.is_active },
          }),
      },
    ],
  },
  audit: {
    label: "Audit Log",
    api: "audit",
    cols: [
      ["log_id", "ID"],
      ["table_name", "Table"],
      ["record_id", "Record"],
      ["action", "Action"],
      ["details", "Details"],
      ["created_at", "When"],
    ],
  },
};
const ONLY = { staff: ["Admin"], audit: ["Admin"] }; // pages hidden from other roles

const acts = (p) =>
  [
    ...(p.actions || []),
    ...(p.del
      ? [
          {
            l: "Delete",
            roles: ["Admin"],
            ok: () => true,
            run: async (r) =>
              (await ask(
                "This record will be permanently deleted.",
                "Delete",
              )) && api(p.api, { method: "DELETE", query: { id: r[p.id] } }),
          },
        ]
      : []),
  ].filter((a) => a.roles.includes(me.role));

function fail(e) {
  if (e.status === 401) return location.reload();
  $("#msg").textContent = e.message;
  setTimeout(() => ($("#msg").textContent = ""), 5000);
}

const ask = (text, label = "Confirm") =>
  new Promise((res) => {
    const dlg = $("#dlg");
    dlg.innerHTML = `<form method="dialog" class="p-6 w-[calc(100vw-2rem)] max-w-sm"><h3 class="text-lg font-semibold mb-2">Are you sure?</h3><p class="text-sm text-gray-600 mb-5">${esc(text)}</p>
      <div class="flex justify-end gap-2"><button value="" autofocus class="${BTN2}">Back</button><button value="ok" class="${BTN}">${esc(label)}</button></div></form>`;
    dlg.returnValue = "";
    dlg.addEventListener("close", () => res(dlg.returnValue === "ok"), {
      once: true,
    });
    dlg.showModal();
  });

async function openForm(title, fields, submit) {
  const dlg = $("#dlg");
  const body = await Promise.all(
    fields.map(async (f) => {
      const opts =
        f.opts && (typeof f.opts === "function" ? await f.opts() : f.opts);
      const input = opts
        ? `<select name="${f.k}" required class="${IN}">${opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("")}</select>`
        : `<input name="${f.k}" type="${f.t || "text"}" ${f.step ? `step="${f.step}"` : ""} value="${esc(f.v)}" ${f.opt ? "" : "required"} class="${IN}">`;
      return `<label class="block mb-3 text-sm font-medium text-gray-700">${esc(f.l)}${input}</label>`;
    }),
  );
  dlg.innerHTML = `<form class="p-6 w-[calc(100vw-2rem)] max-w-sm"><h3 class="text-lg font-semibold mb-5">${esc(title)}</h3>${body.join("")}
    <p id="ferr" class="text-red-600 text-sm mb-2"></p>
    <div class="flex justify-end gap-2 mt-2"><button type="button" id="fcancel" class="${BTN2}">Cancel</button><button class="${BTN}">Save</button></div></form>`;
  $("#fcancel").onclick = () => dlg.close();
  dlg.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await submit(Object.fromEntries(new FormData(e.target)));
      dlg.close();
      load();
    } catch (err) {
      $("#ferr").textContent = err.message;
    }
  };
  dlg.showModal();
}

async function dash() {
  const d = await api("dashboard");
  const by = Object.fromEntries(d.stock.map((s) => [s.blood_type_id, s.units]));
  const stat = (i, l, v) =>
    `<div class="${CARD} p-4 md:p-5 flex items-center gap-4"><span class="grid place-items-center w-11 h-11 shrink-0 rounded-xl bg-red-600 text-white">${ic(i, "w-6 h-6")}</span>
      <div><div class="text-2xl font-bold">${v}</div><div class="text-sm text-gray-500">${l}</div></div></div>`;
  $("#main").innerHTML = `<h2 class="${H} mb-6">Dashboard</h2>
    <div class="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4 mb-8 [&>*:last-child]:col-span-2 lg:[&>*:last-child]:col-span-1">${stat("test", "In testing", d.units_testing)}${stat("clock", "Expiring in 7 days", d.expiring_soon)}
      ${stat("requests", "Open requests", d.open_requests)}${stat("donors", "Donors", d.donors_total)}${stat("ban", "Deferred donors", d.donors_deferred)}</div>
    <h3 class="font-semibold mb-3">Available stock</h3>
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">${lookups.blood_types
      .map((b) => {
        const n = by[b.blood_type_id] || 0;
        const low = n < 3;
        return `<div class="rounded-2xl border-2 shadow-sm p-4 md:p-5 text-center ${low ? "bg-red-600 border-red-700 text-white" : "bg-white border-gray-200 border-t-4 border-t-teal-500"}">
          <div class="text-2xl font-bold ${low ? "" : "text-red-700"}">${esc(b.name)}</div>
          <div class="text-sm ${low ? "text-red-100" : "text-gray-600"}">${n} units</div>
          <div class="text-xs mt-1 font-medium ${low ? "text-white" : "text-teal-600"}">${low ? "Low stock" : "In stock"}</div></div>`;
      })
      .join("")}</div>`;
}

async function load() {
  const p = PAGES[page];
  try {
    rows = await api(p.api, { query: term ? { search: term } : {} });
    const a = acts(p);
    $("#rows").innerHTML =
      rows
        .map(
          (r, i) => `<tr class="border-t-2 border-gray-300 hover:bg-red-50">
      ${p.cols.map((c) => `<td class="px-4 py-3 whitespace-nowrap">${cell(r, c)}</td>`).join("")}
      <td class="px-4 py-3 text-right space-x-2 whitespace-nowrap">${a
        .map((x, j) => {
          if (!x.ok(r)) return "";
          const l = typeof x.l === "function" ? x.l(r) : x.l;
          return `<button data-i="${i}" data-j="${j}" class="${DANGER.test(l) ? ACT_BAD : ACT_OK}">${esc(l)}</button>`;
        })
        .join("")}</td></tr>`,
        )
        .join("") ||
      '<tr><td class="p-10 text-center text-gray-400" colspan="9">No records yet</td></tr>';
  } catch (e) {
    fail(e);
  }
}

function go(name) {
  page = name;
  term = "";
  document
    .querySelectorAll("#nav button")
    .forEach((b) =>
      b.setAttribute("aria-current", b.dataset.p === name ? "page" : "false"),
    );
  const p = PAGES[name];
  if (name === "dashboard") return dash().catch(fail);
  const can = p.fields && p.write?.includes(me.role);
  $("#main").innerHTML =
    `<div class="flex flex-wrap justify-between items-center gap-3 mb-6"><h2 class="${H}">${p.label}</h2>
    <div class="flex gap-2 w-full sm:w-auto">${p.search ? `<input id="q" placeholder="Search name / national ID" class="flex-1 min-w-0 sm:w-64 bg-white rounded-lg border-2 border-gray-300 px-3 py-2 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-200">` : ""}${can ? `<button id="add" class="${BTN} shrink-0">+ New</button>` : ""}</div></div>
    <div class="rounded-2xl border-2 border-gray-300 shadow-sm overflow-x-auto"><table class="w-full text-sm text-left">
      <thead class="bg-red-700 text-white text-xs uppercase tracking-wide"><tr>${p.cols.map((c) => `<th class="px-4 py-3 font-semibold whitespace-nowrap">${c[1]}</th>`).join("")}<th></th></tr></thead><tbody id="rows"></tbody></table></div>`;
  if (p.search) {
    let t;
    $("#q").oninput = (e) => {
      clearTimeout(t);
      t = setTimeout(() => {
        term = e.target.value;
        load();
      }, 300);
    };
  }
  if (can)
    $("#add").onclick = () =>
      openForm(`New ${p.label}`, p.fields, (d) =>
        api(p.api, { method: "POST", body: d }),
      );
  $("#rows").onclick = async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    try {
      await acts(p)[b.dataset.j].run(rows[b.dataset.i]);
      load();
    } catch (err) {
      fail(err);
    }
  };
  load();
}

const menu = (open) => {
  $("#side").classList.toggle("-translate-x-full", !open);
  $("#veil").classList.toggle("hidden", !open);
};

function showApp() {
  $("#login").classList.add("hidden");
  $("#app").classList.remove("hidden");
  $("#who").textContent = `${me.full_name} (${me.role})`;
  $("#nav").innerHTML = Object.entries(PAGES)
    .filter(([k]) => !ONLY[k] || ONLY[k].includes(me.role))
    .map(
      ([k, p]) =>
        `<button data-p="${k}" class="flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-100 hover:bg-red-700 aria-[current=page]:bg-white aria-[current=page]:text-red-700">${ic(k)}${p.label}</button>`,
    )
    .join("");
  $("#nav").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) {
      go(b.dataset.p);
      menu(false);
    }
  };
  $("#menu").onclick = () => menu(true);
  $("#veil").onclick = () => menu(false);
  go("dashboard");
}

async function boot() {
  try {
    me = await api("auth");
    lookups = await api("lookups");
    showApp();
  } catch {
    $("#app").classList.add("hidden");
    $("#login").classList.remove("hidden");
  }
}

$("#loginForm").onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api("auth", {
      method: "POST",
      body: Object.fromEntries(new FormData(e.target)),
    });
    boot();
  } catch (err) {
    $("#loginErr").textContent = err.message;
  }
};
$("#logout").onclick = async () => {
  await api("auth", { method: "POST", query: { action: "logout" } });
  location.reload();
};

boot();
