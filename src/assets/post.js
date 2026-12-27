// Mark the section being read.
const links = new Map(
  [...document.querySelectorAll(".sections a")].map((link) => [link.hash.slice(1), link]),
);
const headings = [...links.keys()].map((id) => document.getElementById(id));

function markCurrent() {
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const current = atEnd
    ? headings.at(-1)
    : headings.findLast((heading) => heading.getBoundingClientRect().top < innerHeight / 3);
  for (const [id, link] of links) {
    if (id === current?.id) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
}

if (headings.length) {
  addEventListener("scroll", markCurrent, { passive: true });
  markCurrent();
}

// A figure with a line you can move. Whatever reaches above the line gets started.
for (const figure of document.querySelectorAll(".filter")) {
  const line = figure.querySelector(".cost");
  const ideas = [...figure.querySelectorAll(".idea")];

  const label = document.createElement("label");
  label.innerHTML =
    '<span>Cost of starting</span><input type="range" min="10" max="95" value="78"><output></output>';
  const [input, output] = [label.querySelector("input"), label.querySelector("output")];

  const update = () => {
    const cost = Number(input.value);
    let started = 0;
    line.setAttribute("transform", `translate(0 ${200 - cost * 2})`);
    for (const idea of ideas) {
      const passes = Number(idea.dataset.worth) > cost;
      idea.classList.toggle("started", passes);
      if (passes) started++;
    }
    output.textContent = `${started} of ${ideas.length} started`;
  };

  input.addEventListener("input", update);
  figure.querySelector("svg").after(label);
  update();
}

// A figure where a fixed amount of focus is shared by the open windows.
for (const figure of document.querySelectorAll(".split")) {
  const windows = [...figure.querySelectorAll(".window")];

  const label = document.createElement("label");
  label.innerHTML =
    `<span>Open windows</span><input type="range" min="1" max="${windows.length}" value="3"><output></output>`;
  const [input, output] = [label.querySelector("input"), label.querySelector("output")];

  const update = () => {
    const open = Number(input.value);
    windows.forEach((item, i) => {
      item.setAttribute("opacity", i < open ? 1 : 0.25);
      item.querySelector(".share").setAttribute("stroke-dashoffset", i < open ? 1 - 1 / open : 1);
    });
    output.textContent = open === 1 ? "all my focus" : `1/${open} of it each`;
    input.setAttribute("aria-valuetext", `${open} open, ${output.textContent}`);
  };

  input.addEventListener("input", update);
  figure.querySelector("svg").after(label);
  update();
}

// Keep each word's note inside the window, and let Escape close it.
for (const term of document.querySelectorAll("dfn")) {
  const place = () => {
    const edge = 20;
    const note = term.lastElementChild;
    note.style.display = "block";
    const room = document.documentElement.clientWidth - edge - note.offsetWidth;
    note.style.display = "";
    const left = term.getBoundingClientRect().left;
    term.style.setProperty("--shift", `${Math.max(edge, Math.min(left, room)) - left}px`);
  };
  for (const event of ["pointerenter", "focus"]) term.addEventListener(event, place);
  for (const event of ["pointerleave", "blur"]) {
    term.addEventListener(event, () => term.classList.remove("closed"));
  }
}
addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  for (const term of document.querySelectorAll("dfn:is(:hover, :focus)")) term.classList.add("closed");
});
