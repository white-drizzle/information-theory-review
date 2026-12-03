(() => {
  "use strict";

  const root = document.getElementById("practice-app");
  if (!root) return;

  const choices = ["1011", "1101", "两者均可", "均不符合"];
  const questions = [
    {
      word: "1011000", answer: 0, remainders: ["000", "100"],
      reason: "1011000 是 1011 左移三位的结果，所以 1011 能整除它。"
    },
    {
      word: "0110100", answer: 1, remainders: ["101", "000"],
      reason: "去掉左侧补位的 0，可以看出 110100 等于 1101 左移两位。"
    },
    {
      word: "1111111", answer: 2, remainders: ["000", "000"],
      reason: "全 1 码字属于这两种循环码。还需要一个只被其中一个候选整除的码字，才能区分两者。"
    },
    {
      word: "0010000", answer: 3, remainders: ["110", "111"],
      reason: "两个余数都非零，所以在题设的两种 (7,4) 循环码中，这个串都不是合法码字。"
    }
  ];

  let questionIndex = 0;
  const answers = [];
  const correctCount = () => answers.filter((answer, i) => answer === questions[i].answer).length;

  function showQuestion(focusTitle = false) {
    const question = questions[questionIndex];
    root.innerHTML = `
      <div class="quiz-card">
        <div class="quiz-meta">
          <span class="quiz-counter">第 ${questionIndex + 1} / ${questions.length} 题</span>
          <span class="quiz-score">已答对 ${correctCount()} 题</span>
        </div>
        <h3 class="quiz-prompt" tabindex="-1">给定 <code class="quiz-word">${question.word}</code>，能得出哪个结论？</h3>
        <form class="quiz-form">
          <fieldset class="quiz-fieldset">
            <legend class="quiz-legend">选择与这个 7 位串相符的生成多项式</legend>
            <div class="quiz-options">
              ${choices.map((choice, i) => `
                <label class="quiz-option">
                  <input type="radio" name="quiz-choice" value="${i}" required>
                  ${i < 2 ? `<code>${choice}</code>` : `<span>${choice}</span>`}
                </label>`).join("")}
            </div>
          </fieldset>
          <div class="quiz-feedback" hidden></div>
          <div class="quiz-actions"><button type="submit" class="quiz-button">提交答案</button></div>
        </form>
      </div>`;

    const form = root.querySelector(".quiz-form");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (answers.length > questionIndex) return;
      const selected = form.querySelector("input:checked");
      if (!selected) return;

      const answer = Number(selected.value);
      answers.push(answer);
      const correct = answer === question.answer;
      root.querySelector(".quiz-score").textContent = `已答对 ${correctCount()} 题`;
      form.querySelector(".quiz-fieldset").disabled = true;
      const feedback = form.querySelector(".quiz-feedback");
      feedback.hidden = false;
      feedback.dataset.result = correct ? "correct" : "incorrect";
      feedback.tabIndex = -1;
      feedback.innerHTML = `
        <strong>${correct ? "答对了" : "再看一下余数"} · ${choices[question.answer]}</strong>
        <p>除以 <code>1011</code> 余 <code>${question.remainders[0]}</code>，除以 <code>1101</code> 余 <code>${question.remainders[1]}</code>。${question.reason}</p>`;
      const next = form.querySelector(".quiz-button");
      next.type = "button";
      const isLast = questionIndex + 1 === questions.length;
      next.textContent = isLast ? "回顾作答" : "下一题";
      next.addEventListener("click", () => {
        if (isLast) {
          showReview();
        } else {
          questionIndex += 1;
          showQuestion(true);
        }
      }, { once: true });
      feedback.focus();
    });
    if (focusTitle) root.querySelector(".quiz-prompt").focus();
  }

  function showReview() {
    root.innerHTML = `
      <div class="quiz-card">
        <h3 class="quiz-prompt" tabindex="-1">练习完成，答对 ${correctCount()} / ${questions.length} 题</h3>
        <ul class="quiz-review">
          ${questions.map((q, i) => {
            const correct = q.answer === answers[i];
            const detail = correct ? `答对 · ${choices[q.answer]}` :
              `你选了「${choices[answers[i]]}」，正确答案是「${choices[q.answer]}」`;
            return `<li data-result="${correct ? "correct" : "incorrect"}"><code>${q.word}</code><span>${detail}</span></li>`;
          }).join("")}
        </ul>
        <div class="quiz-actions"><button type="button" class="quiz-button">重新练习</button></div>
      </div>`;
    root.querySelector(".quiz-button").addEventListener("click", () => {
      questionIndex = 0;
      answers.length = 0;
      showQuestion(true);
    });
    root.querySelector(".quiz-prompt").focus();
  }

  showQuestion();
})();
