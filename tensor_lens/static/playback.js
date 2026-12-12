/* The playback loop owns a cancellation token. A late audio/step response cannot restart it. */
class PlaybackController {
  constructor(hooks) { this.hooks = hooks; this.playing = false; this.generation = 0; this.abort = null; this.lastNote = ''; }
  pause() {
    this.playing = false; this.generation++;
    this.abort?.abort(); this.abort = null;
    this.hooks.onState(false);
  }
  async play() {
    if (this.playing) { this.pause(); return; }
    const generation = ++this.generation;
    const abort = new AbortController(); this.abort = abort;
    this.playing = true; this.hooks.onState(true);
    const current = () => this.playing && generation === this.generation && !abort.signal.aborted;
    try {
      await this.hooks.ensureStarted();
      let iterations = 0;
      while (current() && this.hooks.snapshot()?.status === 'paused') {
        if (++iterations > 300) { this.hooks.onInfo('Playback paused after 300 steps. Press play to continue.'); break; }
        const before = this.hooks.snapshot();
        const note = before.explanation;
        const key = `${before.stack?.[0]?.function}:${note?.id}`;
        if (note?.text && key !== this.lastNote) {
          await this.hooks.speak(note.text, abort.signal);
          if (!current()) break;
          this.lastNote = key;
        } else {
          await this.hooks.wait(180, abort.signal);
        }
        if (!current()) break;
        await this.hooks.step();
        if (!current()) break;
        const after = this.hooks.snapshot();
        if (after?.reason === 'breakpoint' || after?.reason === 'Step limit reached') {
          this.hooks.onInfo(after.reason === 'breakpoint' ? 'Paused at your breakpoint.' : after.reason); break;
        }
        await this.hooks.wait(note?.animation?.operations.some(o=>o.kind==='print')?1800:450, abort.signal);
      }
    } catch (error) {
      if (current() && error.name !== 'AbortError') this.hooks.onError(error.message);
    } finally {
      if (generation === this.generation) this.pause();
    }
  }
}
if (typeof module !== 'undefined') module.exports = { PlaybackController };
