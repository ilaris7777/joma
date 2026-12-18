window.YT={Player:function(el,cfg){const self=this;let t=0,state=-1,vid=cfg.videoId;
this.getCurrentTime=()=>t;this.getDuration=()=>200;this.getPlayerState=()=>state;this.setVolume=v=>{window.__vol=v};this.playVideo=()=>{state=1};this.pauseVideo=()=>{state=2};this.seekTo=x=>{t=x};this.loadVideoById=id=>{vid=id;t=0;state=1};this.getVideoData=()=>({video_id:vid});
setInterval(()=>{if(state===1)t+=1},250);setTimeout(()=>cfg.events.onReady({target:self}),100);}};setTimeout(()=>window.onYouTubeIframeAPIReady(),50);
