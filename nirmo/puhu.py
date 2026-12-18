"""Local Finnish TTS example. A host should reuse one Speaker instance."""
import argparse
import hashlib
from pathlib import Path
import threading
import wave
import io
import sys

MODEL = 'fi_FI-harri-medium.onnx'
BASE = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/fi/fi_FI/harri/medium/'
DIGESTS = {
    MODEL: '315cd970fc5e3dbae98998cbe9926527196c0a3ebdc7e02e21bd9e7325fd085b',
    MODEL+'.json': '716ad6fd8cadcdf2f926e76d6f5ce757a93a3fe55e78077319006ea27e60777f'
}

def fetch(directory):
    import urllib.request
    directory.mkdir(exist_ok=True, parents=True)
    for name, digest in DIGESTS.items():
        dest = directory / name
        if dest.exists():
            if hashlib.sha256(dest.read_bytes()).hexdigest() != digest:
                raise RuntimeError('Unexpected file in target directory: '+name)
            continue
        with urllib.request.urlopen(BASE+name, timeout=100) as response:
            data = response.read(70000000)
        if hashlib.sha256(data).hexdigest() != digest:
            raise RuntimeError('Model source changed. Check its hash before downloading again.')
        with dest.open('xb') as f:
            f.write(data)

class Speaker:
    def __init__(self, directory):
        from piper_tts import PiperVoice, SynthesisConfig
        self.lock = threading.Lock()
        self.voice = PiperVoice.load(str(directory / MODEL))
        self.config = SynthesisConfig(length_scale=.94, noise_scale=.45, noise_w_scale=.29)

    def wav(self, text):
        import numpy as np
        cleaned = ' '.join(text.split())
        if not cleaned or len(cleaned)>130:
            raise ValueError('Expected 1–130 characters')
        buf = io.BytesIO()
        with self.lock, wave.open(buf,'wb') as out:
            self.voice.synthesize_wav(cleaned,out,syn_config=self.config)
        buf.seek(0)
        with wave.open(buf,'rb') as f:
            rate = f.getframerate()
            samples = np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype(float)/32768.
        # Lower the pitch by about two semitones, compensating pace in the synthesizer.
        x = np.interp(np.arange(0,len(samples)-1,.89),np.arange(len(samples)),samples)
        x = .76*np.tanh((x-x.mean())*1.6)
        result = io.BytesIO()
        with wave.open(result,'wb') as f:
            f.setparams((1,2,rate,0,'NONE','not compressed'))
            f.writeframes(np.int16(32767*x).tobytes())
        return result.getvalue()

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--mallit',type=Path,default=Path(__file__).parent/'mallit')
    parser.add_argument('--lataa',action='store_true')
    parser.add_argument('--koe',type=Path)
    parser.add_argument('--palvelu',action='store_true')
    args=parser.parse_args()
    if args.lataa:
        fetch(args.mallit)
    if args.koe or args.palvelu:
        speaker=Speaker(args.mallit)
        if args.koe:
            args.koe.write_bytes(speaker.wav('Terve, chatti. Nirmo täällä, Oulun joulutunturilla.'))
        if args.palvelu:
            # One moderated plain text line in, one base64 WAV line out. No shell interpolation.
            import base64
            for line in sys.stdin.buffer:
                try:
                    raw=speaker.wav(line.decode('utf-8'))
                    print(base64.b64encode(raw).decode('ascii'),flush=True)
                except Exception as err:
                    print('ERR '+type(err).__name__,flush=True)
