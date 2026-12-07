// Dialogue queue, typewriter animation, and speaker portrait controller.

const SPEAKERS = {
  'Granny Wen': { badge: 'GW', color: '#e9b86b', role: 'Teahouse Keeper' },
  Pip: { badge: 'PP', color: '#f3cf7a', role: 'Lantern Apprentice' },
  Narrator: { badge: 'FH', color: '#9ab4d6', role: 'Foghill' },
};

export class DialogueController {
  constructor(dom) {
    this.boxEl = dom.box;
    this.speakerEl = dom.speaker;
    this.badgeEl = dom.badge;
    this.textEl = dom.text;
    this.promptEl = dom.prompt;

    this.queue = [];
    this.current = null;
    this.charIndex = 0;
    this.elapsed = 0;
    this.charsPerSec = 52;
    this.onFinishCallback = null;
  }

  isActive() {
    return this.current !== null;
  }

  isTyping() {
    return this.current !== null && this.charIndex < this.current.text.length;
  }

  say(lines, onFinish = null) {
    const normalized = Array.isArray(lines) ? lines : [lines];
    this.queue = normalized.map((entry) =>
      typeof entry === 'string' ? { speaker: 'Pip', text: entry } : entry
    );
    this.onFinishCallback = onFinish;
    this.advanceQueue();
  }

  sayInstant(speaker, text) {
    this.queue = [];
    this.onFinishCallback = null;
    this.current = { speaker, text };
    this.charIndex = text.length;
    this.elapsed = 0;
    this.renderDom();
  }

  advanceQueue() {
    if (this.queue.length === 0) {
      this.current = null;
      this.charIndex = 0;
      this.renderDom();
      if (this.onFinishCallback) {
        const cb = this.onFinishCallback;
        this.onFinishCallback = null;
        cb();
      }
      return;
    }
    this.current = this.queue.shift();
    this.charIndex = 0;
    this.elapsed = 0;
    this.renderDom();
  }

  handleAdvance() {
    if (!this.current) return false;
    if (this.charIndex < this.current.text.length) {
      this.charIndex = this.current.text.length;
      this.renderDom();
      return true;
    }
    this.advanceQueue();
    return true;
  }

  update(dt) {
    if (!this.current) return;
    if (this.charIndex >= this.current.text.length) return;
    this.elapsed += dt;
    const nextChars = Math.min(
      this.current.text.length,
      Math.floor(this.elapsed * this.charsPerSec)
    );
    if (nextChars !== this.charIndex) {
      this.charIndex = nextChars;
      this.renderDom();
    }
  }

  renderDom() {
    if (!this.current) {
      this.boxEl.classList.add('is-idle');
      this.speakerEl.textContent = 'Foghill Street';
      this.badgeEl.textContent = 'FH';
      this.badgeEl.style.borderColor = '#6f87a8';
      this.badgeEl.style.color = '#b8cae0';
      this.textEl.textContent =
        'Click the cobblestones to walk, hover objects to inspect, or click Granny Wen to talk.';
      this.promptEl.textContent = '';
      return;
    }

    this.boxEl.classList.remove('is-idle');
    const meta = SPEAKERS[this.current.speaker] || SPEAKERS.Narrator;
    this.speakerEl.textContent = this.current.speaker;
    this.badgeEl.textContent = meta.badge;
    this.badgeEl.style.borderColor = meta.color;
    this.badgeEl.style.color = meta.color;
    this.textEl.textContent = this.current.text.slice(0, this.charIndex);
    this.promptEl.textContent =
      this.charIndex < this.current.text.length ? 'Click to skip...' : 'Click to continue ▸';
  }
}
