(() => {
  "use strict";

  const candidates = [
    { bits: "1011", polynomial: "x³ + x + 1" },
    { bits: "1101", polynomial: "x³ + x² + 1" }
  ];

  // Scan coefficients from x⁶ to x³. Each leading 1 contributes one term
  // to the quotient and determines where to align the four divisor bits.
  function divide(word, divisor) {
    if (typeof word !== "string" || !/^[01]{7}$/.test(word)) {
      throw new RangeError("被除数应为 7 位二进制串。");
    }
    if (typeof divisor !== "string" || !/^1[01]{3}$/.test(divisor)) {
      throw new RangeError("除数应为最高位为 1 的 4 位二进制串。");
    }
    const work = Array.from(word);
    const quotient = Array(4).fill("0");
    const steps = [];
    for (let offset = 0; offset < quotient.length; offset += 1) {
      if (work[offset] === "0") continue;
      quotient[offset] = "1";
      const before = work.join("");
      const aligned = "0".repeat(offset) + divisor + "0".repeat(3 - offset);
      for (let bit = 0; bit < divisor.length; bit += 1) {
        work[offset + bit] = work[offset + bit] === divisor[bit] ? "0" : "1";
      }
      steps.push({ offset, before, aligned, after: work.join("") });
    }
    return {
      quotient: quotient.join("").replace(/^0+(?=.)/, ""),
      remainder: work.slice(-3).join(""),
      steps
    };
  }

  function analyze(word) {
    return candidates.map(candidate => ({
      ...candidate,
      ...divide(word, candidate.bits)
    }));
  }

  function mount(root) {
    root.innerHTML = `
      <form class="solver-form" novalidate>
        <label for="solver-word">输入 7 位码字</label>
        <div class="solver-input-row">
          <input id="solver-word" name="word" value="0011101" type="text" inputmode="numeric"
            autocomplete="off" spellcheck="false" aria-describedby="solver-order solver-error">
          <button class="solver-submit" type="submit">验算码字</button>
        </div>
        <p class="solver-hint" id="solver-order">最左位对应 x⁶，最右位对应常数项。</p>
        <p class="solver-error" id="solver-error" role="alert" hidden></p>
      </form>
      <div class="solver-presets" aria-label="示例码字">
        <span>试一试</span>
        <button type="button" data-word="0011101">0011101</button>
        <button type="button" data-word="1011000">1011000</button>
        <button type="button" data-word="0001101">0001101</button>
        <button type="button" data-word="0000000">全 0</button>
        <button type="button" data-word="1111111">全 1</button>
        <button type="button" data-word="0000001">0000001</button>
      </div>
      <div class="solver-output">
        <p class="solver-verdict" role="status" aria-live="polite" aria-atomic="true"></p>
        <div class="solver-results"></div>
        <div class="solver-work">
          <div class="solver-work-head">
            <h3>逐步异或</h3>
            <div class="solver-controls" role="group" aria-label="选择演算用的除数">
              <span>除数</span>
              <button type="button" data-divisor="1011">1011</button>
              <button type="button" data-divisor="1101">1101</button>
            </div>
          </div>
          <div class="solver-operation" aria-live="polite" aria-atomic="true">
            <p class="solver-progress"></p>
            <div class="solver-board"></div>
            <p class="solver-explain"></p>
          </div>
          <div class="solver-step-nav">
            <button type="button" data-step="-1">上一步</button>
            <button type="button" data-step="1">下一步</button>
          </div>
        </div>
      </div>`;

    const find = selector => root.querySelector(selector);
    const form = find(".solver-form");
    const output = find(".solver-output");
    const input = find("#solver-word");
    const error = find("#solver-error");
    const verdict = find(".solver-verdict");
    const results = find(".solver-results");
    const board = find(".solver-board");
    const progress = find(".solver-progress");
    const explain = find(".solver-explain");
    const back = find('[data-step="-1"]');
    const forward = find('[data-step="1"]');
    let word;
    let divisions;
    let selected = 0;
    let stepIndex = 0;

    function element(tag, className, value) {
      const node = document.createElement(tag);
      node.className = className;
      node.textContent = value;
      return node;
    }

    function addLine(label, bits, offset, width, kind) {
      const row = element("div", "solver-line solver-line-" + kind, "");
      row.append(element("span", "solver-line-label", label));
      const digits = element("code", "solver-bits", "");
      // One accessible text node for the entire binary number.
      digits.setAttribute("aria-label", bits);
      for (let index = 0; index < bits.length; index += 1) {
        const active = index >= offset && index < offset + width;
        const bit = element("span", active ? "solver-active-bit" : "solver-muted-bit", bits[index]);
        bit.setAttribute("aria-hidden", "true");
        digits.append(bit);
      }
      row.append(digits);
      board.append(row);
    }

    function renderStep() {
      const division = divisions[selected];
      const steps = division.steps;
      for (const button of root.querySelectorAll("[data-divisor]")) {
        button.setAttribute("aria-pressed", String(button.dataset.divisor === division.bits));
      }
      board.replaceChildren();
      back.disabled = stepIndex === 0;
      forward.disabled = stepIndex + 1 >= steps.length;
      if (steps.length === 0) {
        progress.textContent = "商为 0，无需异或";
        addLine("被除数", word, 4, 3, "result");
        explain.textContent = "高四位全为 0，低三位 " + division.remainder + " 直接给出余数。";
        return;
      }
      const step = steps[stepIndex];
      const shift = 3 - step.offset;
      progress.textContent = "第 " + (stepIndex + 1) + " / " + steps.length + " 步 · 除数左移 " + shift + " 位";
      addLine("当前值", step.before, step.offset, 4, "before");
      addLine("⊕ 对齐除数", step.aligned, step.offset, 4, "mask");
      addLine("异或结果", step.after, step.offset, 4, "result");
      explain.textContent = forward.disabled
        ? "高四位已清零，读出低三位余数 " + division.remainder + "。"
        : "最高的 1 已消去。下一步把除数对齐结果中最左边的 1。";
    }

    function renderResults() {
      results.replaceChildren();
      for (const division of divisions) {
        const matches = division.remainder === "000";
        const card = element("div", "solver-candidate", "");
        card.dataset.match = String(matches);
        const head = element("div", "solver-candidate-head", "");
        head.append(element("strong", "solver-divisor", division.bits),
          element("span", "solver-match", matches ? "整除" : "有余数"));
        const equation = element("p", "solver-polynomial", division.polynomial);
        const answer = element("div", "solver-qr", "");
        answer.append(element("span", "solver-quotient", "商 " + division.quotient),
          element("span", "solver-remainder", "余 " + division.remainder));
        card.append(head, equation, answer);
        results.append(card);
      }
      const matches = divisions.filter(division => division.remainder === "000");
      let conclusion;
      if (matches.length === 1) {
        conclusion = "只有 " + matches[0].bits + " 能整除，生成多项式为 g(x) = " + matches[0].polynomial + "。";
      } else if (matches.length === 2) {
        conclusion = "两个候选都能整除，需要另一条有区分度的码字才能确定 g(x)。";
      } else {
        conclusion = "两个候选都有余数。按当前位序，这组比特不属于任何二进制 (7,4) 循环码。";
      }
      verdict.textContent = word + " 的判断结果：" + conclusion;
    }

    function clearError() {
      error.hidden = true;
      error.textContent = "";
      input.removeAttribute("aria-invalid");
    }

    function calculate() {
      const nextWord = input.value.trim();
      if (!/^[01]{7}$/.test(nextWord)) {
        output.hidden = true;
        error.hidden = false;
        error.textContent = nextWord.length === 0
          ? "请先输入一个 7 位码字。"
          : "请输入恰好 7 位连续的 0 或 1，请保留开头的 0。";
        input.setAttribute("aria-invalid", "true");
        input.focus();
        return;
      }
      clearError();
      output.hidden = false;
      word = nextWord;
      input.value = word;
      divisions = analyze(word);
      stepIndex = 0;
      renderResults();
      renderStep();
    }

    form.addEventListener("submit", event => {
      event.preventDefault();
      calculate();
    });
    input.addEventListener("input", clearError);
    for (const button of root.querySelectorAll("[data-word]")) {
      button.addEventListener("click", () => {
        input.value = button.dataset.word;
        calculate();
      });
    }
    for (const button of root.querySelectorAll("[data-divisor]")) {
      button.addEventListener("click", () => {
        selected = candidates.findIndex(candidate => candidate.bits === button.dataset.divisor);
        stepIndex = 0;
        renderStep();
      });
    }
    for (const button of [back, forward]) {
      button.addEventListener("click", () => {
        stepIndex += Number(button.dataset.step);
        renderStep();
      });
    }
    calculate();
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { divide, analyze };
  }
  if (typeof document !== "undefined") {
    window.CyclicCode = { analyze };
    const root = document.getElementById("solver-app");
    if (root) mount(root);
  }
})();
