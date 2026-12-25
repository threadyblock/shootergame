import { cleanName, isRude } from './leaderboard';

/** The box for typing a name. It's a real text field, so phones bring up their keyboard. */
export class NameEntry {
  private form = document.querySelector<HTMLFormElement>('#entry')!;
  private field = document.querySelector<HTMLInputElement>('#entry-name')!;
  private hint = document.querySelector<HTMLElement>('#entry-hint')!;
  private answer?: string;

  constructor() {
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submit();
    });
    document.querySelector('#entry-skip')!.addEventListener('click', () => { this.answer = ''; });
    this.field.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.answer = '';
    });
  }

  open(name: string): void {
    this.answer = undefined;
    this.field.value = name;
    this.hint.textContent = 'FIRST NAME OR NICKNAME, UP TO 10 LETTERS';
    this.form.hidden = false;
    this.field.focus();
    this.field.select();
  }

  submit(): void {
    const name = cleanName(this.field.value);
    if (name && !isRude(name)) {
      this.answer = name;
      return;
    }
    this.hint.textContent = name ? "LET'S PICK A DIFFERENT NAME!" : 'TYPE YOUR NAME FIRST!';
    this.field.focus();
  }

  /** The name once it's been entered, '' if skipped, or undefined while still typing. Closes the box when done. */
  take(): string | undefined {
    if (this.answer === undefined) return undefined;
    this.field.blur(); // Puts a phone's keyboard away.
    this.form.hidden = true;
    return this.answer;
  }
}
