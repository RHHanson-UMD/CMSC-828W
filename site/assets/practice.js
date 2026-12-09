// DOM controller for the practice items on review.html. Each item is a form[data-practice] with its expected answer
// and tolerance in data attributes; the checking itself is the pure checkNumericAnswer in practice-logic.mjs.
import { checkNumericAnswer } from './practice-logic.mjs';

for (const form of document.querySelectorAll('form[data-practice]')) {
  const answer = form.querySelector('input');
  const feedback = form.querySelector('[data-feedback]');
  const hint = form.querySelector('[data-hint]');
  const hintButton = form.querySelector('[data-hint-button]');
  const expected = Number(form.dataset.answer);
  const tolerance = Number(form.dataset.tolerance ?? 0);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = checkNumericAnswer(answer.value, expected, tolerance);
    feedback.dataset.status = result.status;
    if (result.status === 'invalid') {
      feedback.textContent = 'Enter a single decimal number, such as 0.25 or 12, rather than a fraction or text.';
    } else if (result.status === 'correct') {
      feedback.textContent = 'Correct. The independent check below shows a second way to confirm it.';
    } else {
      feedback.textContent = 'Not yet. Try the hint, then work it through again.';
    }
  });

  hintButton.addEventListener('click', () => {
    hint.hidden = !hint.hidden;
    hintButton.setAttribute('aria-expanded', String(!hint.hidden));
    hintButton.textContent = hint.hidden ? 'Show hint' : 'Hide hint';
  });

  form.addEventListener('reset', () => {
    // The reset event fires before the browser clears the input; no value is read here.
    feedback.textContent = '';
    delete feedback.dataset.status;
    hint.hidden = true;
    hintButton.setAttribute('aria-expanded', 'false');
    hintButton.textContent = 'Show hint';
  });
}
