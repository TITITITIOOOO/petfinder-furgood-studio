/* FurGood Studio — Zero-Cost Client-Side Adoption Urgency & Shelter Fundraising Engine */
(function () {
  "use strict";

  const DEFAULT_WEIGHTS = {
    intercept: 0.18,
    features: {
      species_dog: 0.14,
      age_months_log: 0.42,
      age_senior_gt48m: 0.55,
      photo_zero: 0.78,
      photo_low_1_2: 0.24,
      photo_rich_5plus: -0.48,
      has_video: -0.34,
      not_vaccinated: 0.29,
      not_dewormed: 0.21,
      not_sterilized: 0.36,
      health_minor_injury: 0.58,
      health_serious_injury: 1.15,
      bio_short_lt60: 0.34,
      bio_story_gt220: -0.31,
      fee_high_gt100: 0.27,
      size_large: 0.22,
      mixed_breed: 0.31,
      group_litter_gt1: -0.18,
    },
    funding_packs_myr: [
      { id: "spotlight", name: "Photo & Bio Spotlight", myr: 15, usd: 3.5, impact: "Unlocks HD shareable poster & 7-day featured shelter card" },
      { id: "vaccine", name: "Starter Medical Pack", myr: 45, usd: 10.0, impact: "Covers core vaccination + deworming verification badge" },
      { id: "spay", name: "Spay / Neuter Boost", myr: 120, usd: 27.0, impact: "Funds clinic sterilization — cuts slow-adoption risk by ~9–12%" },
      { id: "recovery", name: "Injury Care Micro-Fund", myr: 250, usd: 56.0, impact: "Supports vet recovery & follow-up updates for injured rescues" },
    ],
  };

  let MODEL = DEFAULT_WEIGHTS;
  let uploadedImage = null;
  let posterTheme = "warm";
  let pledgedTotalMyr = 0;

  const PRESETS = {
    kopi: {
      name: "Kopi",
      species: "dog",
      age: 54,
      breed: "mixed",
      size: "large",
      photos: 1,
      video: "0",
      health: "healthy",
      vacc: "0",
      sterilized: "0",
      dewormed: "0",
      fee: 0,
      bio: "Friendly brown dog found near market, needs home.",
      shelter: "Klang Valley Community Rescue",
    },
    milo: {
      name: "Milo",
      species: "cat",
      age: 4,
      breed: "pure",
      size: "small",
      photos: 6,
      video: "1",
      health: "healthy",
      vacc: "1",
      sterilized: "1",
      dewormed: "1",
      fee: 30,
      bio: "Playful 4-month-old ginger tabby who loves feather toys, purrs loudly on laps, litter-trained and ready for an indoor family in Selangor or Kuala Lumpur. Vaccinated, dewormed, and vet-checked with full booklet ready.",
      shelter: "Subang Jaya Cat Sanctuary",
    },
    luna: {
      name: "Luna",
      species: "cat",
      age: 38,
      breed: "mixed",
      size: "medium",
      photos: 2,
      video: "0",
      health: "minor",
      vacc: "1",
      sterilized: "0",
      dewormed: "1",
      fee: 0,
      bio: "Gentle calico recovering from paw injury. Shy at first but affectionate.",
      shelter: "Penang Street Paws Aid",
    },
  };

  let batchPets = [
    { ...PRESETS.kopi, pledged: false },
    { ...PRESETS.luna, pledged: false },
    {
      name: "Biscuit",
      species: "dog",
      age: 72,
      breed: "mixed",
      size: "large",
      photos: 0,
      video: "0",
      health: "serious",
      vacc: "0",
      sterilized: "0",
      dewormed: "0",
      fee: 0,
      bio: "Senior dog rescued from roadside with leg fracture.",
      shelter: "Ipoh Second Chance Shelter",
      pledged: false,
    },
    { ...PRESETS.milo, pledged: false },
  ];

  function sigmoid(z) {
    return 1 / (1 + Math.exp(-z));
  }

  function scorePet(pet) {
    const f = MODEL.features;
    let z = MODEL.intercept;
    if (pet.species === "dog") z += f.species_dog;
    const ageM = Math.max(0, Number(pet.age) || 0);
    z += f.age_months_log * Math.log1p(ageM / 12);
    if (ageM >= 48) z += f.age_senior_gt48m;

    const photos = Math.max(0, Number(pet.photos) || 0);
    if (photos === 0) z += f.photo_zero;
    else if (photos <= 2) z += f.photo_low_1_2;
    else if (photos >= 5) z += f.photo_rich_5plus;

    if (String(pet.video) === "1") z += f.has_video;
    if (String(pet.vacc) === "0") z += f.not_vaccinated;
    if (String(pet.dewormed) === "0") z += f.not_dewormed;
    if (String(pet.sterilized) === "0") z += f.not_sterilized;

    if (pet.health === "minor") z += f.health_minor_injury;
    if (pet.health === "serious") z += f.health_serious_injury;

    const bioLen = (pet.bio || "").trim().length;
    if (bioLen < 60) z += f.bio_short_lt60;
    else if (bioLen >= 220) z += f.bio_story_gt220;

    if ((Number(pet.fee) || 0) > 100) z += f.fee_high_gt100;
    if (pet.size === "large") z += f.size_large;
    if (pet.breed === "mixed") z += f.mixed_breed;

    const prob = sigmoid(z);
    const score = Math.round(prob * 100);

    // Compute concrete what-if lifts
    const actions = [];
    if (photos < 5) {
      const improved = { ...pet, photos: 5 };
      const delta = score - Math.round(sigmoid(z - (photos === 0 ? f.photo_zero : photos <= 2 ? f.photo_low_1_2 : 0) + f.photo_rich_5plus) * 100);
      actions.push({ text: `Add ${5 - photos}+ bright clear photos (studio enhancer below)`, drop: Math.max(4, delta) });
    }
    if (bioLen < 220) {
      const delta = score - Math.round(sigmoid(z - (bioLen < 60 ? f.bio_short_lt60 : 0) + f.bio_story_gt220) * 100);
      actions.push({ text: "Expand personality & care story to 220+ chars with temperament details", drop: Math.max(3, delta) });
    }
    if (String(pet.sterilized) === "0") {
      const delta = score - Math.round(sigmoid(z - f.not_sterilized) * 100);
      actions.push({ text: "Sponsor spay/neuter badge via PawPledge clinic milestone", drop: Math.max(3, delta) });
    }
    if (String(pet.vacc) === "0" || String(pet.dewormed) === "0") {
      const delta = score - Math.round(sigmoid(z - (String(pet.vacc) === "0" ? f.not_vaccinated : 0) - (String(pet.dewormed) === "0" ? f.not_dewormed : 0)) * 100);
      actions.push({ text: "Add Starter Medical Pack (vaccine + deworming verification)", drop: Math.max(3, delta) });
    }
    if (String(pet.video) === "0") {
      const delta = score - Math.round(sigmoid(z + f.has_video) * 100);
      actions.push({ text: "Record a 10-second phone video showing friendly movement", drop: Math.max(3, delta) });
    }
    actions.sort((a, b) => b.drop - a.drop);

    // Choose matching funding milestone
    let pack = MODEL.funding_packs_myr[0];
    if (pet.health === "serious" || pet.health === "minor") pack = MODEL.funding_packs_myr[3];
    else if (String(pet.sterilized) === "0") pack = MODEL.funding_packs_myr[2];
    else if (String(pet.vacc) === "0" || String(pet.dewormed) === "0") pack = MODEL.funding_packs_myr[1];

    const totalLift = actions.slice(0, 3).reduce((acc, item) => acc + item.drop, 0);
    let tier = "Fast (0–30 days)";
    let level = "low";
    if (score >= 70) {
      tier = "Critical (100+ days)";
      level = "high";
    } else if (score >= 45) {
      tier = "Moderate (31–90 days)";
      level = "med";
    }

    return { score, level, tier, pack, actions: actions.slice(0, 3), totalLift: Math.min(score - 8, totalLift) };
  }

  function readFormPet() {
    return {
      name: document.getElementById("f-name").value.trim() || "Rescue Pet",
      species: document.getElementById("f-species").value,
      age: Number(document.getElementById("f-age").value) || 0,
      breed: document.getElementById("f-breed").value,
      size: document.getElementById("f-size").value,
      photos: Number(document.getElementById("f-photos").value) || 0,
      video: document.getElementById("f-video").value,
      health: document.getElementById("f-health").value,
      vacc: document.getElementById("f-vacc").value,
      sterilized: document.getElementById("f-sterilized").value,
      dewormed: document.getElementById("f-dewormed").value,
      fee: Number(document.getElementById("f-fee").value) || 0,
      bio: document.getElementById("f-bio").value,
      shelter: document.getElementById("f-shelter").value.trim() || "PetFinder.my Rescuer",
    };
  }

  function writeFormPet(p) {
    document.getElementById("f-name").value = p.name;
    document.getElementById("f-species").value = p.species;
    document.getElementById("f-age").value = p.age;
    document.getElementById("f-breed").value = p.breed;
    document.getElementById("f-size").value = p.size;
    document.getElementById("f-photos").value = p.photos;
    document.getElementById("f-video").value = p.video;
    document.getElementById("f-health").value = p.health;
    document.getElementById("f-vacc").value = p.vacc;
    document.getElementById("f-sterilized").value = p.sterilized;
    document.getElementById("f-dewormed").value = p.dewormed;
    document.getElementById("f-fee").value = p.fee;
    document.getElementById("f-bio").value = p.bio;
    document.getElementById("f-shelter").value = p.shelter;
  }

  function renderTriage() {
    const pet = readFormPet();
    document.getElementById("bio-count").textContent = String(pet.bio.trim().length);
    const res = scorePet(pet);

    document.getElementById("out-score").textContent = String(res.score);
    const badge = document.getElementById("out-badge");
    badge.className = "risk-badge " + (res.level === "high" ? "risk-high" : res.level === "med" ? "risk-med" : "risk-low");
    badge.textContent = res.level === "high" ? "Urgent Funding Priority" : res.level === "med" ? "Needs Boost" : "Healthy Adoption Pace";

    const fill = document.getElementById("risk-meter-fill");
    fill.style.width = `${res.score}%`;
    fill.style.background = res.level === "high" ? "#D4623B" : res.level === "med" ? "#C57D14" : "#1E6B4B";
    document.getElementById("risk-meter-wrap").setAttribute("aria-valuenow", String(res.score));

    document.getElementById("out-tier").textContent = res.tier;
    document.getElementById("out-goal").textContent = `RM ${res.pack.myr} (~$${res.pack.usd})`;
    document.getElementById("out-lift").textContent = res.totalLift > 0 ? `-${res.totalLift} pts` : "Optimal";

    const list = document.getElementById("out-actions");
    list.innerHTML = "";
    if (res.actions.length === 0) {
      const li = document.createElement("li");
      li.textContent = "Profile already hits all high-conversion visibility signals — ready for share poster!";
      list.appendChild(li);
    } else {
      res.actions.forEach((a) => {
        const li = document.createElement("li");
        li.innerHTML = `${a.text} <strong>(-${a.drop} risk pts)</strong>`;
        list.appendChild(li);
      });
    }

    document.getElementById("out-pack").innerHTML =
      `<strong>${res.pack.name} · RM ${res.pack.myr} ($${res.pack.usd})</strong><br/>${res.pack.impact}`;

    renderPoster(pet, res);
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const words = text.split(/\s+/);
    const lines = [];
    let cur = "";
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = w;
        if (lines.length >= maxLines) break;
      } else {
        cur = test;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  function drawPlaceholderPet(ctx, x, y, w, h, species) {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, species === "dog" ? "#E8D5BD" : "#DFDFD5");
    grad.addColorStop(1, species === "dog" ? "#CFA882" : "#B8C7BE");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Friendly stylized geometric pet portrait silhouette
    const cx = x + w / 2;
    const cy = y + h * 0.54;
    ctx.fillStyle = species === "dog" ? "#8C5230" : "#5D6963";
    ctx.beginPath();
    ctx.arc(cx, cy, 145, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.beginPath();
    if (species === "dog") {
      ctx.ellipse(cx - 125, cy + 10, 48, 95, 0.25, 0, Math.PI * 2);
      ctx.ellipse(cx + 125, cy + 10, 48, 95, -0.25, 0, Math.PI * 2);
    } else {
      ctx.moveTo(cx - 125, cy - 60);
      ctx.lineTo(cx - 85, cy - 205);
      ctx.lineTo(cx - 20, cy - 115);
      ctx.moveTo(cx + 125, cy - 60);
      ctx.lineTo(cx + 85, cy - 205);
      ctx.lineTo(cx + 20, cy - 115);
    }
    ctx.fill();

    // Face eyes & nose
    ctx.fillStyle = "#FAF7F2";
    ctx.beginPath();
    ctx.arc(cx - 48, cy - 22, 18, 0, Math.PI * 2);
    ctx.arc(cx + 48, cy - 22, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1B2722";
    ctx.beginPath();
    ctx.arc(cx - 44, cy - 22, 9, 0, Math.PI * 2);
    ctx.arc(cx + 52, cy - 22, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 22, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(27,39,34,0.72)";
    ctx.font = "600 24px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Upload a real shelter photo on the left to enhance live", cx, y + h - 34);
    ctx.textAlign = "left";
  }

  function renderPoster(pet, res) {
    const canvas = document.getElementById("poster-canvas");
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    const bright = Number(document.getElementById("ctl-bright").value);
    const contrast = Number(document.getElementById("ctl-contrast").value);
    const sat = Number(document.getElementById("ctl-sat").value);
    const supporterUnlocked = document.getElementById("ctl-supporter").checked;

    document.getElementById("val-bright").textContent = `${bright >= 0 ? "+" : ""}${bright}%`;
    document.getElementById("val-contrast").textContent = `${contrast >= 0 ? "+" : ""}${contrast}%`;
    document.getElementById("val-sat").textContent = `${sat >= 0 ? "+" : ""}${sat}%`;

    const palettes = {
      warm: { bg: "#FAF7F2", ink: "#1C3D32", sub: "#52615A", accent: "#D4623B", card: "#FFFFFF" },
      forest: { bg: "#1C3D32", ink: "#FAF7F2", sub: "#C5D7CF", accent: "#F2B880", card: "#244D3F" },
      urgent: { bg: "#FFF7F4", ink: "#3A1910", sub: "#7A483A", accent: "#C7411E", card: "#FFFFFF" },
    };
    const pal = palettes[posterTheme] || palettes.warm;

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);

    // Top banner bar
    ctx.fillStyle = pal.accent;
    ctx.fillRect(0, 0, W, 18);

    ctx.fillStyle = pal.accent;
    ctx.font = "700 28px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("PETFINDER.MY · ADOPT OR PAWPLEDGE", 64, 88);

    ctx.fillStyle = pal.ink;
    ctx.font = "700 72px Georgia, serif";
    ctx.fillText(`Meet ${pet.name}`, 64, 174);

    const ageStr = pet.age >= 12 ? `${(pet.age / 12).toFixed(1)} yrs` : `${pet.age} mos`;
    ctx.fillStyle = pal.sub;
    ctx.font = "600 30px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`${pet.species === "dog" ? "Dog" : "Cat"} · ${ageStr} · ${pet.size.toUpperCase()} · ${pet.shelter}`, 64, 224);

    // Photo viewport with live CSS Canvas filter enhancement
    const px = 64, py = 264, pw = W - 128, ph = 560;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 24);
    ctx.clip();
    ctx.filter = `brightness(${100 + bright}%) contrast(${100 + contrast}%) saturate(${100 + sat}%)`;
    if (uploadedImage) {
      const scale = Math.max(pw / uploadedImage.width, ph / uploadedImage.height);
      const dw = uploadedImage.width * scale;
      const dh = uploadedImage.height * scale;
      ctx.drawImage(uploadedImage, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
    } else {
      drawPlaceholderPet(ctx, px, py, pw, ph, pet.species);
    }
    ctx.restore();

    // Urgency pill overlay
    ctx.fillStyle = res.level === "high" ? "#C7411E" : res.level === "med" ? "#B4690E" : "#1E6B4B";
    ctx.beginPath();
    ctx.roundRect(px + 24, py + 24, 340, 56, 28);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 25px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`Urgency Score: ${res.score}/100`, px + 52, py + 61);

    // Medical status pills
    const badges = [
      `Vaccinated: ${pet.vacc === "1" ? "Yes" : "Needed"}`,
      `Sterilized: ${pet.sterilized === "1" ? "Yes" : "Needed"}`,
      `Health: ${pet.health === "healthy" ? "Healthy" : "Needs Care"}`,
    ];
    let bx = 64;
    badges.forEach((txt) => {
      ctx.font = "700 24px -apple-system, BlinkMacSystemFont, sans-serif";
      const bw = ctx.measureText(txt).width + 40;
      ctx.fillStyle = pal.card;
      ctx.beginPath();
      ctx.roundRect(bx, 856, bw, 52, 26);
      ctx.fill();
      ctx.fillStyle = pal.ink;
      ctx.fillText(txt, bx + 20, 891);
      bx += bw + 16;
    });

    // Story excerpt
    ctx.fillStyle = pal.ink;
    ctx.font = "400 30px Georgia, serif";
    const storyLines = wrapLines(ctx, `"${pet.bio.trim() || "Looking for a safe forever home."}"`, W - 128, 3);
    storyLines.forEach((line, idx) => {
      ctx.fillText(line, 64, 968 + idx * 44);
    });

    // Bottom PawPledge funding card
    ctx.fillStyle = pal.card;
    ctx.beginPath();
    ctx.roundRect(64, 1118, W - 128, 174, 22);
    ctx.fill();

    ctx.fillStyle = pal.accent;
    ctx.font = "700 24px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("SPONSOR A MILESTONE (90% DIRECT TO SHELTER)", 98, 1168);

    ctx.fillStyle = pal.ink;
    ctx.font = "700 38px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`${res.pack.name} · RM ${res.pack.myr} (~$${res.pack.usd})`, 98, 1222);

    ctx.fillStyle = pal.sub;
    ctx.font = "500 24px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(res.pack.impact, 98, 1264);

    if (!supporterUnlocked) {
      ctx.fillStyle = "rgba(27,39,34,0.45)";
      ctx.font = "600 20px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText("Created free with FurGood Studio · Tip RM 10 PawPledge to remove watermark", 64, 1326);
    } else {
      ctx.fillStyle = pal.accent;
      ctx.font = "700 21px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText("PawPledge Supporter Keepsake Edition — Thank you for funding shelter care", 64, 1326);
    }
  }

  function renderBatchTable() {
    const tbody = document.getElementById("batch-tbody");
    tbody.innerHTML = "";
    const scored = batchPets
      .map((p, idx) => ({ pet: p, idx, res: scorePet(p) }))
      .sort((a, b) => b.res.score - a.res.score);

    scored.forEach(({ pet, idx, res }) => {
      const tr = document.createElement("tr");
      const badgeCls = res.level === "high" ? "risk-high" : res.level === "med" ? "risk-med" : "risk-low";
      const topFix = res.actions[0] ? res.actions[0].text : "Ready for share card";
      tr.innerHTML = `
        <td><strong>${pet.name}</strong><br/><small>${pet.shelter}</small></td>
        <td>${pet.species === "dog" ? "Dog" : "Cat"}, ${pet.age}m, ${pet.photos} photos</td>
        <td><span class="risk-badge ${badgeCls}">${res.score}/100</span></td>
        <td>${topFix}</td>
        <td><strong>RM ${res.pack.myr}</strong> (${res.pack.name})</td>
        <td><button type="button" class="pledge-btn ${pet.pledged ? "done" : ""}" data-idx="${idx}">${pet.pledged ? "Pledged ✓" : `Pledge RM ${res.pack.myr}`}</button></td>
      `;
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll(".pledge-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.idx);
        const item = batchPets[i];
        if (!item || item.pledged) return;
        const r = scorePet(item);
        item.pledged = true;
        pledgedTotalMyr += r.pack.myr;
        document.getElementById("ledger-total-myr").textContent = `RM ${pledgedTotalMyr}`;
        document.getElementById("ledger-shelter-myr").textContent = `RM ${(pledgedTotalMyr * 0.9).toFixed(1)}`;
        document.getElementById("ledger-platform-myr").textContent = `RM ${(pledgedTotalMyr * 0.1).toFixed(1)}`;
        document.getElementById("ledger-summary").textContent =
          `Verified simulated receipt issued for ${item.name} (${r.pack.name}): RM ${(r.pack.myr * 0.9).toFixed(1)} earmarked for ${item.shelter}.`;
        renderBatchTable();
      });
    });
  }

  function exportBatchCsv() {
    const header = ["Name", "Species", "AgeMonths", "Photos", "UrgencyScore", "WaitTier", "RecommendedPack", "GoalMYR", "TopAction"];
    const rows = batchPets.map((p) => {
      const r = scorePet(p);
      return [
        p.name,
        p.species,
        p.age,
        p.photos,
        r.score,
        r.tier,
        r.pack.name,
        r.pack.myr,
        (r.actions[0] ? r.actions[0].text : "Ready").replace(/,/g, ";"),
      ].join(",");
    });
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "furgood-shelter-triage-plan.csv";
    a.click();
  }

  function bindEvents() {
    document.getElementById("triage-form").addEventListener("input", renderTriage);
    document.querySelectorAll(".chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = PRESETS[btn.dataset.preset];
        if (p) {
          writeFormPet(p);
          renderTriage();
        }
      });
    });

    ["ctl-bright", "ctl-contrast", "ctl-sat", "ctl-supporter"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderTriage);
    });

    document.querySelectorAll(".theme-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".theme-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        posterTheme = btn.dataset.theme;
        renderTriage();
      });
    });

    document.getElementById("photo-upload").addEventListener("change", (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          uploadedImage = img;
          renderTriage();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    document.getElementById("btn-send-to-studio").addEventListener("click", () => {
      renderTriage();
      document.getElementById("studio").scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("btn-download-poster").addEventListener("click", () => {
      const pet = readFormPet();
      const canvas = document.getElementById("poster-canvas");
      const a = document.createElement("a");
      a.download = `furgood-${pet.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-poster.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
    });

    document.getElementById("btn-copy-caption").addEventListener("click", () => {
      const pet = readFormPet();
      const res = scorePet(pet);
      const caption = `Meet ${pet.name} (${pet.species}, ${pet.age} mos) at ${pet.shelter}! Adoption Urgency: ${res.score}/100. Help boost ${pet.name}'s chance of finding a home by sponsoring the ${res.pack.name} (RM ${res.pack.myr} — 90% direct to shelter) on PetFinder.my. #AdoptDontShop #PetFinderMY #AIFurGood`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(caption).catch(() => {});
      }
      document.getElementById("copy-feedback").textContent = "Social & WhatsApp fundraising caption copied!";
    });

    document.getElementById("btn-export-triage").addEventListener("click", exportBatchCsv);

    document.getElementById("csv-upload").addEventListener("change", (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const lines = String(reader.result || "").trim().split(/\r?\n/).slice(1);
        const imported = [];
        lines.forEach((line) => {
          const cols = line.split(",");
          if (cols.length >= 6) {
            imported.push({
              name: cols[0] || "Rescue",
              species: String(cols[1]).toLowerCase().includes("cat") ? "cat" : "dog",
              age: Number(cols[2]) || 12,
              breed: "mixed",
              size: "medium",
              photos: Number(cols[3]) || 1,
              video: "0",
              health: String(cols[4] || "healthy").toLowerCase(),
              vacc: String(cols[5] || "0"),
              sterilized: "0",
              dewormed: "0",
              fee: 0,
              bio: cols[6] || "Imported shelter listing.",
              shelter: cols[7] || "Imported Shelter",
              pledged: false,
            });
          }
        });
        if (imported.length > 0) {
          batchPets = imported;
          renderBatchTable();
        }
      };
      reader.readAsText(file);
    });
  }

  function boot() {
    bindEvents();
    renderTriage();
    renderBatchTable();
  }

  if (window.location && window.location.protocol && window.location.protocol.startsWith("http")) {
    fetch("model_weights.json")
      .then((r) => (r.ok ? r.json() : DEFAULT_WEIGHTS))
      .then((w) => {
        if (w && w.features) MODEL = w;
      })
      .catch(() => {})
      .finally(boot);
  } else {
    boot();
  }
})();
