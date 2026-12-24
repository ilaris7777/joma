(() => {
  window.__yt = Object.assign({ players: [], dur: 240, err: {}, errAll: 0, stuck: false, readyMs: 300, bufMs: 400, log: [], cmds: [] }, window.__ytInit || {});
  const Y = window.__yt;
  class P {
    constructor(el, o) {
      this.o = o; this.el = el; this.v = 100; this.m = false; this.st = -1; this.base = 0; this.t0 = 0; this.id = o.videoId; Y.players.push(this);
      const d = document.getElementById(el);
      if (d) { const f = document.createElement('iframe'); f.id = el; f.srcdoc = '<body style="margin:0;background:#264;color:#fff;font:20px sans-serif">VIDEO ' + this.id + '</body>'; f.style.cssText = 'width:100%;height:100%'; d.replaceWith(f); }
      setTimeout(() => { for (const k in FN) this[k] = FN[k].bind(this); this.o.events.onReady && this.o.events.onReady({ target: this }); }, Y.readyMs);
    }
    emit(s) { if (this.st === s) return; this.st = s; this.o.events.onStateChange && this.o.events.onStateChange({ data: s, target: this }); }
    len() { return (Y.durOf && Y.durOf[this.id]) || Y.dur; }
    ct() { return this.st === 1 ? Math.min(this.len(), this.base + (performance.now() - this.t0) / 1000) : this.base; }
    start() {
      clearTimeout(this.bt); const c = Y.errAll || Y.err[this.id];
      if (c) { this.bt = setTimeout(() => { Y.log.push('err ' + this.id); this.o.events.onError && this.o.events.onError({ data: c, target: this }); }, Y.bufMs); return; }
      if (Y.stuck) { this.emit(3); return; }
      if (this.st !== 1) { this.emit(3); this.bt = setTimeout(() => { this.t0 = performance.now(); this.emit(1); this.endT(); }, Y.bufMs); }
    }
    endT() { clearTimeout(this.et); this.et = setTimeout(() => { if (this.st !== 1) return; if (this.ct() >= this.len() - 0.05) { this.base = this.len(); this.emit(0); } else this.endT(); }, Math.max(20, (this.len() - this.ct()) * 1000)); }
  }
  const FN = {
    loadVideoById(a, s) { const ob = typeof a === 'object'; this.id = ob ? a.videoId : a; Y.log.push('load ' + this.el + ' ' + this.id); this.base = (ob ? a.startSeconds : s) || 0; this.st = -1; this.start(); },
    playVideo() { if (this.st === 0) this.base = 0; this.start(); },
    pauseVideo() { clearTimeout(this.bt); this.base = this.ct(); this.emit(2); },
    stopVideo() { clearTimeout(this.bt); this.base = 0; this.emit(5); },
    seekTo(t) { this.base = t; this.t0 = performance.now(); if ([0, 2, 5].includes(this.st)) this.start(); else if (this.st === 1) this.endT(); },
    setVolume(v) { this.v = v; }, getVolume() { return this.v; }, mute() { this.m = true; }, unMute() { this.m = false; }, isMuted() { return this.m; },
    getCurrentTime() { return this.ct(); }, getDuration() { return this.st === -1 || Y.stuck ? 0 : this.len(); }, getPlayerState() { return this.st; },
    getVideoData() { return { video_id: this.id, title: 'SECRET' }; }
  };
  window.YT = { Player: P };
  setTimeout(() => window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady(), 50);
})();
