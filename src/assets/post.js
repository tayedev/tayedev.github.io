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
