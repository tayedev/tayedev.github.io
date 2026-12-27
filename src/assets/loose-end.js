// The loop is the curve a real thread makes when it is pulled from both ends.
// `at` is where the loop sits along the thread. Hovering slides it off the end.
const LENGTH = 127;
const SIZE = 16; // half the height of the loop
const REST = 90;
const GONE = LENGTH + 90;

function thread(at) {
  let d = "";
  for (let i = 0; i <= 96; i++) {
    const s = (i / 96) * LENGTH;
    const u = (s - at) / SIZE;
    const x = s - 2 * SIZE * (Math.tanh(u) + Math.tanh(at / SIZE));
    const y = 34 - (2 * SIZE) / Math.cosh(u);
    d += `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
}

if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
  const path = document.querySelector(".thread path");
  let at = REST;
  let speed = 0;
  let goal = REST;
  let last = 0;

  // A damped spring, so leaving halfway turns the thread around smoothly.
  const step = (now) => {
    let dt = Math.min(now - last, 32) / 1000;
    last = now;
    for (; dt > 0; dt -= 0.004) {
      const h = Math.min(dt, 0.004);
      speed += (90 * (goal - at) - 18 * speed) * h;
      at += speed * h;
    }
    const done = Math.abs(goal - at) < 0.05 && Math.abs(speed) < 0.5;
    if (done) at = goal;
    path.setAttribute("d", thread(at));
    if (done) last = 0;
    else requestAnimationFrame(step);
  };

  const pull = (to) => {
    goal = to;
    if (last) return;
    last = performance.now();
    requestAnimationFrame(step);
  };

  for (const link of document.querySelectorAll("main a")) {
    link.addEventListener("pointerenter", () => pull(GONE));
    link.addEventListener("pointerleave", () => pull(REST));
  }
}
