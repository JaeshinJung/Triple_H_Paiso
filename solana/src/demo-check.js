const button = document.getElementById("run-demo-check");
const summary = document.getElementById("demo-check-status");
const checks = [
  { field: "awardStatus", output: document.getElementById("award-result"), expected: 200, passed: "원본 일치" },
  { field: "repaymentStatus", output: document.getElementById("repayment-result"), expected: 200, passed: "원본 일치" },
  { field: "modifiedStatus", output: document.getElementById("modified-result"), expected: 422, passed: "금액 변경 감지" },
];
const errors = {
  404: "확정된 샘플을 찾지 못했습니다. 잠시 후 다시 시도해주세요.",
  422: "샘플 원본이 Devnet 기록과 일치하지 않습니다.",
  503: "Devnet 조회가 지연되고 있습니다. 잠시 후 다시 시도해주세요.",
};

button.disabled = false;
button.addEventListener("click", async () => {
  button.disabled = true;
  summary.removeAttribute("data-state");
  summary.textContent = "Devnet 트랜잭션 두 건을 확인 중입니다.";
  for (const { output } of checks) {
    output.removeAttribute("data-state");
    output.textContent = "확인 중";
  }

  try {
    const response = await fetch("/demo/verify", { credentials: "omit", signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(errors[response.status] ?? "검증 서버가 응답하지 않았습니다.");
    const report = await response.json();
    if (report.cluster !== "devnet" || checks.some(({ field }) => !Number.isInteger(report[field]))) {
      throw new Error("검증 결과를 읽지 못했습니다.");
    }
    let passedCount = 0;
    for (const { field, output, expected, passed } of checks) {
      const status = report[field];
      const ok = status === expected;
      if (ok) passedCount++;
      output.dataset.state = ok ? "pass" : "fail";
      output.textContent = ok ? `${passed} · ${status}` : `예상과 다름 · ${status}`;
    }
    summary.dataset.state = passedCount === checks.length ? "pass" : "fail";
    summary.textContent = `검증 완료 · ${checks.length}건 중 ${passedCount}건 통과`;
  } catch (error) {
    for (const { output } of checks) output.textContent = "확인 못 함";
    summary.dataset.state = "fail";
    summary.textContent = error.name === "TypeError" || error.name === "TimeoutError"
      ? "검증 서버 연결을 확인하고 다시 시도해주세요."
      : error.message;
  } finally {
    button.disabled = false;
  }
});
