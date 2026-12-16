import { useEffect, useRef } from 'react';
import { music } from '../config/music';

// Native audio, no visible player or controls.
export default function BackgroundMusic({ onSoundChange }) {
  const ref = useRef(null);
  const source = music.src
    ? (/^(https?:\/\/|\/)/.test(music.src) ? music.src : `${import.meta.env.BASE_URL}${music.src}`)
    : undefined;

  useEffect(() => {
    const audio = ref.current;
    if (!source) return;
    let disposed = false, starting = false, reported = false;
    audio.volume = music.volume / 100;
    const gestures = ['pointerup', 'touchend', 'click', 'keydown'];
    const removeGestures = () => gestures.forEach(name => document.removeEventListener(name, start));
    function report(error) {
      if (disposed || error?.name === 'NotAllowedError' || error?.name === 'AbortError') return;
      if (!reported) { console.warn('Không tải được nhạc nền. Kiểm tra file âm thanh trong src/config/music.js.', error); reported = true; }
    }
    function start() {
      if (disposed || starting || !audio.paused) return;
      starting = true;
      audio.play().catch(report).finally(() => { starting = false; });
    }
    const playing = () => { if (!disposed) { onSoundChange(true); removeGestures(); } };
    const paused = () => { if (!disposed) onSoundChange(false); };
    const failed = () => { paused(); report(audio.error); };
    audio.addEventListener('playing', playing);
    audio.addEventListener('pause', paused);
    audio.addEventListener('error', failed);
    gestures.forEach(name => document.addEventListener(name, start));
    start();
    return () => {
      disposed = true; removeGestures();
      audio.removeEventListener('playing', playing);
      audio.removeEventListener('pause', paused);
      audio.removeEventListener('error', failed);
      audio.pause(); onSoundChange(false);
    };
  }, [source, onSoundChange]);

  return <audio ref={ref} src={source} autoPlay loop playsInline preload="auto" hidden aria-hidden="true"/>;
}
