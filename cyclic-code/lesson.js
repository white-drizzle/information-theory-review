(() => {
  "use strict";

  const powers = ["x⁶", "x⁵", "x⁴", "x³", "x²", "x", "1"];
  const chooseExample = document.querySelectorAll("[data-example]");
  const strip = document.getElementById("bit-strip");
  const byId = id => document.getElementById(id);

  function showExample(word) {
    const terms = Array.from(word).flatMap((bit, index) => bit === "1" ? [powers[index]] : []);
    const polynomial = terms.join(" + ");
    const divisions = window.CyclicCode.analyze(word);
    for (const button of chooseExample) {
      button.setAttribute("aria-pressed", String(button.dataset.example === word));
    }
    let wave = "";
    Array.from(word).forEach((bit, index) => {
      const on = bit === "1";
      const cell = strip.children[index];
      cell.classList.toggle("one", on);
      cell.firstChild.textContent = bit;
      wave += (index === 0 ? "M0 " : " V") + (on ? 10 : 44) + " H" + ((index + 1) * 50);
    });
    strip.setAttribute("aria-label", "码字 " + word + "，最左位对应 x 的六次方");
    document.querySelector(".signal").setAttribute("d", wave);
    document.querySelector(".signal-fill").setAttribute("d", wave + " V54 H0Z");
    byId("scope-polynomial").textContent = "c(x) = " + polynomial;
    byId("given-word").textContent = word;
    byId("example-reading").textContent = "从左到右对应 x⁶ 到 x⁰，系数为 1 的项组成 " + polynomial + "。";

    const working = byId("xor-working");
    working.replaceChildren();
    divisions.forEach((division, index) => {
      byId("q" + (index + 1)).textContent = division.quotient;
      byId("r" + (index + 1)).textContent = division.remainder;
      const label = document.createElement("p");
      label.textContent = "除以 " + division.bits;
      const operations = document.createElement("div");
      operations.className = "xor-operations";
      division.steps.forEach(step => {
        const block = document.createElement("pre");
        block.textContent = "  " + step.before + "\n⊕ " + step.aligned + "\n  ───────\n  " + step.after;
        operations.append(block);
      });
      working.append(label, operations);
    });
  }

  for (const button of chooseExample) {
    button.addEventListener("click", () => showExample(button.dataset.example));
  }
  showExample("0011101");
})();
